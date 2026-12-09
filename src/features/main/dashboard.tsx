import { useMemo, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useDemoSession } from '@/features/session/demo-session';
import { colors, ui } from '@/features/training/ui';
import { workout } from '@/features/training/workout';

import { demoDashboard, formatDate, getGreeting, getRelativeDayLabel } from './dashboard-data';
import {
  ActivityCalendar,
  CommitmentList,
  DashboardEntrance,
  DashboardSection,
  DemoTag,
  EvolutionChart,
  GoalProgress,
  MetricCard,
  NoticeCard,
} from './dashboard-widgets';

export function DashboardScreen({ openSettings, openTraining }: {
  openSettings: () => void;
  openTraining: (exerciseId?: string) => void;
}) {
  const { sets } = useDemoSession();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const now = useMemo(() => new Date(), []);
  const nextExercise = workout.exercises.find(
    (exercise) => sets.filter((entry) => entry.exerciseId === exercise.id).length < exercise.target,
  );
  const completedExercises = workout.exercises.filter(
    (exercise) => sets.filter((entry) => entry.exerciseId === exercise.id).length >= exercise.target,
  ).length;
  const activityPercent = Math.min(sets.length / workout.exercises.reduce((total, exercise) => total + exercise.target, 0), 1);
  const dayLabel = (daysFromToday: number) => getRelativeDayLabel(daysFromToday, now);
  const noticeCount: number = demoDashboard.notices.length;
  const nextClass = demoDashboard.classes.reservation;

  function showNotices() {
    scroll.current?.scrollTo({ y: 0, animated: true });
  }

  return (
    <View style={ui.screen}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[ui.column, styles.content]}>
          <DashboardEntrance>
            <View style={styles.hero}>
              <View style={styles.heroTop}>
                <View style={ui.flex}>
                  <DemoTag />
                  <Text style={styles.date}>{formatDate(now)}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ver avisos do ginásio. ${noticeCount} avisos de demonstração.`}
                  onPress={showNotices}
                  style={styles.noticeButton}
                >
                  <View accessible={false} style={styles.bell}>
                    <View style={styles.bellBody} />
                    <View style={styles.bellBase} />
                    <View style={styles.bellClapper} />
                  </View>
                  <View style={styles.noticeCount}><Text style={styles.noticeCountText}>{noticeCount}</Text></View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir perfil de demonstração de ${demoDashboard.member.fullName}`}
                  onPress={openSettings}
                  style={styles.avatar}
                >
                  <Text style={styles.avatarText}>{demoDashboard.member.initials}</Text>
                </Pressable>
              </View>
              <Text accessibilityRole="header" style={styles.greeting}>{getGreeting(now)}, {demoDashboard.member.firstName}</Text>
              <Text style={styles.heroMessage}>Tens <Text style={styles.heroHighlight}>{noticeCount} {noticeCount === 1 ? 'notificação' : 'notificações'}</Text> por ver.</Text>
              {nextClass ? (
                <View style={styles.nextClass}>
                  <View style={styles.nextClassAccent} />
                  <View style={ui.flex}>
                    <Text style={styles.nextClassLabel}>PRÓXIMA AULA MARCADA</Text>
                    <Text style={styles.nextClassName}>{nextClass.name}</Text>
                    <Text style={styles.nextClassDetail}>{dayLabel(nextClass.daysFromToday)} · {nextClass.startTime}</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.nextClass}>
                  <View style={styles.nextClassAccent} />
                  <Text style={styles.noClassText}>Não tens aulas marcadas.</Text>
                </View>
              )}
            </View>
          </DashboardEntrance>

          <DashboardEntrance order={1}>
            <View>
              <DashboardSection title="Avisos do ginásio" trailing={`${noticeCount} novos`} />
              <View style={styles.stack}>
                {demoDashboard.notices.map((notice) => <NoticeCard key={notice.id} notice={notice} />)}
              </View>
            </View>
          </DashboardEntrance>

          <DashboardEntrance order={2}>
            <View>
              <DashboardSection title="A tua semana" />
              <View style={styles.surfaceCard}>
                <View style={styles.metricsGrid}>
                  <View style={styles.metricRow}>
                    <MetricCard label="Dias no ginásio" value={String(demoDashboard.activity.gymDays)} detail="esta semana" accent />
                    <View style={styles.metricVerticalDivider} />
                    <MetricCard label="Treinos" value={String(demoDashboard.activity.workouts)} detail="concluídos" />
                  </View>
                  <View style={styles.metricHorizontalDivider} />
                  <View style={styles.metricRow}>
                    <MetricCard label="Presenças em aulas" value={String(demoDashboard.activity.classesAttended)} detail="esta semana" />
                    <View style={styles.metricVerticalDivider} />
                    <MetricCard label="Faltas a aulas" value={String(demoDashboard.activity.classesMissed)} detail="descanso não conta" />
                  </View>
                </View>
                <GoalProgress current={demoDashboard.activity.workouts} goal={demoDashboard.activity.weeklyGoal} />
                <View style={styles.divider} />
                <ActivityCalendar days={demoDashboard.activity.week} />
              </View>
            </View>
          </DashboardEntrance>

          <DashboardEntrance order={3}>
            <View>
              <DashboardSection title="Evolução pessoal" trailing="Últimas semanas" />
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
          </DashboardEntrance>

          <DashboardEntrance order={4}>
            <View>
              <DashboardSection title="Aulas e inscrições" />
              <View style={styles.classPanel}>
                <View style={styles.liveClass}>
                  <View style={styles.classStatusRow}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveLabel}>A DECORRER AGORA</Text>
                  </View>
                  <View style={styles.liveClassDetails}>
                    <Text style={styles.classTitle}>{demoDashboard.classes.current.name}</Text>
                    <Text style={styles.cardSupporting}>{demoDashboard.classes.current.room} · termina às {formatTimeAfter(now, demoDashboard.classes.current.minutesRemaining)}</Text>
                  </View>
                </View>
                <View style={styles.classInfoRow}>
                  <View style={ui.flex}>
                    <Text style={styles.classEyebrow}>AULA RESERVADA</Text>
                    <Text style={styles.classTitle}>{demoDashboard.classes.reservation.name}</Text>
                    <Text style={styles.cardSupporting}>{dayLabel(demoDashboard.classes.reservation.daysFromToday)} · {demoDashboard.classes.reservation.startTime}</Text>
                  </View>
                  <View style={styles.classDetailRight}>
                    <Text style={styles.deadlineLabel}>CANCELAR ATÉ</Text>
                    <Text style={styles.deadlineValue}>{demoDashboard.classes.reservation.cancelUntil}</Text>
                  </View>
                </View>
                <View style={styles.classInfoRow}>
                  <View style={ui.flex}>
                    <Text style={styles.classEyebrow}>SUGESTÃO · {demoDashboard.classes.recommendation.availableSpots} VAGAS</Text>
                    <Text style={styles.classTitle}>{demoDashboard.classes.recommendation.name}</Text>
                    <Text style={styles.cardSupporting}>{dayLabel(demoDashboard.classes.recommendation.daysFromToday)} · {demoDashboard.classes.recommendation.startTime}</Text>
                  </View>
                  <Text style={styles.recommendationNote}>{demoDashboard.classes.recommendation.reason}</Text>
                </View>
                <View style={styles.enrollmentNotice}>
                  <Text style={styles.enrollmentFlag}>PRAZO</Text>
                  <Text style={styles.enrollmentText}>
                    Inscrições para {demoDashboard.classes.closingEnrollment.name} terminam hoje às {demoDashboard.classes.closingEnrollment.closesAt}.
                  </Text>
                </View>
              </View>
            </View>
          </DashboardEntrance>

          <DashboardEntrance order={5}>
            <View>
              <DashboardSection title="Próximos compromissos" trailing={`${demoDashboard.commitments.length} agendados`} />
              <CommitmentList items={demoDashboard.commitments} dayLabel={dayLabel} />
            </View>
          </DashboardEntrance>

          <DashboardEntrance order={5}>
            <View style={styles.trainingCard}>
              <View style={styles.trainingTopline}>
                <Text style={styles.trainingEyebrow}>TREINO</Text>
                <Text style={styles.trainingProgress}>{completedExercises}/{workout.exercises.length} exercícios completos</Text>
              </View>
              <View style={styles.trainingBody}>
                <View style={ui.flex}>
                  <Text style={styles.trainingTitle}>{workout.title}</Text>
                  <Text style={styles.cardSupporting}>{sets.length} séries registadas nesta sessão</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openTraining(nextExercise?.id)}
                  style={styles.trainingButton}
                >
                  <Text style={styles.trainingButtonText}>{nextExercise ? 'Continuar' : 'Rever treino'} ›</Text>
                </Pressable>
              </View>
              <View accessibilityRole="progressbar" accessibilityLabel="Progresso do treino de demonstração" accessibilityValue={{ min: 0, max: 1, now: activityPercent }} style={styles.trainingTrack}>
                <View style={[styles.trainingFill, { width: `${activityPercent * 100}%` }]} />
              </View>
            </View>
          </DashboardEntrance>

          <Text style={styles.disclaimer}>Os dados de atividade, aulas, evolução e compromissos são fictícios. A área de inscrições, notificações e histórico ainda não está disponível.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function formatTimeAfter(now: Date, minutes: number): string {
  const end = new Date(now.getTime() + minutes * 60_000);
  return new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' }).format(end);
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 26 },
  content: { gap: 21 },
  hero: { minHeight: 240, padding: 20, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: colors.accent, justifyContent: 'space-between' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  greeting: { color: colors.text, fontSize: 30, lineHeight: 38, fontWeight: '900', letterSpacing: -0.75, marginTop: 16 },
  heroMessage: { color: colors.muted, fontSize: 17, lineHeight: 25, marginTop: 3 },
  heroHighlight: { color: colors.text, fontWeight: '800' },
  nextClass: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginTop: 20, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  nextClassAccent: { width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: colors.accent },
  nextClassLabel: { color: colors.muted, fontSize: 9, lineHeight: 14, fontWeight: '800', letterSpacing: 0.8 },
  nextClassName: { color: colors.text, fontSize: 17, lineHeight: 23, fontWeight: '800', marginTop: 2 },
  nextClassDetail: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  noClassText: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 23, fontWeight: '700' },
  date: { color: colors.muted, fontSize: 13, marginTop: 2, textTransform: 'capitalize' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  noticeButton: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  bell: { width: 20, height: 22, alignItems: 'center', justifyContent: 'center' },
  bellBody: { width: 14, height: 14, borderWidth: 1.7, borderColor: colors.text, borderBottomWidth: 0, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  bellBase: { position: 'absolute', bottom: 3, width: 18, height: 2, borderRadius: 1, backgroundColor: colors.text },
  bellClapper: { position: 'absolute', bottom: 0, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.text },
  noticeCount: { position: 'absolute', top: 3, right: 3, minWidth: 15, height: 15, paddingHorizontal: 3, borderRadius: 8, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.surface },
  noticeCountText: { color: colors.text, fontSize: 8, fontWeight: '800', textAlign: 'center' },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#260F11', borderWidth: 1.5, borderColor: colors.action, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: colors.text, fontSize: 14, fontWeight: '800' },
  stack: { gap: 6 },
  surfaceCard: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  metricsGrid: { gap: 0 },
  metricRow: { flexDirection: 'row', alignItems: 'stretch' },
  metricVerticalDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 8 },
  metricHorizontalDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 15 },
  classPanel: { paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  liveClass: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  classStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minWidth: 104 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  liveLabel: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.45 },
  liveClassDetails: { flex: 1, alignItems: 'flex-end' },
  classInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  classEyebrow: { color: colors.muted, fontSize: 9, lineHeight: 13, fontWeight: '700', letterSpacing: 0.5 },
  classTitle: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '700', marginTop: 2 },
  cardSupporting: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  classDetailRight: { alignItems: 'flex-end', minWidth: 78 },
  deadlineLabel: { color: colors.muted, fontSize: 8, fontWeight: '700', letterSpacing: 0.5 },
  deadlineValue: { color: colors.accent, fontSize: 12, fontWeight: '700', marginTop: 3 },
  recommendationNote: { width: 90, color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'right' },
  enrollmentNotice: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 12 },
  enrollmentFlag: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  enrollmentText: { flex: 1, color: colors.muted, fontSize: 10, lineHeight: 15 },
  trainingCard: { padding: 15, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3, borderLeftColor: colors.accent, gap: 11 },
  trainingTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  trainingEyebrow: { color: colors.accent, fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
  trainingProgress: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  trainingBody: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  trainingTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  trainingButton: { minHeight: 40, paddingHorizontal: 12, borderRadius: 9, backgroundColor: colors.action, justifyContent: 'center' },
  trainingButtonText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  trainingTrack: { height: 5, borderRadius: 4, backgroundColor: '#421719', overflow: 'hidden' },
  trainingFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 4 },
  disclaimer: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: -7 },
});
