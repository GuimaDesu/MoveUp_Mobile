import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import type { AppPreferences } from '@/features/profile/profile-preferences';

const demoNotifications = [
  { category: 'gym', group: 'Hoje', type: 'Ginásio', title: 'Horário especial no sábado', body: 'O ginásio encerra às 18:00. Planeia o teu treino com antecedência.', date: 'Hoje · 09:14', unread: true },
  { category: 'coaching', group: 'Hoje', type: 'Personal trainer', title: 'Plano semanal atualizado', body: 'A Inês partilhou uma nota sobre a tua próxima sessão.', date: 'Hoje · 08:42', unread: true },
  { category: 'classes', group: 'Anteriores', type: 'Inscrições', title: 'Workshop de mobilidade', body: 'As inscrições de demonstração terminam hoje às 17:00.', date: 'Ontem', unread: false },
  { category: 'coaching', group: 'Anteriores', type: 'Nutrição', title: 'Consulta de acompanhamento', body: 'Lembrete: tens uma consulta esta semana.', date: 'Ontem', unread: false },
] as const;

type DemoNotification = (typeof demoNotifications)[number];

export function getDashboardNotifications(preferences: AppPreferences['notifications']) {
  return demoNotifications.filter((item) => preferences[item.category]);
}

export function DashboardNotifications({ visible, onClose, notifications }: { visible: boolean; onClose: () => void; notifications: DemoNotification[] }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const unread = notifications.filter((item) => item.unread).length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <View style={ui.flex}>
            <Text accessibilityRole="header" style={styles.title}>Notificações</Text>
            <Text style={styles.subtitle}>{unread} por ler · mensagens, avisos e lembretes do ginásio.</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar notificações" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {(['Hoje', 'Anteriores'] as const).map((group) => {
            const items = notifications.filter((item) => item.group === group);
            if (!items.length) return null;
            return (
              <View key={group} style={styles.group}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>{group}</Text>
                <View style={styles.list}>{items.map((item) => <NotificationRow key={item.title} item={item} />)}</View>
              </View>
            );
          })}
          {notifications.length ? <Text style={styles.note}>Notificações de demonstração.</Text> : <Text style={styles.body}>Não tens notificações visíveis. Podes ativá-las no Perfil.</Text>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function NotificationRow({ item }: { item: DemoNotification }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  return (
    <View style={styles.notification}>
      {item.unread ? <View style={styles.unreadDot} /> : <View style={styles.readDot} />}
      <View style={ui.flex}>
        <View style={styles.notificationMeta}>
          <Text style={styles.kind}>{item.type.toUpperCase()}</Text>
          <Text style={styles.date}>{item.date}</Text>
        </View>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.body}>{item.body}</Text>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surface },
  closeText: { color: colors.text, fontSize: 26, lineHeight: 30 },
  content: { padding: 18, gap: 10 },
  group: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 4 },
  list: { paddingHorizontal: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13 },
  notification: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.accent },
  readDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.border },
  notificationMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  kind: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.55 },
  date: { color: colors.muted, fontSize: 9 },
  rowTitle: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '700', marginTop: 3 },
  body: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 2 },
  note: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 4 },
}));
