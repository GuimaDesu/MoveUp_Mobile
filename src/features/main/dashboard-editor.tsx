import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/components/app-theme';
import { useReducedMotion } from '@/components/motion';
import type { HomeSectionId } from '@/features/profile/profile-preferences';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';

import { moveDashboardSection, type DashboardDrop } from './dashboard-arrangement';
import { DashboardTileBoard } from './dashboard-tile-board';

export function DashboardEditor({ onClose }: { onClose: () => void }) {
  const { colors, ui } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const { preferences, saveHomeSections } = useAppPreferences();
  const [sections, setSections] = useState(preferences.homeSections);
  const [status, setStatus] = useState<'editing' | 'saving' | 'error'>('editing');
  const [dragging, setDragging] = useState(false);
  const saving = status === 'saving';
  const actionsDisabled = saving || dragging;

  const moveSection = useCallback((id: HomeSectionId, target: DashboardDrop) => {
    setSections((current) => moveDashboardSection(current, id, target));
  }, []);

  async function save() {
    if (actionsDisabled) return;
    setStatus('saving');
    try {
      await saveHomeSections(sections);
      onClose();
    } catch {
      setStatus('error');
    }
  }

  function close() {
    if (!actionsDisabled) onClose();
  }

  return (
    <Modal visible animationType={reducedMotion ? 'none' : 'slide'} onRequestClose={close}>
      <SafeAreaView style={ui.screen}>
        <View style={[ui.column, styles.header]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Personalizar Início</Text>
          <Text style={ui.muted}>Arrasta os blocos pelo puxador para mudar a ordem ou movê-los entre listas.</Text>
        </View>

        <DashboardTileBoard sections={sections} disabled={saving} onMove={moveSection} onDraggingChange={setDragging} />

        <View style={[ui.column, styles.footer]}>
          {status === 'error' && <Text accessibilityLiveRegion="polite" style={ui.accentText}>Não foi possível guardar a configuração. Tenta novamente.</Text>}
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" disabled={actionsDisabled} onPress={close} style={[ui.secondaryButton, styles.action, actionsDisabled && styles.disabled]}>
              <Text style={ui.buttonText}>Cancelar</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{ busy: saving }} disabled={actionsDisabled} onPress={() => void save()} style={[ui.primaryButton, styles.action, actionsDisabled && styles.disabled]}>
              <Text style={[ui.buttonText, ui.onAction]}>{saving ? 'A guardar…' : 'Guardar'}</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { gap: 5, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  title: { fontSize: 28, fontWeight: '900' },
  footer: { gap: 6, paddingHorizontal: 16, paddingVertical: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 8 },
  action: { flexGrow: 1, flexBasis: 110 },
  disabled: { opacity: 0.45 },
});
