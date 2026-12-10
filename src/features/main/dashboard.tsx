import { type ReactNode, useState } from 'react';
import { type Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { useClassSchedule } from '@/features/classes/class-schedule-context';
import { classDateTime, getAvailabilityStatus } from '@/features/classes/class-schedule';
import { ProfileAvatar } from '@/features/profile/profile-avatar';
import type { HomeSectionId } from '@/features/profile/profile-preferences';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { TabScrollView } from '@/components/tab-scroll-view';

import { demoDashboard, homeSectionLabels } from './dashboard-data';
import { DashboardEditor } from './dashboard-editor';
import {
  DashboardEntrance,
  DashboardSection,
  EvolutionChart,
  PersonalObjectives,
} from './dashboard-widgets';
import { getDashboardNotifications } from './dashboard-notifications';

export function DashboardScreen({ active, scrollY, openSettings, openClasses, openNotifications }: {
  openClasses: () => void;
  openNotifications: () => void;
  active: boolean;
  scrollY: Animated.Value;
  openSettings: () => void;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { preferences, profilePhoto } = useAppPreferences();
  const { notices, classes, enrolledClassIds } = useClassSchedule();
  const [editorVisible, setEditorVisible] = useState(false);
  const notifications = getDashboardNotifications(preferences.notifications, notices);
  const noticeCount = notifications.filter((item) => item.unread).length;
  const visibleSections = preferences.homeSections.filter(({ visible }) => visible);
  const now = new Date();
  const upcoming = classes.filter((item) => !item.cancelled && classDateTime(item, item.startTime) > now)
    .sort((a, b) => classDateTime(a, a.startTime).getTime() - classDateTime(b, b.startTime).getTime());
  const booking = upcoming.find((item) => enrolledClassIds.includes(item.id));
  const suggested = upcoming.find((item) => ['available', 'last-spots'].includes(getAvailabilityStatus(item, enrolledClassIds.includes(item.id))));
  const homeBlocks: Record<HomeSectionId, ReactNode> = {
    entryCode: <EntryCode key={active ? 'home' : 'away'} code={demoDashboard.entryCode} />,
    agenda: <View style={ui.group}>
      <DashboardSection title={homeSectionLabels.agenda} trailing="Demonstração" />
      {notifications[0] && <Pressable accessibilityRole="button" onPress={openNotifications} style={ui.secondaryButton}>
        <Text style={ui.label}>AVISO</Text><Text style={ui.buttonText}>{notifications[0].title}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" onPress={openClasses} style={ui.secondaryButton}>
        <Text style={ui.label}>PRÓXIMA RESERVA</Text>
        <Text style={ui.buttonText}>{booking ? booking.activity + ' · ' + classDateTime(booking, booking.startTime).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Sem aulas reservadas'}</Text>
      </Pressable>
      {suggested && <Pressable accessibilityRole="button" onPress={openClasses} style={ui.secondaryButton}>
        <Text style={ui.label}>AULA SUGERIDA</Text><Text style={ui.buttonText}>{suggested.activity} · {suggested.startTime}</Text>
      </Pressable>}
    </View>,
    objectives: (
      <View>
        <DashboardSection title={homeSectionLabels.objectives} trailing="2 em curso" />
        <PersonalObjectives />
      </View>
    ),
    evolution: (
      <View>
        <DashboardSection title={homeSectionLabels.evolution} trailing="Últimas semanas" />
        <EvolutionChart
          values={demoDashboard.evolution.values}
          labels={demoDashboard.evolution.periodLabels}
          unit={demoDashboard.evolution.unit}
          exercise={demoDashboard.evolution.exercise}
          change={demoDashboard.evolution.changeLabel}
          record={demoDashboard.evolution.personalRecord}
          goal={demoDashboard.evolution.goal}
        />
      </View>
    ),
  };

  return (
    <View style={ui.flex}>
      <TabScrollView scrollY={scrollY} showsVerticalScrollIndicator={false}>
        <View style={[ui.column, styles.content]}>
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
                    onPress={() => setEditorVisible(true)}
                    style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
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
                    <View aria-hidden style={styles.bell}>
                      <View style={styles.bellBody} />
                      <View style={styles.bellBase} />
                      <View style={styles.bellClapper} />
                    </View>
                    {noticeCount > 0 ? <View aria-hidden style={styles.noticeCount}><Text style={styles.noticeCountText}>{noticeCount}</Text></View> : null}
                  </Pressable>
                </View>
                <Text accessibilityRole="header" style={styles.profileName}>Olá, {preferences.displayName}</Text>
              </View>
            </View>
          </DashboardEntrance>

          {visibleSections.map(({ id }, index) => (
            <DashboardEntrance key={id} order={index + 1}>{homeBlocks[id]}</DashboardEntrance>
          ))}
          {visibleSections.length === 0 && <Text style={ui.muted}>Usa o lápis para escolher os blocos do Início.</Text>}
        </View>
      </TabScrollView>
      {editorVisible && <DashboardEditor onClose={() => setEditorVisible(false)} />}
    </View>
  );
}

function EntryCode({ code }: { code: string }) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.entryCard}>
      <View style={styles.entryLabelGroup}>
        <Text style={styles.entryLabel}>{homeSectionLabels.entryCode}</Text>
        <Text style={styles.entryNote}>Demonstração</Text>
      </View>
      <View style={styles.entryControls}>
        <Text
          accessibilityLiveRegion="polite"
          accessibilityLabel={visible ? code.split('').join(' ') : 'Código oculto'}
          style={[styles.entryCode, visible && styles.entryCodeVisible]}
        >
          {visible ? code : '••••'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Ocultar código de entrada' : 'Mostrar código de entrada'}
          onPress={() => setVisible((current) => !current)}
          style={({ pressed }) => [styles.eyeButton, visible && styles.eyeButtonActive, pressed && styles.pressed]}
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

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 14 },
  hero: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderRadius: 22, backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border },
  heroDetails: { flex: 1, minWidth: 0, gap: 8 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  portrait: { flexShrink: 0, padding: 3, borderRadius: 24, backgroundColor: colors.motifFill, borderWidth: 1, borderColor: colors.motifLine },
  pressed: { opacity: 0.75 },
  profileName: { color: colors.text, fontSize: 24, lineHeight: 29, fontWeight: '900' },
  entryCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 10, rowGap: 4, paddingLeft: 12, paddingRight: 6, paddingVertical: 5, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14 },
  entryLabelGroup: { flexShrink: 1, gap: 2 },
  entryLabel: { color: colors.text, fontSize: 14, fontWeight: '800' },
  entryNote: { color: colors.muted, fontSize: 11 },
  entryControls: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  entryCode: { flexShrink: 1, minWidth: 70, color: colors.muted, fontSize: 23, fontVariant: ['tabular-nums'], fontWeight: '800', letterSpacing: 2, textAlign: 'center' },
  entryCodeVisible: { color: colors.accentStrong },
  eyeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.surfaceRaised },
  eyeButtonActive: { backgroundColor: colors.accentSurface },
  eyeIcon: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  eyeOutline: { width: 16, height: 16, borderWidth: 1.5, borderColor: colors.text, borderTopLeftRadius: 10, borderBottomRightRadius: 10, borderTopRightRadius: 3, borderBottomLeftRadius: 3, transform: [{ rotate: '45deg' }] },
  eyePupil: { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: colors.text },
  eyeSlash: { position: 'absolute', width: 25, height: 3, borderRadius: 2, borderBottomWidth: 1, borderColor: colors.accentSurface, backgroundColor: colors.text, transform: [{ rotate: '-45deg' }] },
  headerButton: { width: 44, height: 44, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  pencil: { flexDirection: 'row', alignItems: 'center', transform: [{ rotate: '-45deg' }] },
  pencilTip: { width: 0, height: 0, borderTopWidth: 3, borderBottomWidth: 3, borderRightWidth: 4, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: colors.text },
  pencilBody: { width: 16, height: 6, borderWidth: 1.5, borderColor: colors.text, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  pencilBand: { position: 'absolute', top: 0, bottom: 0, right: 3, width: 1.5, backgroundColor: colors.text },
  bell: { width: 20, height: 22, alignItems: 'center', justifyContent: 'center' },
  bellBody: { width: 14, height: 14, borderWidth: 1.7, borderColor: colors.text, borderBottomWidth: 0, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  bellBase: { position: 'absolute', bottom: 3, width: 18, height: 2, borderRadius: 1, backgroundColor: colors.text },
  bellClapper: { position: 'absolute', bottom: 0, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.text },
  noticeCount: { position: 'absolute', top: 3, right: 3, minWidth: 15, height: 15, paddingHorizontal: 3, borderRadius: 8, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.surface },
  noticeCountText: { color: colors.onAccent, fontSize: 8, fontWeight: '800', textAlign: 'center' },
}));
