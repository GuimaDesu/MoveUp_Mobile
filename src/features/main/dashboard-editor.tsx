import { Pressable, StyleSheet, Text, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';

export function DashboardEditor({ onCancel, onSave, saving, disabled, error }: {
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  disabled: boolean;
  error: boolean;
}) {
  const { colors, ui } = useAppTheme();
  const styles = useStyles();

  return (
    <View style={[styles.dock, { backgroundColor: colors.background }]}>
      {error && <Text accessibilityLiveRegion="polite" style={ui.accentText}>Não foi possível guardar. Tenta novamente.</Text>}
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" disabled={disabled} onPress={onCancel} style={[ui.secondaryButton, styles.action, disabled && styles.disabled]}>
          <Text style={ui.buttonText}>Cancelar</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ busy: saving }} disabled={disabled} onPress={onSave} style={[ui.primaryButton, styles.action, disabled && styles.disabled]}>
          <Text style={[ui.buttonText, ui.onAction]}>{saving ? 'A guardar…' : 'Concluir'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, borderTopWidth: 1, borderTopColor: colors.border },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  disabled: { opacity: 0.45 },
}));
