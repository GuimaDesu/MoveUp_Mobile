import { type ComponentRef, Fragment, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, type KeyDownEvent, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import type { HomeSection, HomeSectionId } from '@/features/profile/profile-preferences';

import { findDashboardDrop, type DashboardBox, type DashboardDrop, type DashboardTile, type DashboardZones } from './dashboard-arrangement';
import { homeSectionLabels } from './dashboard-data';

const groups = [
  { key: 'visible', visible: true, title: 'Visíveis', empty: 'Arrasta um bloco para aqui para o mostrar.' },
  { key: 'hidden', visible: false, title: 'Ocultos', empty: 'Arrasta um bloco para aqui para o ocultar.' },
] as const;

type ActiveDrag = {
  tile: DashboardTile;
  zones: DashboardZones;
  tiles: DashboardTile[];
  startScrollY: number;
  pointerY: number;
  dx: number;
  dy: number;
  target: DashboardDrop | null;
};

export function DashboardTileBoard({ sections, disabled, onMove, onDraggingChange }: {
  sections: readonly HomeSection[];
  disabled: boolean;
  onMove: (id: HomeSectionId, target: DashboardDrop) => void;
  onDraggingChange: (dragging: boolean) => void;
}) {
  const { ui } = useAppTheme();
  const styles = useStyles();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width < 330 || fontScale >= 1.55;
  const viewport = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const contentHeight = useRef(0);
  const viewportFrame = useRef<{ top: number; height: number } | null>(null);
  const zones = useRef<DashboardZones>({});
  const tileLayouts = useRef<Partial<Record<HomeSectionId, DashboardBox>>>({});
  const drag = useRef<ActiveDrag | null>(null);
  const scrollFrame = useRef<number | null>(null);
  const [offset] = useState(() => new Animated.ValueXY());
  const [draggedTile, setDraggedTile] = useState<DashboardTile | null>(null);
  const [target, setTarget] = useState<DashboardDrop | null>(null);

  const updateDrag = useCallback(() => {
    const current = drag.current;
    if (!current) return;

    const { tile, dx } = current;
    const y = current.dy + scrollY.current - current.startScrollY;
    offset.setValue({ x: dx, y });
    const next = findDashboardDrop(tile.x + tile.width / 2 + dx, tile.y + tile.height / 2 + y, tile.visible, current.zones, current.tiles);
    if (next?.visible !== current.target?.visible || next?.index !== current.target?.index) {
      current.target = next;
      setTarget(next);
    }
  }, [offset]);

  const scrollAtEdge = useCallback(function scrollAtEdge() {
    scrollFrame.current = null;
    const current = drag.current;
    const frame = viewportFrame.current;
    if (!current || !frame) return;

    const edge = 48;
    const insideY = current.pointerY - frame.top;
    const upward = Math.max(0, edge - insideY);
    const downward = Math.max(0, insideY - (frame.height - edge));
    const step = Math.max(-12, Math.min(12, (downward - upward) / 4));
    const limit = Math.max(0, contentHeight.current - frame.height);
    const nextY = Math.max(0, Math.min(limit, scrollY.current + step));
    if (Math.abs(nextY - scrollY.current) < 0.5) return;

    scrollY.current = nextY;
    scroll.current?.scrollTo({ y: nextY, animated: false });
    updateDrag();
    scrollFrame.current = requestAnimationFrame(scrollAtEdge);
  }, [updateDrag]);

  const scheduleScroll = useCallback(() => {
    if (scrollFrame.current === null) scrollFrame.current = requestAnimationFrame(scrollAtEdge);
  }, [scrollAtEdge]);

  const stopScroll = useCallback(() => {
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = null;
  }, []);

  useEffect(() => stopScroll, [stopScroll]);

  const beginDrag = useCallback((id: HomeSectionId, pointerY: number) => {
    if (disabled || drag.current) return;

    const boardZones = { ...zones.current };
    const tiles = groups.flatMap(({ key, visible }) => {
      const zone = boardZones[key];
      if (!zone) return [];

      return sections.filter((section) => section.visible === visible).flatMap((section, index) => {
        const layout = tileLayouts.current[section.id];
        return layout ? [{ ...layout, id: section.id, visible, index, x: zone.x + layout.x, y: zone.y + layout.y }] : [];
      });
    });
    const tile = tiles.find((item) => item.id === id);
    if (!tile) return;

    const origin = { visible: tile.visible, index: tile.index };
    const session = { tile, zones: boardZones, tiles, startScrollY: scrollY.current, pointerY, dx: 0, dy: 0, target: origin };
    drag.current = session;
    viewportFrame.current = null;
    offset.setValue({ x: 0, y: 0 });
    setDraggedTile(tile);
    setTarget(origin);
    onDraggingChange(true);
    viewport.current?.measureInWindow((_x, top, _width, height) => {
      if (drag.current !== session) return;
      viewportFrame.current = { top, height };
      scheduleScroll();
    });
  }, [disabled, offset, onDraggingChange, scheduleScroll, sections]);

  const moveDrag = useCallback((dx: number, dy: number, pointerY: number) => {
    const current = drag.current;
    if (!current) return;

    Object.assign(current, { dx, dy, pointerY });
    updateDrag();
    scheduleScroll();
  }, [scheduleScroll, updateDrag]);

  const finishDrag = useCallback((commit: boolean) => {
    const current = drag.current;
    if (!current) return;

    stopScroll();
    drag.current = null;
    setDraggedTile(null);
    setTarget(null);
    onDraggingChange(false);
    if (commit && current.target) onMove(current.tile.id, current.target);
  }, [onDraggingChange, onMove, stopScroll]);

  return (
    <View ref={viewport} collapsable={false} style={ui.flex}>
      <ScrollView
        ref={scroll}
        style={ui.flex}
        contentContainerStyle={styles.scrollContent}
        removeClippedSubviews={false}
        scrollEnabled={!draggedTile}
        scrollEventThrottle={16}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
          updateDrag();
        }}
        onContentSizeChange={(_width, height) => { contentHeight.current = height; }}
      >
        <View style={[ui.column, styles.board]}>
          {groups.map(({ key, visible, title, empty }) => {
            const items = sections.filter((section) => section.visible === visible);
            const highlighted = target?.visible === visible;
            return (
              <Fragment key={key}>
                <Text accessibilityRole="header" style={styles.zoneTitle}>{title}</Text>
                <View onLayout={(event) => { zones.current[key] = event.nativeEvent.layout; }} style={[styles.zone, highlighted && styles.zoneHighlighted]}>
                  {items.map((section, index) => (
                    <View
                      key={section.id}
                      onLayout={(event) => { tileLayouts.current[section.id] = event.nativeEvent.layout; }}
                      style={singleColumn ? styles.singleTile : styles.gridTile}
                    >
                      <DraggableTile
                        section={section}
                        index={index}
                        count={items.length}
                        disabled={disabled}
                        dragging={draggedTile !== null}
                        lifted={draggedTile?.id === section.id}
                        highlighted={highlighted && target?.index === index}
                        beginDrag={beginDrag}
                        moveDrag={moveDrag}
                        finishDrag={finishDrag}
                        onMove={onMove}
                        onToggle={() => onMove(section.id, { visible: !visible, index: sections.length })}
                      />
                    </View>
                  ))}
                  {!items.length && <Text style={styles.empty}>{empty}</Text>}
                </View>
              </Fragment>
            );
          })}
          {draggedTile && (
            <Animated.View
              pointerEvents="none"
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.floating, {
                left: draggedTile.x,
                top: draggedTile.y,
                width: draggedTile.width,
                height: draggedTile.height,
                transform: offset.getTranslateTransform(),
              }]}
            >
              <TileFace section={draggedTile} highlighted>
                <View style={styles.tileActions}>
                  <VisibilityIcon visible={draggedTile.visible} />
                  <GrabHandle />
                </View>
              </TileFace>
            </Animated.View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function DraggableTile({ section, index, count, disabled, dragging, lifted, highlighted, beginDrag, moveDrag, finishDrag, onMove, onToggle }: {
  section: HomeSection;
  index: number;
  count: number;
  disabled: boolean;
  dragging: boolean;
  lifted: boolean;
  highlighted: boolean;
  beginDrag: (id: HomeSectionId, pointerY: number) => void;
  moveDrag: (dx: number, dy: number, pointerY: number) => void;
  finishDrag: (commit: boolean) => void;
  onMove: (id: HomeSectionId, target: DashboardDrop) => void;
  onToggle: () => void;
}) {
  const styles = useStyles();
  const label = homeSectionLabels[section.id];
  const canAdjust = !disabled && !dragging;
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onPanResponderGrant: (_event, gesture) => beginDrag(section.id, gesture.y0),
    onPanResponderMove: (_event, gesture) => moveDrag(gesture.dx, gesture.dy, gesture.moveY),
    onPanResponderRelease: () => finishDrag(true),
    onPanResponderTerminate: () => finishDrag(false),
    onPanResponderTerminationRequest: () => false,
  }), [beginDrag, disabled, finishDrag, moveDrag, section.id]);

  function adjust(direction: -1 | 1) {
    const next = index + direction;
    if (canAdjust && next >= 0 && next < count) onMove(section.id, { visible: section.visible, index: next });
  }

  function handleKeyDown(event: KeyDownEvent) {
    const key = 'key' in event ? event.key : event.nativeEvent.key;
    if (key !== 'ArrowLeft' && key !== 'ArrowUp' && key !== 'ArrowRight' && key !== 'ArrowDown') return;
    event.preventDefault();
    adjust(key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1);
  }

  return (
    <View style={[styles.tileWrapper, lifted && styles.placeholder]}>
      <TileFace section={section} highlighted={highlighted}>
        <View style={styles.tileActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${section.visible ? 'Ocultar' : 'Mostrar'} ${label}`} disabled={!canAdjust} onPress={onToggle}>
            <VisibilityIcon visible={section.visible} />
          </Pressable>
          <View
            {...responder.panHandlers}
            onKeyDown={Platform.OS === 'web' ? handleKeyDown : undefined}
            accessible
            focusable={!disabled}
            accessibilityRole="adjustable"
            accessibilityLabel={`Posição de ${label}`}
            accessibilityValue={{ min: 1, max: count, now: index + 1 }}
            accessibilityActions={[{ name: 'decrement', label: 'Mover para antes' }, { name: 'increment', label: 'Mover para depois' }]}
            onAccessibilityAction={({ nativeEvent }) => {
              if (nativeEvent.actionName === 'decrement') adjust(-1);
              if (nativeEvent.actionName === 'increment') adjust(1);
            }}
            style={styles.dragTarget}
          >
            <GrabHandle />
          </View>
        </View>
      </TileFace>
    </View>
  );
}

function TileFace({ section, highlighted, children }: { section: Pick<HomeSection, 'id' | 'visible'>; highlighted: boolean; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={[styles.tile, section.visible && styles.visibleTile, highlighted && styles.targetTile]}>
      {children}
      <Text style={styles.tileLabel}>{homeSectionLabels[section.id]}</Text>
    </View>
  );
}

function VisibilityIcon({ visible }: { visible: boolean }) {
  const styles = useStyles();
  return <View style={styles.visibilityIcon}><Text aria-hidden style={styles.visibilityGlyph}>{visible ? '−' : '+'}</Text></View>;
}

function GrabHandle() {
  const styles = useStyles();
  return (
    <View aria-hidden style={styles.handle}>
      {[0, 1, 2, 3, 4, 5].map((dot) => <View key={dot} style={styles.handleDot} />)}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingHorizontal: 16, paddingVertical: 8 },
  board: { gap: 6 },
  zoneTitle: { marginTop: 4, color: colors.text, fontSize: 15, fontWeight: '800' },
  zone: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 72, padding: 7, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceLow },
  zoneHighlighted: { borderColor: colors.accent },
  empty: { width: '100%', alignSelf: 'center', textAlign: 'center', padding: 6, color: colors.muted, fontSize: 13 },
  singleTile: { width: '100%' },
  gridTile: { width: '48%', flexGrow: 0 },
  tileWrapper: { flex: 1 },
  tile: { flex: 1, minHeight: 77, paddingHorizontal: 8, paddingBottom: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  visibleTile: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
  targetTile: { borderColor: colors.accentStrong },
  tileActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileLabel: { color: colors.text, fontSize: 14, fontWeight: '800' },
  visibilityIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  visibilityGlyph: { color: colors.accentStrong, fontSize: 24, fontWeight: '700' },
  dragTarget: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', ...Platform.select({ web: { cursor: 'grab', touchAction: 'none' } }) },
  handle: { width: 9, height: 17, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 2 },
  handleDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.muted },
  placeholder: { opacity: 0.32 },
  floating: { position: 'absolute', zIndex: 2, elevation: 5, opacity: 0.96 },
}));
