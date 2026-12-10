import * as Linking from 'expo-linking';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { ProfileIdentity } from '@/features/profile/profile-identity';
import { ProfilePanel, type ProfilePanelName } from '@/features/profile/profile-panel';
import type { NotificationCategory } from '@/features/profile/profile-preferences';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';
import { TrainingProfileSummary } from '@/features/profile/training-profile-summary';

const notificationOptions: { key: NotificationCategory; label: string; detail: string }[] = [
  { key: 'gym', label: 'Avisos do ginásio', detail: 'Horários e comunicados do MoveUp' },
  { key: 'classes', label: 'Aulas e inscrições', detail: 'Avisos de vagas e atividades' },
  { key: 'coaching', label: 'Treino e acompanhamento', detail: 'Atualizações de plano e lembretes' },
];

const moveUpLinks = [
  { label: 'Website', url: 'https://moveupfitness.web.app/' },
  { label: 'Instagram', url: 'https://www.instagram.com/ginasiomoveup/' },
  { label: 'Facebook', url: 'https://www.facebook.com/p/MOVE-UP-Fitness-Action-100057087025252/?locale=pt_PT' },
];

export function SettingsScreen({ onHome }: { onHome: () => void }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { preferences, ready, storageError, updatePreferences } = useAppPreferences();
  const [panel, setPanel] = useState<ProfilePanelName | null>(null);
  const [feedback, setFeedback] = useState('');
  const [linkError, setLinkError] = useState('');

  function showPanel(name: ProfilePanelName) {
    setFeedback('');
    setPanel(name);
  }

  async function openLink(label: string, url: string) {
    setLinkError('');
    try {
      await Linking.openURL(url);
    } catch {
      setLinkError('Não foi possível abrir a ligação para ' + label + '. Tenta novamente.');
    }
  }

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={ui.scroll} showsVerticalScrollIndicator={false}>
        <View style={[ui.column, styles.content]}>
          <View style={styles.heading}>
            <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao início" onPress={onHome} style={styles.back}>
              <Text style={styles.backLabel}>‹  Voltar ao início</Text>
            </Pressable>
            <Text accessibilityRole="header" style={styles.title}>Perfil</Text>
          </View>

          <ProfileIdentity />

          {feedback ? <Text accessibilityLiveRegion="polite" style={styles.success}>{feedback}</Text> : null}
          {storageError ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>As preferências podem não ficar guardadas neste dispositivo. Tenta novamente.</Text> : null}

          <SettingsSection title="Conta">
            <SettingsLink label="Alterar nome de utilizador" disabled={!ready} onPress={() => showPanel('name')} />
            <SettingsLink label="Alterar palavra-passe" onPress={() => showPanel('password')} />
          </SettingsSection>

          <SettingsSection title="Dados de treino">
            <TrainingProfileSummary />
            <SettingsLink label="Editar dados de treino" disabled={!ready} onPress={() => showPanel('training')} />
          </SettingsSection>

          <SettingsSection title="Definições da aplicação">
            <SettingsSwitch
              label="Tema claro"
              detail="Usar fundo claro em toda a aplicação"
              disabled={!ready}
              value={preferences.theme === 'light'}
              onChange={(value) => updatePreferences((current) => ({ ...current, theme: value ? 'light' : 'dark' }))}
            />
          </SettingsSection>

          <SettingsSection title="Notificações" description="Escolhe os avisos que aparecem dentro da app.">
            {notificationOptions.map(({ key, label, detail }) => (
              <SettingsSwitch
                key={key}
                label={label}
                detail={detail}
                disabled={!ready}
                value={preferences.notifications[key]}
                onChange={(value) => updatePreferences((current) => ({ ...current, notifications: { ...current.notifications, [key]: value } }))}
              />
            ))}
          </SettingsSection>

          <SettingsSection title="MoveUp">
            <SettingsLink label="Termos de utilização" onPress={() => showPanel('terms')} />
            {moveUpLinks.map(({ label, url }) => <SettingsLink key={label} label={label} external onPress={() => void openLink(label, url)} />)}
          </SettingsSection>
          {linkError ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{linkError}</Text> : null}

          <Pressable accessibilityRole="button" onPress={() => showPanel('signOut')} style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}>
            <Text style={styles.signOutLabel}>Terminar sessão</Text>
          </Pressable>
        </View>
      </ScrollView>

      {panel ? <ProfilePanel key={panel} name={panel} onClose={() => setPanel(null)} onSave={(message) => {
        setFeedback(message);
        setPanel(null);
      }} /> : null}
    </View>
  );
}

function SettingsSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const styles = useStyles();

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {description ? <Text style={styles.detail}>{description}</Text> : null}
      <View style={styles.sectionRows}>{children}</View>
    </View>
  );
}

function SettingsLink({ label, onPress, external = false, disabled = false }: { label: string; onPress: () => void; external?: boolean; disabled?: boolean }) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={styles.rowTitle}>{label}</Text>
      <Text accessible={false} importantForAccessibility="no" style={styles.arrow}>{external ? '↗' : '›'}</Text>
    </Pressable>
  );
}

function SettingsSwitch({ label, detail, value, disabled, onChange }: { label: string; detail: string; value: boolean; disabled: boolean; onChange: (value: boolean) => void }) {
  const styles = useStyles();
  const { colors } = useAppTheme();

  return (
    <View style={styles.row}>
      <View style={styles.switchText}>
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <View style={styles.switchTarget}>
        <Switch
          accessibilityLabel={label}
          accessibilityHint={detail}
          disabled={disabled}
          hitSlop={8}
          value={value}
          onValueChange={onChange}
          trackColor={{ false: colors.switchOff, true: colors.action }}
          thumbColor={colors.onAction}
          {...(Platform.OS === 'web' && { activeThumbColor: colors.onAction })}
        />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 20 },
  heading: { gap: 3 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  backLabel: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  title: { color: colors.text, fontSize: 36, fontWeight: '900' },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  section: { gap: 7 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  sectionRows: { gap: 1, backgroundColor: colors.border, borderWidth: 1, borderColor: colors.border, borderRadius: 14, overflow: 'hidden' },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 15, paddingVertical: 11, backgroundColor: colors.surface },
  rowTitle: { flexShrink: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  switchText: { flex: 1, gap: 3 },
  switchTarget: { minHeight: 44, justifyContent: 'center' },
  arrow: { color: colors.accent, fontSize: 20 },
  pressed: { backgroundColor: colors.accentSurface },
  disabled: { opacity: 0.55 },
  success: { color: colors.success, fontSize: 14 },
  signOut: { minHeight: 52, justifyContent: 'center', alignItems: 'center', padding: 12, borderWidth: 1, borderColor: colors.accentBorder, borderRadius: 12 },
  signOutLabel: { color: colors.accent, textAlign: 'center', fontSize: 15, fontWeight: '800' },
}));
