import { type ComponentRef, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutAnimation, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { useClassSchedule } from '@/features/classes/class-schedule-context';
import { classDateTime, getAvailabilityStatus } from '@/features/classes/class-schedule';
import { ProfileAvatar } from '@/features/profile/profile-avatar';
import { canUseCompactHomeSection, type HomeSection, type HomeSectionId } from '@/features/profile/profile-preferences';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';
import { useDemoSession } from '@/features/session/demo-session';
import { exerciseCatalog } from '@/features/training/catalog';
import { getWorkoutPlan } from '@/features/training/workout';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { useReducedMotion } from '@/components/motion';
import { TabScrollView } from '@/components/tab-scroll-view';
import { BellIcon } from '@/components/bell-icon';

import { demoDashboard, homeSectionLabels } from './dashboard-data';
import { DashboardIcon } from './dashboard-icon';
import { DashboardEditor } from './dashboard-editor';
import {
  DashboardEntrance,
  DashboardSection,
  EvolutionChart,
  PersonalObjectives,
} from './dashboard-widgets';
import { getDashboardNotifications } from './dashboard-notifications';
import { demoConversations } from './tracking-message-data';
import { findDashboardDrop, moveDashboardSection, type DashboardBox, type DashboardDrop, type DashboardTile } from './dashboard-arrangement';

type DashboardDragSession = {
  id: HomeSectionId;
  tile: DashboardTile;
  tiles: DashboardTile[];
  sections: readonly HomeSection[];
  target: DashboardDrop | null;
  startScrollY: number;
  pointerY: number;
  dx: number;
  dy: number;
};

export function DashboardScreen({ active, scrollY, openSettings, openClasses, openNotifications, openTraining, openHistory, openObjectives, openEvolution, openTrainerMessage, readNotificationIds }: {
  openClasses: (date?: string, classId?: string) => void;
  openNotifications: () => void;
  openTraining: () => void;
  openHistory: (selection?: { entryId?: string; exerciseId?: string }) => void;
  openObjectives: () => void;
  openEvolution: () => void;
  openTrainerMessage: () => void;
  readNotificationIds: string[];
  active: boolean;
  scrollY: Animated.Value;
  openSettings: () => void;
}) {
  const styles = useStyles();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width < 350 || fontScale >= 1.5;
  const { colors, ui } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const { preferences, profilePhoto, saveHomeSections } = useAppPreferences();
  const { notices, classes, enrolledClassIds } = useClassSchedule();
  const { sets, exercises, history, startedAt, planId, currentExerciseId } = useDemoSession();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [draggingId, setDraggingId] = useState<HomeSectionId | null>(null);
  const [draggedHeight, setDraggedHeight] = useState(0);
  const [sections, setSections] = useState(preferences.homeSections);
  const sectionsRef = useRef(sections);
  const dragSession = useRef<DashboardDragSession | null>(null);
  const gridLayout = useRef<DashboardBox>({ x: 0, y: 0, width: 0, height: 0 });
  const tileLayouts = useRef<Partial<Record<HomeSectionId, DashboardBox>>>({});
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const viewportRef = useRef<ComponentRef<typeof View>>(null);
  const scrollOffset = useRef(0);
  const contentHeight = useRef(0);
  const viewportFrame = useRef<{ top: number; height: number } | null>(null);
  const scrollFrame = useRef<number | null>(null);
  const [dragOffset] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const notifications = getDashboardNotifications(preferences.notifications, notices).map((notification) => (
    readNotificationIds.includes(notification.id) ? { ...notification, unread: false } : notification
  ));
  const noticeCount = notifications.filter((item) => item.unread).length;
  const currentSections = editing ? sections : preferences.homeSections;
  const visibleSections = currentSections.filter(({ visible }) => visible);
  const hiddenSections = currentSections.filter(({ visible }) => !visible);
  const now = new Date();
  const upcoming = classes.filter((item) => !item.cancelled && classDateTime(item, item.startTime) > now)
    .sort((a, b) => classDateTime(a, a.startTime).getTime() - classDateTime(b, b.startTime).getTime());
  const booking = upcoming.find((item) => enrolledClassIds.includes(item.id));
  const suggested = upcoming.find((item) => ['available', 'last-spots'].includes(getAvailabilityStatus(item, enrolledClassIds.includes(item.id))));
  const workoutPlan = getWorkoutPlan(planId);
  const completedExercises = exercises.filter((exercise) => sets.filter((set) => set.exerciseId === exercise.id).length >= exercise.target).length;
  const currentExercise = exercises.find((exercise) => exercise.id === currentExerciseId);
  const latestActivity = history[0];
  const bestRecord = history.reduce<{ exerciseId: string; load: number } | null>((best, entry) => {
    for (const set of entry.sets) {
      if (!best || set.load > best.load) best = { exerciseId: set.exerciseId, load: set.load };
    }
    return best;
  }, null);
  const bestRecordName = bestRecord ? exerciseCatalog.find((exercise) => exercise.id === bestRecord.exerciseId)?.name ?? bestRecord.exerciseId : null;
  const updateSections = useCallback((next: readonly HomeSection[], animate = false) => {
    if (animate && !reducedMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    sectionsRef.current = next;
    setSections(next);
  }, [reducedMotion]);
  useEffect(() => {
    const listener = scrollY.addListener(({ value }) => { scrollOffset.current = value; });
    return () => scrollY.removeListener(listener);
  }, [scrollY]);
  const stopScroll = useCallback(() => {
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = null;
  }, []);
  const updateDrag = useCallback(() => {
    const current = dragSession.current;
    if (!current) return;
    const scrollDelta = scrollOffset.current - current.startScrollY;
    const box = tileLayouts.current[current.id] ?? current.tile;
    dragOffset.setValue({ x: current.tile.x - box.x + current.dx, y: current.tile.y - box.y + current.dy + scrollDelta });
    const next = findDashboardDrop(
      current.tile.x + current.tile.width / 2 + current.dx,
      current.tile.y + current.tile.height / 2 + current.dy + scrollDelta,
      true,
      current.tile.index,
      { visible: { x: 0, y: 0, width: gridLayout.current.width, height: gridLayout.current.height } },
      current.tiles,
    );
    if (!next) return;
    if (next.index === current.target?.index && next.visible === current.target?.visible) return;
    current.target = next;
    updateSections(moveDashboardSection(current.sections, current.id, next), true);
  }, [dragOffset, updateSections]);
  const scrollAtEdge = useCallback(function scrollAtEdge() {
    scrollFrame.current = null;
    const current = dragSession.current;
    const frame = viewportFrame.current;
    if (!current || !frame) return;
    const edge = 56;
    const insideY = current.pointerY - frame.top;
    const upward = Math.max(0, edge - insideY);
    const downward = Math.max(0, insideY - (frame.height - edge));
    const step = Math.max(-12, Math.min(12, (downward - upward) / 4));
    const limit = Math.max(0, contentHeight.current - frame.height);
    const nextY = Math.max(0, Math.min(limit, scrollOffset.current + step));
    if (Math.abs(nextY - scrollOffset.current) < 0.5) return;
    scrollOffset.current = nextY;
    scrollRef.current?.scrollTo({ y: nextY, animated: false });
    updateDrag();
    scrollFrame.current = requestAnimationFrame(scrollAtEdge);
  }, [updateDrag]);
  const scheduleScroll = useCallback(() => {
    if (scrollFrame.current === null) scrollFrame.current = requestAnimationFrame(scrollAtEdge);
  }, [scrollAtEdge]);
  useEffect(() => stopScroll, [stopScroll]);
  const beginDrag = useCallback((id: HomeSectionId, pointerY: number) => {
    if (!editing || saving || dragSession.current) return;
    const snapshot = sectionsRef.current;
    const tiles = snapshot.filter((section) => section.visible).flatMap((section, index) => {
      const box = tileLayouts.current[section.id];
      return box ? [{ ...box, id: section.id, visible: true, index }] : [];
    });
    const tile = tiles.find((item) => item.id === id);
    if (!tile) return;
    const session: DashboardDragSession = {
      id,
      tile,
      tiles,
      sections: snapshot,
      target: { visible: true, index: tile.index },
      startScrollY: scrollOffset.current,
      pointerY,
      dx: 0,
      dy: 0,
    };
    dragSession.current = session;
    viewportFrame.current = null;
    dragOffset.setValue({ x: 0, y: 0 });
    setDraggedHeight(tile.height);
    setDraggingId(id);
    viewportRef.current?.measureInWindow((_x, top, _width, height) => {
      if (dragSession.current !== session) return;
      viewportFrame.current = { top, height };
      scheduleScroll();
    });
  }, [dragOffset, editing, saving, scheduleScroll]);
  const moveDrag = useCallback((id: HomeSectionId, dx: number, dy: number, pointerY: number) => {
    const current = dragSession.current;
    if (!current || current.id !== id) return;
    current.dx = dx;
    current.dy = dy;
    current.pointerY = pointerY;
    updateDrag();
    scheduleScroll();
  }, [scheduleScroll, updateDrag]);
  const finishDrag = useCallback((id: HomeSectionId, commit: boolean) => {
    const current = dragSession.current;
    if (!current || current.id !== id) return;
    const next = commit && current.target ? moveDashboardSection(current.sections, id, current.target) : current.sections;
    dragSession.current = null;
    stopScroll();
    dragOffset.setValue({ x: 0, y: 0 });
    setDraggedHeight(0);
    setDraggingId(null);
    updateSections(next, true);
  }, [dragOffset, stopScroll, updateSections]);
  const recordGridLayout = useCallback((event: LayoutChangeEvent) => {
    gridLayout.current = event.nativeEvent.layout;
  }, []);
  const recordTileLayout = useCallback((id: HomeSectionId, event: LayoutChangeEvent) => {
    tileLayouts.current[id] = event.nativeEvent.layout;
  }, []);
  const startEditing = useCallback(() => {
    sectionsRef.current = preferences.homeSections;
    setSections(preferences.homeSections);
    setSaveError(false);
    setEditing(true);
  }, [preferences.homeSections]);
  const cancelEditing = useCallback(() => {
    if (saving || draggingId) return;
    sectionsRef.current = preferences.homeSections;
    setSections(preferences.homeSections);
    setSaveError(false);
    setEditing(false);
  }, [draggingId, preferences.homeSections, saving]);
  const saveEditing = useCallback(async () => {
    if (saving || draggingId) return;
    setSaving(true);
    setSaveError(false);
    try {
      await saveHomeSections(sectionsRef.current);
      setEditing(false);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }, [draggingId, saveHomeSections, saving]);
  const resizeSection = useCallback((id: HomeSectionId) => {
    if (!canUseCompactHomeSection(id)) return;
    const next = sectionsRef.current.map((section) => section.id === id
      ? { ...section, size: section.size === 'small' ? 'wide' as const : 'small' as const }
      : section);
    updateSections(next, true);
  }, [updateSections]);
  const moveSectionBy = useCallback((id: HomeSectionId, index: number, count: number, direction: -1 | 1) => {
    const targetIndex = Math.max(0, Math.min(count - 1, index + direction));
    if (targetIndex === index) return;
    updateSections(moveDashboardSection(sectionsRef.current, id, { visible: true, index: targetIndex }), true);
  }, [updateSections]);
  const hideSection = useCallback((id: HomeSectionId) => {
    const hiddenCount = sectionsRef.current.filter((section) => !section.visible).length;
    updateSections(moveDashboardSection(sectionsRef.current, id, { visible: false, index: hiddenCount }), true);
  }, [updateSections]);
  const showSection = useCallback((id: HomeSectionId) => {
    const visibleCount = sectionsRef.current.filter((section) => section.visible).length;
    updateSections(moveDashboardSection(sectionsRef.current, id, { visible: true, index: visibleCount }), true);
  }, [updateSections]);
  const homeBlocks: Record<HomeSectionId, ReactNode> = {
    entryCode: <EntryCode key={active ? 'home' : 'away'} code={demoDashboard.entryCode} />,
    trainingPlan: <Pressable accessibilityRole="button" onPress={openTraining} style={ui.group}>
      <DashboardSection sectionId="trainingPlan" title={homeSectionLabels.trainingPlan} trailing={startedAt ? 'Em curso' : 'Plano atual'} />
      <View style={styles.widgetCard}>
        <Text style={styles.widgetTitle}>{workoutPlan.title}</Text>
        <Text style={styles.widgetDetail}>{startedAt ? `${currentExercise?.name ?? 'Treino em curso'} · ${sets.length} séries registadas` : `${exercises.length} exercícios no plano`}</Text>
        {startedAt && <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: exercises.length, now: completedExercises }} style={styles.widgetProgressTrack}>
          <View style={[styles.widgetProgressFill, { width: `${exercises.length ? (completedExercises / exercises.length) * 100 : 0}%` }]} />
        </View>}
      </View>
    </Pressable>,
    nextClass: <Pressable accessibilityRole="button" accessibilityLabel={booking ? `Ver ${booking.activity} em Aulas` : 'Abrir Aulas'} onPress={() => openClasses(booking?.date, booking?.id)} style={({ pressed }) => [ui.group, pressed && styles.pressed]}>
      <DashboardSection sectionId="nextClass" title={homeSectionLabels.nextClass} trailing={booking ? 'Inscrito' : 'Aulas'} />
      <View style={styles.widgetCard}>
        <Text style={styles.widgetTitle}>{booking?.activity ?? 'Sem aulas reservadas'}</Text>
        <Text style={styles.widgetDetail}>{booking ? classDateTime(booking, booking.startTime).toLocaleString('pt-PT', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Consulta o horário e escolhe a próxima aula.'}</Text>
      </View>
    </Pressable>,
    recentActivity: <Pressable accessibilityRole="button" accessibilityLabel="Ver detalhes da última atividade" onPress={() => openHistory(latestActivity ? { entryId: latestActivity.id } : undefined)} style={({ pressed }) => [ui.group, pressed && styles.pressed]}>
      <DashboardSection sectionId="recentActivity" title={homeSectionLabels.recentActivity} trailing="Histórico" />
      <View style={styles.widgetCard}>
        <Text style={styles.widgetTitle}>{latestActivity?.title ?? 'Ainda sem atividades'}</Text>
        <Text style={styles.widgetDetail}>{latestActivity ? `${new Date(latestActivity.finishedAt).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })} · ${Math.floor(latestActivity.durationSeconds / 60)} min · ${latestActivity.sets.length} séries` : 'Os treinos registados aparecem aqui.'}</Text>
      </View>
    </Pressable>,
    personalRecord: <Pressable accessibilityRole="button" accessibilityLabel={bestRecordName ? `Ver recorde pessoal de ${bestRecordName}` : 'Ver histórico de recordes'} onPress={() => openHistory(bestRecord ? { exerciseId: bestRecord.exerciseId } : undefined)} style={({ pressed }) => [ui.group, pressed && styles.pressed]}>
      <DashboardSection sectionId="personalRecord" title={homeSectionLabels.personalRecord} trailing="Histórico" />
      <View style={styles.widgetCard}>
        <Text style={styles.widgetTitle}>{bestRecordName ?? 'Constrói o teu primeiro recorde'}</Text>
        <Text style={styles.widgetDetail}>{bestRecord ? `${bestRecord.load.toLocaleString('pt-PT')} kg · melhor carga registada` : 'Regista atividades para acompanhar as tuas marcas.'}</Text>
      </View>
    </Pressable>,
    trainerMessage: <Pressable accessibilityRole="button" accessibilityLabel="Abrir conversa com o treinador" onPress={openTrainerMessage} style={({ pressed }) => [ui.group, pressed && styles.pressed]}>
      <DashboardSection sectionId="trainerMessage" title={homeSectionLabels.trainerMessage} trailing="Mensagens" />
      <View style={styles.widgetCard}>
        <Text style={styles.widgetTitle}>{demoConversations.trainer.name}</Text>
        <Text numberOfLines={2} style={styles.widgetDetail}>{demoConversations.trainer.message}</Text>
      </View>
    </Pressable>,
    agenda: <View style={ui.group}>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir a aula mais próxima na agenda" onPress={() => openClasses(booking?.date ?? suggested?.date, booking?.id ?? suggested?.id)} style={({ pressed }) => pressed && styles.pressed}>
        <DashboardSection sectionId="agenda" title={homeSectionLabels.agenda} trailing="Demonstração" />
      </Pressable>
      {notifications[0] && <Pressable accessibilityRole="button" onPress={openNotifications} style={ui.secondaryButton}>
        <Text style={ui.label}>AVISO</Text><Text style={ui.buttonText}>{notifications[0].title}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" onPress={() => openClasses(booking?.date, booking?.id)} style={ui.secondaryButton}>
        <Text style={ui.label}>PRÓXIMA RESERVA</Text>
        <Text style={ui.buttonText}>{booking ? booking.activity + ' · ' + classDateTime(booking, booking.startTime).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Sem aulas reservadas'}</Text>
      </Pressable>
      {suggested && <Pressable accessibilityRole="button" onPress={() => openClasses(suggested.date, suggested.id)} style={ui.secondaryButton}>
        <Text style={ui.label}>AULA SUGERIDA</Text><Text style={ui.buttonText}>{suggested.activity} · {suggested.startTime}</Text>
      </Pressable>}
    </View>,
    objectives: (
      <Pressable accessibilityRole="button" accessibilityLabel="Ver os teus objetivos e o progresso detalhado" onPress={openObjectives} style={({ pressed }) => pressed && styles.pressed}>
        <DashboardSection sectionId="objectives" title={homeSectionLabels.objectives} trailing="2 em curso" />
        <PersonalObjectives />
      </Pressable>
    ),
    evolution: (
      <Pressable accessibilityRole="button" accessibilityLabel="Ver evolução pessoal detalhada" onPress={openEvolution} style={({ pressed }) => pressed && styles.pressed}>
        <DashboardSection sectionId="evolution" title={homeSectionLabels.evolution} trailing="Últimas semanas" />
        <EvolutionChart
          values={demoDashboard.evolution.values}
          labels={demoDashboard.evolution.periodLabels}
          unit={demoDashboard.evolution.unit}
          exercise={demoDashboard.evolution.exercise}
          change={demoDashboard.evolution.changeLabel}
          record={demoDashboard.evolution.personalRecord}
          goal={demoDashboard.evolution.goal}
        />
      </Pressable>
    ),
  };

  const compactHomeBlocks: Partial<Record<HomeSectionId, ReactNode>> = {
    entryCode: <EntryCode key={active ? 'compact-home' : 'compact-away'} code={demoDashboard.entryCode} compact />,
    objectives: <CompactObjectives onPress={openObjectives} />,
    evolution: <CompactEvolution onPress={openEvolution} />,
  };

  return (
    <View ref={viewportRef} collapsable={false} style={ui.flex}>
      <TabScrollView
        ref={scrollRef}
        scrollY={scrollY}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!draggingId}
        onContentSizeChange={(_width, height) => { contentHeight.current = height; }}
      >
        <View style={[ui.column, styles.content, editing && styles.contentEditing]}>
          <DashboardEntrance>
            <View style={styles.hero}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Abrir perfil de ${preferences.displayName}`}
                onPress={openSettings}
                style={({ pressed }) => [styles.portrait, pressed && styles.pressed]}
              >
                <ProfileAvatar name={preferences.displayName} photo={profilePhoto} size={104} cornerRadius={20} />
              </Pressable>
              <View style={styles.heroDetails}>
                <View style={styles.heroActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Personalizar Início"
                    disabled={editing || saving}
                    onPress={startEditing}
                    style={({ pressed }) => [styles.headerButton, editing && styles.headerButtonActive, pressed && styles.pressed]}
                  >
                    <View aria-hidden style={styles.pencil}>
                      <View style={styles.pencilTip} />
                      <View style={styles.pencilBody}><View style={styles.pencilBand} /></View>
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={noticeCount > 0 ? `Ver notificações (${noticeCount} por ler)` : 'Ver notificações'}
                    onPress={openNotifications}
                    style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
                  >
                    <BellIcon color={colors.text} />
                    {noticeCount > 0 ? <View aria-hidden style={styles.noticeCount}><Text style={styles.noticeCountText}>{noticeCount}</Text></View> : null}
                  </Pressable>
                </View>
                <Text accessibilityRole="header" style={styles.profileName}>Olá, {preferences.displayName}</Text>
              </View>
            </View>
          </DashboardEntrance>

          {editing && <View style={styles.editHint}><Text style={styles.editHintText}>{'Arrasta os cart\u00f5es para os mover. 1\u00d71: c\u00f3digo, objetivos e evolu\u00e7\u00e3o. Os restantes ficam 2\u00d71 para manter o texto leg\u00edvel.'}</Text></View>}
          <View onLayout={recordGridLayout} style={styles.sectionGrid}>
            {visibleSections.map((section, index) => {
              const compactBlock = compactHomeBlocks[section.id];
              const block = section.size === 'small' && compactBlock ? compactBlock : homeBlocks[section.id];
              const isDragging = draggingId === section.id;
              return (
                <View
                  key={section.id}
                  onLayout={(event) => recordTileLayout(section.id, event)}
                  style={[styles.tileSlot, section.size === 'small' ? [styles.smallTile, singleColumn && styles.smallTileNarrow] : styles.wideTile]}
                >
                  {isDragging && <View pointerEvents="none" style={[styles.blockTile, styles.dropPlaceholder, draggedHeight > 0 && { height: draggedHeight }]}>
                    <DashboardIcon name={section.id} color={colors.accentStrong} size={22} />
                    <Text style={styles.dropPlaceholderText}>Soltar aqui</Text>
                  </View>}
                  <Animated.View
                    style={[
                      styles.blockTile,
                      styles.tileCard,
                      section.size === 'small' && styles.compactTileCard,
                      editing && styles.editingTile,
                      editing && section.size === 'small' && styles.smallEditingTile,
                      isDragging && styles.liftedTile,
                      isDragging && styles.draggedCard,
                      isDragging && { transform: dragOffset.getTranslateTransform() },
                    ]}
                  >
                    {editing && <SectionEditControls
                      section={section}
                      index={index}
                      count={visibleSections.length}
                      disabled={saving}
                      dragging={draggingId !== null}
                      canResize={canUseCompactHomeSection(section.id)}
                      beginDrag={beginDrag}
                      moveDrag={moveDrag}
                      finishDrag={finishDrag}
                      onMove={(direction) => moveSectionBy(section.id, index, visibleSections.length, direction)}
                      onResize={() => resizeSection(section.id)}
                      onRemove={() => hideSection(section.id)}
                    />}
                    <View pointerEvents={editing ? 'none' : 'auto'}>
                      {editing ? block : <DashboardEntrance order={index + 1}>{block}</DashboardEntrance>}
                    </View>
                  </Animated.View>
                </View>
              );
            })}
          </View>
          {editing && hiddenSections.length > 0 && <View style={[ui.group, styles.addSectionGroup]}>
            <DashboardSection title={'Adicionar ao In\u00edcio'} trailing={'Blocos ocultos'} />
            <View style={styles.addSectionGrid}>
              {hiddenSections.map((section) => <Pressable
                key={section.id}
                accessibilityRole="button"
                accessibilityLabel={`Adicionar ${homeSectionLabels[section.id]} ao In\u00edcio`}
                onPress={() => showSection(section.id)}
                style={({ pressed }) => [styles.addSectionTile, singleColumn && styles.smallTileNarrow, pressed && styles.pressed]}
              >
                <View style={styles.addSectionIconRow}>
                  <DashboardIcon name={section.id} color={colors.accentStrong} size={20} />
                  <View style={styles.addSectionBadge}><DashboardIcon name="add" color={colors.accentStrong} size={13} /></View>
                </View>
                <Text style={styles.addSectionTitle}>{homeSectionLabels[section.id]}</Text>
              </Pressable>)}
            </View>
          </View>}
          {visibleSections.length === 0 && !editing && <Text style={ui.muted}>Usa o lápis para escolher os blocos do Início.</Text>}
        </View>
      </TabScrollView>
      {editing && <DashboardEditor onCancel={cancelEditing} onSave={() => void saveEditing()} saving={saving} disabled={saving || draggingId !== null} error={saveError} />}
    </View>
  );
}

function EntryCode({ code, compact = false }: { code: string; compact?: boolean }) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);

  return (
    <View style={[styles.entryCard, compact && styles.entryCardCompact]}>
      <View style={[styles.entryLabelGroup, compact && styles.entryLabelGroupCompact]}>
        <View style={styles.entryTitleRow}>
          <DashboardIcon name="entryCode" color={colors.accentStrong} size={compact ? 14 : 19} />
          <Text numberOfLines={1} style={[styles.entryLabel, compact && styles.entryLabelCompact]}>{compact ? 'Código' : homeSectionLabels.entryCode}</Text>
        </View>
        {!compact && <Text style={styles.entryNote}>Demonstração</Text>}
      </View>
      <View style={[styles.entryControls, compact && styles.entryControlsCompact]}>
        <Text
          accessibilityLiveRegion="polite"
          accessibilityLabel={visible ? code.split('').join(' ') : 'Código oculto'}
          style={[styles.entryCode, compact && styles.entryCodeCompact, visible && styles.entryCodeVisible]}
        >
          {visible ? code : '••••'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Ocultar código de entrada' : 'Mostrar código de entrada'}
          onPress={() => setVisible((current) => !current)}
          hitSlop={compact ? 4 : undefined}
          style={({ pressed }) => [styles.eyeButton, compact && styles.eyeButtonCompact, visible && styles.eyeButtonActive, pressed && styles.pressed]}
        >
          <View aria-hidden style={styles.eyeIcon}>
            <View style={styles.eyeOutline} />
            <View style={styles.eyePupil} />
            {visible && <View style={styles.eyeSlash} />}
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function SectionEditControls({ section, index, count, disabled, dragging, canResize, beginDrag, moveDrag, finishDrag, onMove, onResize, onRemove }: {
  section: HomeSection;
  index: number;
  count: number;
  disabled: boolean;
  dragging: boolean;
  canResize: boolean;
  beginDrag: (id: HomeSectionId, pointerY: number) => void;
  moveDrag: (id: HomeSectionId, dx: number, dy: number, pointerY: number) => void;
  finishDrag: (id: HomeSectionId, commit: boolean) => void;
  onMove: (direction: -1 | 1) => void;
  onResize: () => void;
  onRemove: () => void;
}) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onMoveShouldSetPanResponder: (_event, gesture) => !disabled && (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
    onPanResponderGrant: (_event, gesture) => beginDrag(section.id, gesture.moveY),
    onPanResponderMove: (_event, gesture) => moveDrag(section.id, gesture.dx, gesture.dy, gesture.moveY),
    onPanResponderRelease: () => finishDrag(section.id, true),
    onPanResponderTerminate: () => finishDrag(section.id, false),
    onPanResponderTerminationRequest: () => false,
  }), [beginDrag, disabled, finishDrag, moveDrag, section.id]);

  return (
    <View style={styles.editControls}>
      <View
        {...responder.panHandlers}
        accessible
        focusable={!disabled}
        accessibilityRole="adjustable"
        accessibilityLabel={`Posi\u00e7\u00e3o de ${homeSectionLabels[section.id]}`}
        accessibilityValue={{ min: 1, max: count, now: index + 1 }}
        accessibilityActions={[{ name: 'decrement', label: 'Mover para antes' }, { name: 'increment', label: 'Mover para depois' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'decrement' && index > 0) onMove(-1);
          if (nativeEvent.actionName === 'increment' && index < count - 1) onMove(1);
        }}
        style={[styles.editActionButton, styles.dragHandle, disabled && styles.disabledControl]}
      >
        <DashboardIcon name="drag" color={colors.muted} size={20} />
      </View>
      <Text numberOfLines={1} style={[styles.editTileLabel, section.size === 'small' && styles.smallEditTileLabel]}>{homeSectionLabels[section.id]}</Text>
      {canResize ? <Pressable
        accessibilityRole="button"
        accessibilityLabel={section.size === 'small' ? `Aumentar ${homeSectionLabels[section.id]} para mosaico 2 por 1` : `Reduzir ${homeSectionLabels[section.id]} para mosaico 1 por 1`}
        disabled={disabled || dragging}
        onPress={onResize}
        style={[styles.editActionButton, (disabled || dragging) && styles.disabledControl]}
      >
        <DashboardIcon name={section.size === 'small' ? 'expand' : 'shrink'} color={colors.accentStrong} size={20} />
      </Pressable> : <View accessible accessibilityLabel={`Mosaico 2 por 1 fixo para manter ${homeSectionLabels[section.id]} legível`} style={[styles.editActionButton, styles.sizeLocked]}>
          <Text style={styles.sizeLockedText}>2×1</Text>
      </View>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remover ${homeSectionLabels[section.id]} do In\u00edcio`}
        disabled={disabled || dragging}
        onPress={onRemove}
        style={[styles.editActionButton, styles.removeButton, (disabled || dragging) && styles.disabledControl]}
      >
        <DashboardIcon name="remove" color={colors.accentStrong} size={19} />
      </Pressable>
    </View>
  );
}

function CompactObjectives({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Ver os teus objetivos e o progresso detalhado" onPress={onPress} style={({ pressed }) => [styles.compactCard, pressed && styles.pressed]}>
      <DashboardSection sectionId="objectives" title={homeSectionLabels.objectives} compact />
      <CompactProgress label="Treino" value="3/4" progress={0.75} />
      <CompactProgress label="Bem-estar" value="5/7" progress={5 / 7} />
    </Pressable>
  );
}

function CompactProgress({ label, value, progress }: { label: string; value: string; progress: number }) {
  const styles = useStyles();
  return (
    <View style={styles.compactProgressRow}>
      <View style={styles.compactProgressHeading}>
        <Text style={styles.compactMeta}>{label}</Text>
        <Text style={styles.compactProgressValue}>{value}</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 1, now: progress }} style={styles.compactProgressTrack}>
        <View style={[styles.compactProgressFill, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

function CompactEvolution({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Ver evolução pessoal detalhada" onPress={onPress} style={({ pressed }) => [styles.compactCard, pressed && styles.pressed]}>
      <DashboardSection sectionId="evolution" title={homeSectionLabels.evolution} compact />
      <Text numberOfLines={1} style={styles.compactMeta}>{demoDashboard.evolution.exercise}</Text>
      <View style={styles.compactEvolutionValues}>
        <Text style={styles.compactRecord}>{demoDashboard.evolution.personalRecord}</Text>
        <Text style={styles.compactChange}>{demoDashboard.evolution.changeLabel}</Text>
      </View>
      <Text style={styles.compactMeta}>Recorde pessoal</Text>
    </Pressable>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 14 },
  contentEditing: { paddingBottom: 128 },
  hero: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderRadius: 22, backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border },
  heroDetails: { flex: 1, minWidth: 0, gap: 8 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  portrait: { flexShrink: 0, padding: 3, borderRadius: 24, backgroundColor: colors.motifFill, borderWidth: 1, borderColor: colors.motifLine },
  pressed: { opacity: 0.75 },
  profileName: { color: colors.text, fontSize: 24, lineHeight: 29, fontWeight: '900' },
  headerButtonActive: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
  editHint: { paddingHorizontal: 2, paddingVertical: 2 },
  editHintText: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  sectionGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 14 },
  tileSlot: { minWidth: 0 },
  blockTile: { minWidth: 0, padding: 8, borderRadius: 17, backgroundColor: colors.surfaceLow },
  compactTileCard: { padding: 4 },
  tileCard: { width: '100%' },
  draggedCard: { position: 'absolute', top: 0, left: 0, right: 0 },
  dropPlaceholder: { alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.accentStrong, backgroundColor: colors.accentWash },
  dropPlaceholderText: { color: colors.accentStrong, fontSize: 13, fontWeight: '800' },
  widgetCard: { gap: 6, padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  widgetTitle: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '800' },
  widgetDetail: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  widgetProgressTrack: { height: 6, marginTop: 4, borderRadius: 4, backgroundColor: colors.accentBadge, overflow: 'hidden' },
  widgetProgressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  smallTile: { width: '47%' },
  smallTileNarrow: { width: '100%' },
  wideTile: { width: '100%' },
  editingTile: { borderWidth: 1.5, borderColor: colors.accentBorder },
  smallEditingTile: { padding: 0 },
  liftedTile: { zIndex: 5, elevation: 8, opacity: 0.96, shadowColor: '#000000', shadowOpacity: 0.24, shadowRadius: 12, shadowOffset: { width: 0, height: 7 } },
  editControls: { flexDirection: 'row', alignItems: 'center', gap: 0, minHeight: 46, marginBottom: 7, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  editActionButton: { width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.surfaceRaised },
  dragHandle: { backgroundColor: colors.surface },
  editTileLabel: { flex: 1, minWidth: 0, color: colors.text, fontSize: 12, fontWeight: '800' },
  smallEditTileLabel: { display: 'none' },
  sizeLocked: { backgroundColor: colors.surface },
  sizeLockedText: { color: colors.muted, fontSize: 10, fontWeight: '800' },
  removeButton: { backgroundColor: colors.accentSurface },
  disabledControl: { opacity: 0.45 },
  addSectionGroup: { marginTop: 4 },
  addSectionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  addSectionTile: { width: '47%', minHeight: 82, padding: 10, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 15, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accentBorder, backgroundColor: colors.accentWash },
  addSectionIconRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  addSectionBadge: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSurface },
  addSectionTitle: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  entryCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', columnGap: 10, rowGap: 4, paddingLeft: 12, paddingRight: 6, paddingVertical: 5, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14 },
  entryCardCompact: { flex: 1, minHeight: 140, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'center', flexWrap: 'nowrap', rowGap: 10, paddingHorizontal: 10, paddingVertical: 10 },
  entryLabelGroup: { flex: 1, minWidth: 0, flexShrink: 1, gap: 2 },
  entryLabelGroupCompact: { flex: 0, flexDirection: 'row', alignItems: 'center', minWidth: 0, gap: 3 },
  entryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  entryLabel: { color: colors.text, fontSize: 14, fontWeight: '800' },
  entryLabelCompact: { fontSize: 16, lineHeight: 20, flexShrink: 1 },
  entryNote: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  entryControls: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%', flexShrink: 0 },
  entryControlsCompact: { flexShrink: 0, justifyContent: 'space-between' },
  entryCode: { flexShrink: 1, minWidth: 70, color: colors.muted, fontSize: 23, fontVariant: ['tabular-nums'], fontWeight: '800', letterSpacing: 2, textAlign: 'center' },
  entryCodeCompact: { minWidth: 70, color: colors.text, fontSize: 22, letterSpacing: 2 },
  entryCodeVisible: { color: colors.accentStrong },
  eyeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.surfaceRaised },
  eyeButtonCompact: { width: 44, height: 44 },
  eyeButtonActive: { backgroundColor: colors.accentSurface },
  eyeIcon: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  eyeOutline: { width: 16, height: 16, borderWidth: 1.5, borderColor: colors.text, borderTopLeftRadius: 10, borderBottomRightRadius: 10, borderTopRightRadius: 3, borderBottomLeftRadius: 3, transform: [{ rotate: '45deg' }] },
  eyePupil: { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: colors.text },
  eyeSlash: { position: 'absolute', width: 25, height: 3, borderRadius: 2, borderBottomWidth: 1, borderColor: colors.accentSurface, backgroundColor: colors.text, transform: [{ rotate: '-45deg' }] },
  compactCard: { flex: 1, minHeight: 140, justifyContent: 'center', gap: 7, padding: 11, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  compactValue: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  compactMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  compactProgressRow: { gap: 3 },
  compactProgressHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  compactProgressValue: { color: colors.accentStrong, fontSize: 12, fontWeight: '800' },
  compactProgressTrack: { height: 4, borderRadius: 4, backgroundColor: colors.accentBadge, overflow: 'hidden' },
  compactProgressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  compactEvolutionValues: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 },
  compactRecord: { color: colors.text, fontSize: 17, fontWeight: '900' },
  compactChange: { color: colors.accentStrong, fontSize: 12, fontWeight: '800' },
  headerButton: { width: 44, height: 44, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  pencil: { flexDirection: 'row', alignItems: 'center', transform: [{ rotate: '-45deg' }] },
  pencilTip: { width: 0, height: 0, borderTopWidth: 3, borderBottomWidth: 3, borderRightWidth: 4, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: colors.text },
  pencilBody: { width: 16, height: 6, borderWidth: 1.5, borderColor: colors.text, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  pencilBand: { position: 'absolute', top: 0, bottom: 0, right: 3, width: 1.5, backgroundColor: colors.text },
  noticeCount: { position: 'absolute', top: 3, right: 3, minWidth: 15, height: 15, paddingHorizontal: 3, borderRadius: 8, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.surface },
  noticeCountText: { color: colors.onAccent, fontSize: 8, fontWeight: '800', textAlign: 'center' },
}));
