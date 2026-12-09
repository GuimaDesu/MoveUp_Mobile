import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, ui } from '@/features/training/ui';

const notifications = [
  { type: 'Ginásio', title: 'Horário especial no sábado', body: 'O ginásio encerra às 18:00. Planeia o teu treino com antecedência.', date: 'Hoje · 09:14', unread: true },
  { type: 'Personal trainer', title: 'Plano semanal atualizado', body: 'A Inês partilhou uma nota sobre a tua próxima sessão.', date: 'Hoje · 08:42', unread: true },
  { type: 'Inscrições', title: 'Workshop de mobilidade', body: 'As inscrições de demonstração terminam hoje às 17:00.', date: 'Ontem', unread: false },
  { type: 'Nutrição', title: 'Consulta de acompanhamento', body: 'Lembrete: tens uma consulta esta semana.', date: 'Ontem', unread: false },
];

export function DashboardNotifications({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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
          <Text style={styles.sectionTitle}>Hoje</Text>
          <View style={styles.list}>{notifications.slice(0, 2).map((item) => <NotificationRow key={item.title} item={item} />)}</View>
          <Text style={styles.sectionTitle}>Anteriores</Text>
          <View style={styles.list}>{notifications.slice(2).map((item) => <NotificationRow key={item.title} item={item} />)}</View>
          <Text style={styles.note}>As notificações são demonstrativas e não são sincronizadas com o ginásio.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function NotificationRow({ item }: { item: (typeof notifications)[number] }) {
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surface },
  closeText: { color: colors.text, fontSize: 26, lineHeight: 30 },
  content: { padding: 18, gap: 10 },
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
});
