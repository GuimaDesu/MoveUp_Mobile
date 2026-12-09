import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, ui } from '@/features/training/ui';

const sections = ['Mensagens', 'Notificações', 'Calendário', 'Nutrição', 'Objetivos'] as const;
type Section = (typeof sections)[number];

const notifications = [
  { type: 'Ginásio', title: 'Horário especial no sábado', body: 'O ginásio encerra às 18:00. Planeia o teu treino com antecedência.', date: 'Hoje · 09:14', unread: true },
  { type: 'Personal trainer', title: 'Plano semanal atualizado', body: 'A Inês partilhou uma nota sobre a tua próxima sessão.', date: 'Hoje · 08:42', unread: true },
  { type: 'Inscrições', title: 'Workshop de mobilidade', body: 'As inscrições de demonstração terminam hoje às 17:00.', date: 'Ontem', unread: false },
  { type: 'Nutrição', title: 'Consulta de acompanhamento', body: 'Lembrete: tens uma consulta esta semana.', date: 'Ontem', unread: false },
];

export function TrackingScreen({ onOpenTraining }: { onOpenTraining: () => void }) {
  const [section, setSection] = useState<Section>('Mensagens');
  const [monthOffset, setMonthOffset] = useState(0);
  const month = new Date();
  month.setDate(1);
  month.setMonth(month.getMonth() + monthOffset);
  const monthLabel = new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(month);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const mondayOffset = (month.getDay() + 6) % 7;
  const unread = notifications.filter((item) => item.unread).length;

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          
          <Text accessibilityRole="header" style={styles.title}>Pessoal</Text>
          <Text style={styles.subtitle}>Mensagens, agenda e acompanhamento.</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {sections.map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: item === section }} onPress={() => setSection(item)} style={[styles.tab, section === item && styles.tabSelected]}><Text style={[styles.tabText, section === item && styles.tabTextSelected]}>{item}</Text>{item === 'Mensagens' && <Text style={styles.unreadCount}>1</Text>}</Pressable>)}
        </ScrollView>
        {section === 'Notificações' && <>
          <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Central de notificações</Text><Text style={styles.muted}>{unread} por ler · mensagens, avisos e lembretes do ginásio.</Text></View>
          <Heading title="Hoje" trailing="2 por ler" />
          <View style={styles.list}>{notifications.slice(0, 2).map((item) => <NotificationRow key={item.title} item={item} />)}</View>
          <Heading title="Anteriores" />
          <View style={styles.list}>{notifications.slice(2).map((item) => <NotificationRow key={item.title} item={item} />)}</View>
          <DemoNote text="As notificações são demonstrativas e não são sincronizadas com o ginásio." />
        </>}
        {section === 'Mensagens' && <>
          <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Conversas</Text></View>
          <View style={styles.conversationList}>
            <Conversation initials="IC" name="Inês Carvalho" role="Personal trainer" preview="Atualizei o teu plano para esta semana." time="09:14" unread />
            <Conversation initials="MC" name="Marta Costa" role="Nutricionista" preview="A tua próxima avaliação está agendada." time="Ontem" />
          </View>          <Heading title="Comunicados da equipa" />
          <View style={styles.notice}><Text style={styles.kind}>INÊS CARVALHO · ONTEM</Text><Text style={styles.rowTitle}>Pequena nota para a próxima sessão</Text><Text style={styles.muted}>Vamos rever a técnica e ajustar as cargas em conjunto.</Text></View>
          <DemoNote text="As conversas são demonstrativas. O envio de mensagens ainda não está disponível." />
        </>}
        {section === 'Calendário' && <>
          <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Calendário pessoal</Text><Text style={styles.muted}>Treinos, aulas, consultas e dias de descanso.</Text></View>
          <View style={styles.calendar}><View style={styles.monthRow}><Pressable accessibilityLabel="Mês anterior" onPress={() => setMonthOffset((value) => value - 1)} style={styles.monthButton}><Text style={styles.monthArrow}>‹</Text></Pressable><Text style={styles.monthTitle}>{monthLabel}</Text><Pressable accessibilityLabel="Próximo mês" onPress={() => setMonthOffset((value) => value + 1)} style={styles.monthButton}><Text style={styles.monthArrow}>›</Text></Pressable></View><View style={styles.week}>{['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((day, i) => <Text key={`${day}-${i}`} style={styles.weekday}>{day}</Text>)}</View><View style={styles.days}>{Array.from({ length: Math.ceil((mondayOffset + daysInMonth) / 7) * 7 }, (_, i) => { const date = i - mondayOffset + 1; const active = [4, 8, 11, 15, 19, 22, 26, 29].includes(date); const today = date === new Date().getDate() && monthOffset === 0; return <View key={i} style={styles.dayCell}>{date > 0 && date <= daysInMonth ? <View style={[styles.dayNumber, today && styles.today, active && styles.eventDay]}><Text style={[styles.dayText, today && styles.todayText]}>{date}</Text></View> : null}{active && <View style={styles.dayDot} />}</View>; })}</View><View style={styles.legend}><Legend color={colors.accent} label="Treino / sessão" /><Legend color="#E6B766" label="Consulta" /><Legend color="#69707A" label="Descanso" /></View></View>
          <Heading title="Próximos dias" /><View style={styles.list}><EventRow day="Qui, 11" time="09:00" title="Sessão com a Inês" type="Personal trainer" /><EventRow day="Sex, 12" time="12:30" title="Consulta de acompanhamento" type="Nutrição" /><EventRow day="Sáb, 13" time="18:30" title="Spinning" type="Aula reservada" /></View>
          <DemoNote text="Marcações, presenças e histórico apresentados como dados fictícios." />
        </>}
        {section === 'Nutrição' && <>
          <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Acompanhamento nutricional</Text><Text style={styles.muted}>Conteúdos atribuídos pela tua nutricionista.</Text></View>
          <View style={styles.plan}><Text style={styles.kind}>PLANO ALIMENTAR · MARTA COSTA</Text><Text style={styles.planTitle}>Plano de acompanhamento</Text><Text style={styles.muted}>Última atualização · 2 dezembro</Text><View style={styles.line} /><Text style={styles.planSection}>Pequeno-almoço</Text><Text style={styles.muted}>Consulta o plano alimentar partilhado pela profissional.</Text><View style={styles.line} /><Text style={styles.planSection}>Objetivos definidos</Text><View style={styles.chipRow}><Text style={styles.chip}>Registo regular</Text><Text style={styles.chip}>Avaliação mensal</Text></View></View>
          <Heading title="Evolução do peso" trailing="Últimos 5 registos" /><View style={styles.chart}><View style={styles.chartMeta}><Text style={styles.chartValue}>68,4 <Text style={styles.chartUnit}>kg</Text></Text><Text style={styles.change}>−0,8 kg</Text></View><View style={styles.chartArea}>{[52, 65, 60, 78, 70].map((height, i) => <View key={i} style={styles.barColumn}><View style={[styles.bar, { height: `${height}%` }]} /><Text style={styles.barLabel}>{['Ago', 'Set', 'Out', 'Nov', 'Dez'][i]}</Text></View>)}</View><Text style={styles.muted}>Registos de demonstração · sem interpretação automática.</Text></View>
          <Pressable style={styles.secondaryAction} onPress={() => setSection('Mensagens')}><Text style={styles.secondaryText}>Contactar a nutricionista  ›</Text></Pressable><DemoNote text="Sem recomendações clínicas ou nutricionais automáticas." />
        </>}
        {section === 'Objetivos' && <>
          <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Objetivos e conquistas</Text><Text style={styles.muted}>Metas definidas por ti ou pela equipa.</Text></View>
          <View style={styles.goalCard}><View style={styles.goalTop}><Text style={styles.kind}>OBJETIVO DE TREINO</Text><Text style={styles.goalValue}>3/4</Text></View><Text style={styles.planTitle}>Treinar quatro vezes esta semana</Text><Progress value={0.75} /><Text style={styles.muted}>Falta 1 treino para completar o objetivo.</Text></View>
          <View style={styles.goalCard}><View style={styles.goalTop}><Text style={styles.kind}>OBJETIVO DE BEM-ESTAR</Text><Text style={styles.goalValue}>5/7</Text></View><Text style={styles.planTitle}>Manter a consistência</Text><Progress value={5 / 7} /><Text style={styles.muted}>5 dias ativos esta semana.</Text></View>
          <Heading title="Conquistas" trailing="2 desbloqueadas" /><View style={styles.achievementRow}><View style={styles.achievementIcon}><Text>✦</Text></View><View style={ui.flex}><Text style={styles.rowTitle}>Primeira semana</Text><Text style={styles.muted}>Completaste o teu primeiro objetivo semanal.</Text></View><Text style={styles.unlocked}>✓</Text></View><View style={styles.achievementRow}><View style={styles.achievementIcon}><Text>↗</Text></View><View style={ui.flex}><Text style={styles.rowTitle}>Sempre em movimento</Text><Text style={styles.muted}>Treinaste em três dias diferentes.</Text></View><Text style={styles.unlocked}>✓</Text></View>
          <Pressable style={styles.secondaryAction}><Text style={styles.secondaryText}>Explorar desafios do ginásio  ›</Text></Pressable><DemoNote text="Prémios e desafios disponíveis apenas como pré-visualização." />
        </>}
        {section !== 'Mensagens' && <Pressable accessibilityRole="button" onPress={onOpenTraining} style={styles.trainingLink}><View style={ui.flex}><Text style={styles.kind}>TREINO</Text><Text style={styles.rowTitle}>Abrir o teu plano de treino</Text><Text style={styles.muted}>Regista séries e acompanha a sessão.</Text></View><Text style={styles.arrow}>›</Text></Pressable>}
      </ScrollView>
    </View>
  );
}

function Heading({ title, trailing, onPress }: { title: string; trailing?: string; onPress?: () => void }) { return <View style={styles.heading}><Text accessibilityRole="header" style={styles.headingTitle}>{title}</Text>{trailing && <Pressable disabled={!onPress} onPress={onPress}><Text style={styles.headingTrailing}>{trailing}</Text></Pressable>}</View>; }
function NotificationRow({ item }: { item: (typeof notifications)[number] }) { return <View style={styles.notification}>{item.unread ? <View style={styles.unreadDot} /> : <View style={styles.readDot} />}<View style={ui.flex}><View style={styles.notificationMeta}><Text style={styles.kind}>{item.type.toUpperCase()}</Text><Text style={styles.mutedSmall}>{item.date}</Text></View><Text style={styles.rowTitle}>{item.title}</Text><Text style={styles.muted}>{item.body}</Text></View></View>; }
function Conversation({ initials, name, role, preview, time, unread = false }: { initials: string; name: string; role: string; preview: string; time: string; unread?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${role}. ${preview}`} style={styles.conversation}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
      <View style={styles.conversationBody}>
        <View style={styles.conversationTitle}>
          <Text numberOfLines={1} style={styles.conversationName}>{name}</Text>
          <Text style={[styles.conversationTime, unread && styles.conversationTimeUnread]}>{time}</Text>
        </View>
        <View style={styles.conversationPreviewRow}>
          <Text numberOfLines={1} style={styles.conversationPreview}>{preview}</Text>
          {unread ? <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>1</Text></View> : null}
        </View>
      </View>
    </Pressable>
  );
}
function EventRow({ day, time, title, type }: { day: string; time: string; title: string; type: string }) { return <View style={styles.eventRow}><View style={styles.eventDate}><Text style={styles.eventDayLabel}>{day}</Text><Text style={styles.mutedSmall}>{time}</Text></View><View style={styles.eventMarker} /><View style={ui.flex}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.muted}>{type}</Text></View></View>; }
function Legend({ color, label }: { color: string; label: string }) { return <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: color }]} /><Text style={styles.mutedSmall}>{label}</Text></View>; }
function Progress({ value }: { value: number }) { return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 1, now: value }} style={styles.progress}><View style={[styles.progressFill, { width: `${value * 100}%` }]} /></View>; }
function DemoNote({ text }: { text: string }) { return <Text style={styles.demoNote}>ⓘ  {text}</Text>; }

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 26, gap: 9 },
  header: { gap: 2, marginBottom: 4 },
  title: { color: colors.text, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.3 }, subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  tabs: { gap: 22, paddingVertical: 5, marginBottom: 3, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' }, tabSelected: { borderBottomColor: colors.accent }, tabText: { color: colors.muted, fontSize: 13, fontWeight: '600' }, tabTextSelected: { color: colors.text, fontWeight: '800' }, unreadCount: { color: colors.accent, fontSize: 10, fontWeight: '800' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 9 }, headingTitle: { color: colors.text, fontSize: 16, fontWeight: '800' }, headingTrailing: { color: colors.accent, fontSize: 11, fontWeight: '700' }, messageBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#2D2024', borderRadius: 14, borderWidth: 1, borderColor: '#56383D', padding: 14 }, bannerIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#493036' }, bannerIconText: { color: colors.accent, fontSize: 20, fontWeight: '700' }, bannerLabel: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 }, bannerTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 3 }, bannerSub: { color: colors.muted, fontSize: 11, marginTop: 2 }, arrow: { color: colors.accent, fontSize: 26, fontWeight: '300' },
  appointment: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, dateBlock: { width: 46, height: 52, borderRadius: 10, backgroundColor: '#332125', alignItems: 'center', justifyContent: 'center' }, dateDay: { color: colors.text, fontSize: 20, fontWeight: '900' }, dateMonth: { color: colors.accent, fontSize: 9, fontWeight: '800' }, kind: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.55 }, rowTitle: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '700', marginTop: 3 }, muted: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 2 }, mutedSmall: { color: colors.muted, fontSize: 9 }, status: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 5, backgroundColor: '#252C28', borderRadius: 6 }, statusText: { color: '#A9D3B7', fontSize: 8, fontWeight: '800' },
  list: { paddingHorizontal: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13 }, notification: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.accent }, readDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.border }, notificationMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, allButton: { paddingVertical: 13, alignItems: 'center' }, allText: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  team: { paddingHorizontal: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13 }, person: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12 }, line: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#34383D', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: colors.text, fontSize: 13, fontWeight: '700' }, online: { color: '#82C39A', fontSize: 8 }, goalStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, goalValue: { color: colors.accent, fontSize: 14, fontWeight: '900' }, progress: { height: 5, borderRadius: 5, backgroundColor: '#482629', overflow: 'hidden', marginTop: 9 }, progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 5 },
  sectionIntro: { gap: 2, marginTop: 4, marginBottom: 3 }, panelTitle: { color: colors.text, fontSize: 20, fontWeight: '800' }, conversationList: { marginTop: 4 }, conversation: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, conversationBody: { flex: 1, justifyContent: 'center', gap: 5 }, conversationTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, conversationName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '700' }, conversationPreviewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, conversationPreview: { flex: 1, color: colors.muted, fontSize: 12 }, conversationTime: { color: colors.muted, fontSize: 10 }, conversationTimeUnread: { color: colors.accent }, unreadBadge: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }, unreadBadgeText: { color: colors.text, fontSize: 10, fontWeight: '800' }, notice: { gap: 4, marginTop: 2, padding: 14, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, demoNote: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 2 },
  calendar: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 13 }, monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }, monthButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.background }, monthArrow: { color: colors.text, fontSize: 23 }, monthTitle: { color: colors.text, fontSize: 15, fontWeight: '800', textTransform: 'capitalize' }, week: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 }, weekday: { width: '13%', textAlign: 'center', color: colors.muted, fontSize: 10, fontWeight: '700' }, days: { flexDirection: 'row', flexWrap: 'wrap' }, dayCell: { width: '14.28%', height: 39, alignItems: 'center', justifyContent: 'center' }, dayNumber: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, today: { backgroundColor: colors.accent }, eventDay: { borderWidth: 1, borderColor: '#8E4548' }, dayText: { color: colors.text, fontSize: 11 }, todayText: { color: '#1C1C1E', fontWeight: '900' }, dayDot: { position: 'absolute', bottom: 1, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accent }, legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12, paddingTop: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 }, legendDot: { width: 6, height: 6, borderRadius: 3 }, eventRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, eventDate: { width: 50 }, eventDayLabel: { color: colors.text, fontSize: 10, fontWeight: '800' }, eventMarker: { width: 3, height: 30, borderRadius: 2, backgroundColor: colors.accent },
  plan: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14 }, planTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 7 }, planSection: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 12 }, chipRow: { flexDirection: 'row', gap: 7, marginTop: 9 }, chip: { color: colors.text, fontSize: 10, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 15, backgroundColor: '#3A292D' }, chart: { padding: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14 }, chartMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, chartValue: { color: colors.text, fontSize: 24, fontWeight: '900' }, chartUnit: { color: colors.muted, fontSize: 13 }, change: { color: '#A9D3B7', fontSize: 12, fontWeight: '800' }, chartArea: { height: 125, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', marginVertical: 9, paddingHorizontal: 8 }, barColumn: { height: '100%', flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 5 }, bar: { width: 19, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: colors.accent, opacity: 0.85 }, barLabel: { color: colors.muted, fontSize: 9 }, secondaryAction: { padding: 13, borderRadius: 11, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, secondaryText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  goalCard: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, marginBottom: 2 }, goalTop: { flexDirection: 'row', justifyContent: 'space-between' }, achievementRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, achievementIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: '#3A292D' }, unlocked: { color: '#A9D3B7', fontSize: 17, fontWeight: '900' }, trainingLink: { flexDirection: 'row', alignItems: 'center', padding: 14, marginTop: 5, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3, borderLeftColor: colors.accent }, footer: { color: colors.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 3 },
});
