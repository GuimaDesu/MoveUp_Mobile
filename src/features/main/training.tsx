import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { type Animated, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { useWorkout } from '@/features/training/workout-context';
import { ExerciseInstructions, MuscleTags } from '@/features/training/exercise-instructions';
import { ExerciseMedia } from '@/features/training/exercise-media';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { TabScrollView } from '@/components/tab-scroll-view';
import { parseTrainingSet, type PlannedExercise, type TrainingSet } from '@/features/training/workout';

export function TrainingScreen({ active, scrollY, exerciseId, onSelectExercise, onHome, onFinish }: {
  active: boolean;
  scrollY: Animated.Value;
  exerciseId?: string;
  onSelectExercise: (id?: string) => void;
  onHome: () => void;
  onFinish: () => void;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { sets, recordSet, startWorkout, startedAt, exercises, finishWorkout, currentExerciseId, history,
    plan, workoutPlans, exerciseCatalog, refresh, busy, planId, selectPlan, selectWorkoutExercise } = useWorkout();
  const [choosingPlan, setChoosingPlan] = useState(false);
  const scroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const hasStarted = startedAt !== null;
  const position = exercises.findIndex((item) => item.id === exerciseId);
  const exercise = exercises[position];
  const next = exercises[position + 1];
  const catalogId = exercise?.catalogId ?? exercise?.id;
  const previousEntry = exercise ? history.find((entry) => entry.sets.some((set) => set.exerciseId === catalogId)) : undefined;
  const previousSets = previousEntry?.sets.filter((set) => set.exerciseId === catalogId) ?? [];
  const exercisesDone = exercises.filter(
    (item) => sets.filter((entry) => entry.exerciseId === item.id).length >= item.target,
  ).length;
  const plannedSetCount = exercises.reduce((total, item) => total + (item.addedByMember ? 0 : item.target), 0);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [exerciseId]);

  function openExercise(id: string) {
    if (hasStarted) selectWorkoutExercise(id);
    onSelectExercise(id);
  }

  async function startOrResume() {
    const id = currentExerciseId ?? exercises[0]?.id;
    if (!id) return;
    setChoosingPlan(false);
    if (!hasStarted && !await startWorkout(id)) return;
    onSelectExercise(id);
  }

  function leave() {
    if (exercise) {
      onSelectExercise();
    } else {
      onHome();
    }
  }

  return (
    <View style={ui.flex}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={ui.flex}>
        <TabScrollView ref={scroll} scrollY={scrollY} keyboardShouldPersistTaps="handled">
          <View style={[ui.column, styles.content]}>
            <Reveal>
              <View style={styles.toolbar}>
                <Pressable accessibilityRole="button" onPress={leave} style={styles.back}>
                  <Text style={styles.backText}>{exercise ? '‹  Plano' : '‹  Voltar'}</Text>
                </Pressable>
                <Text accessibilityRole="header" style={styles.toolbarTitle}>{exercise ? plan?.title : 'Plano de treino'}</Text>
                {startedAt !== null && <Clock since={startedAt} active={active} />}
              </View>
            </Reveal>

            {!plan ? <View style={ui.group}>
              <Text style={ui.muted}>{busy ? 'A carregar…' : 'Ainda não tens um plano atribuído.'}</Text>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => void refresh()} style={ui.secondaryButton}>
                <Text style={ui.buttonText}>Atualizar plano</Text>
              </Pressable>
            </View> : exercise ? (
              <ExerciseForm
                key={exercise.id}
                exercise={exercise}
                position={position + 1}
                total={exercises.length}
                sets={sets.filter((entry) => entry.exerciseId === exercise.id)}
                previousSets={previousSets}
                previousAt={previousEntry?.finishedAt ?? null}
                hasStarted={hasStarted}
                active={active}
                onStart={() => startWorkout(exercise.id)}
                onSave={recordSet}
                onNext={() => {
                  if (next) openExercise(next.id);
                  else leave();
                }}
                nextLabel={next ? 'Próximo exercício  →' : 'Voltar ao plano'}
              />
            ) : (
              <>
                <Reveal order={1}>
                  <View style={styles.planCard}>
                    <Text accessibilityRole="header" style={styles.title}>{plan.title}</Text>
                    <Text style={ui.muted}>{exercises.length} exercícios · {plannedSetCount} séries previstas</Text>
                    {!hasStarted && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded: choosingPlan }}
                        onPress={() => setChoosingPlan(!choosingPlan)}
                        style={styles.planChoiceButton}
                      >
                        <Text style={styles.backText}>{choosingPlan ? 'Fechar planos' : 'Trocar plano'}</Text>
                        <Text accessible={false} style={styles.backText}>{choosingPlan ? '⌃' : '⌄'}</Text>
                      </Pressable>
                    )}
                    {!hasStarted && choosingPlan && workoutPlans.map((option) => (
                      <Pressable
                        key={option.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: planId === option.id }}
                        onPress={() => {
                          selectPlan(option.id);
                          setChoosingPlan(false);
                        }}
                        style={({ pressed }) => [styles.planOption, (planId === option.id || pressed) && styles.planOptionSelected]}
                      >
                        <View style={ui.flex}>
                          <Text style={styles.cardTitle}>{option.title}</Text>
                          <Text style={ui.muted}>{option.exercises.length} exercícios</Text>
                        </View>
                        {planId === option.id && <Text accessible={false} style={styles.backText}>✓</Text>}
                      </Pressable>
                    ))}
                  </View>
                </Reveal>
                {hasStarted && <WorkoutProgress done={exercisesDone} total={exercises.length} />}
                {exercises.length === 0 && <Text style={ui.muted}>Este plano ainda não tem exercícios.</Text>}
                <Pressable accessibilityRole="button" disabled={!exercises.length || busy} style={ui.primaryButton} onPress={startOrResume}>
                  <Text style={[ui.buttonText, ui.onAction]}>{hasStarted ? 'Retomar treino' : 'Iniciar treino'}</Text>
                </Pressable>
                {hasStarted && <Pressable accessibilityRole="button" style={ui.secondaryButton} onPress={async () => { if (await finishWorkout()) onFinish(); }}>
                  <Text style={ui.buttonText}>Concluir e guardar treino</Text>
                </Pressable>}
                {exercises.map((item, index) => {
                  const recorded = sets.filter((entry) => entry.exerciseId === item.id).length;
                  const complete = recorded >= item.target;
                  const details = exerciseCatalog.find((exerciseItem) => exerciseItem.id === (item.catalogId ?? item.id));
                  return (
                    <Reveal key={item.id} order={index + 2}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={hasStarted
                          ? `${item.name}, ${recorded} de ${item.target} séries registadas`
                          : `${item.name}, ${item.target} séries`}
                        onPress={() => openExercise(item.id)}
                        style={({ pressed }) => [styles.exerciseCard, pressed && styles.exerciseCardPressed]}
                      >
                        <View style={styles.exerciseNumber}><Text style={styles.exerciseNumberText}>{String(index + 1).padStart(2, '0')}</Text></View>
                        <View style={ui.flex}>
                          <Text style={styles.cardTitle}>{item.name}</Text>
                          <Text style={ui.muted}>{item.addedByMember
                            ? (hasStarted ? `${recorded} séries registadas` : 'Adicionado por ti')
                            : `${item.target} ${item.reps ? '× ' + item.reps + ' reps.' : 'séries'}${hasStarted ? ` · ${recorded}/${item.target} séries` : ''}`}
                            {details?.equipment ? ` · ${details.equipment}` : ''}
                          </Text>
                        </View>
                        <Text accessible={false} style={[styles.exerciseStatus, complete && styles.exerciseStatusComplete]}>{complete ? '✓' : '›'}</Text>
                      </Pressable>
                    </Reveal>
                  );
                })}
              </>
            )}
          </View>
        </TabScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function WorkoutProgress({ done, total }: { done: number; total: number }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const ratio = total ? done / total : 0;
  return (
    <View style={styles.progressSummary}>
      <View style={styles.progressCaption}>
        <Text style={ui.label}>EXERCÍCIOS CONCLUÍDOS</Text>
        <Text style={styles.progressCount}>{done}/{total}</Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Exercícios concluídos"
        accessibilityValue={{ min: 0, max: total, now: done }}
        style={styles.progress}
      >
        <View style={[styles.progressFill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

function ExerciseForm({ exercise, position, total, sets, previousSets, previousAt, hasStarted, active, onStart, onSave, onNext, nextLabel }: {
  exercise: PlannedExercise;
  position: number;
  total: number;
  sets: TrainingSet[];
  previousSets: TrainingSet[];
  previousAt: number | null;
  hasStarted: boolean;
  active: boolean;
  onStart: () => void;
  onSave: (entry: TrainingSet, expectedCount: number) => Promise<boolean>;
  onNext: () => void;
  nextLabel: string;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const lastSet = sets.at(-1);
  const previousSet = previousSets.at(-1);
  const [reps, setReps] = useState(lastSet || !exercise.addedByMember ? String(lastSet?.reps ?? (exercise.reps || '')) : '');
  const [load, setLoad] = useState(lastSet || !exercise.addedByMember ? formatLoad(lastSet?.load ?? exercise.load) : '');
  const [message, setMessage] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showSeries, setShowSeries] = useState(false);
  const { exerciseCatalog } = useWorkout();
  const details = exerciseCatalog.find((item) => item.id === (exercise.catalogId ?? exercise.id));
  const targetReached = !exercise.addedByMember && sets.length >= exercise.target;

  async function save() {
    if (!hasStarted) return;
    setMessage('');
    const entry = parseTrainingSet(exercise.id, reps, load);
    setInvalid(!entry);
    if (!entry) {
      setMessage('Indica 1 a 999 repetições e uma carga de 0 a 1000 kg, com até duas casas decimais.');
      return;
    }
    Keyboard.dismiss();
    if (!await onSave(entry, sets.length)) return;
    setMessage(`Série ${sets.length + 1} registada.`);
  }

  return (
    <>
      <Reveal order={1}>
        <View style={styles.hero}>
          <Text style={ui.label}>Exercício {position} de {total}{targetReached ? ' · Concluído' : ''}</Text>
          <Text accessibilityRole="header" style={styles.title}>{exercise.name}</Text>
          <Text style={ui.muted}>{exercise.addedByMember ? 'Adicionado por ti' : `${exercise.target} séries${exercise.reps ? ' · ' + exercise.reps + ' repetições' : ''}`}{details?.equipment ? ` · ${details.equipment}` : ''}</Text>
          {details && <>
            <Text style={styles.description}>{details.description}</Text>
            <MuscleTags muscles={details.muscles} />
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showInstructions }} onPress={() => setShowInstructions(!showInstructions)} style={styles.planChoiceButton}>
              <Text style={styles.backText}>{showInstructions ? 'Ocultar instruções' : 'Como fazer'}</Text>
            </Pressable>
            {showInstructions && <ExerciseInstructions exercise={details} />}
            <ExerciseMedia exercise={details} active={active} />
          </>}
        </View>
      </Reveal>

      {!hasStarted && (
        <Pressable accessibilityRole="button" onPress={onStart} style={ui.primaryButton}>
          <Text style={[ui.buttonText, ui.onAction]}>Iniciar treino</Text>
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showSeries }}
        onPress={() => setShowSeries(!showSeries)}
        style={styles.seriesToggle}
      >
        <View style={ui.flex}>
          <Text style={styles.cardTitle}>{showSeries ? 'Ocultar séries' : 'Ver séries'}</Text>
          {hasStarted && <Text style={ui.muted}>{sets.length === 1 ? '1 registada' : sets.length + ' registadas'}</Text>}
        </View>
        <Text accessible={false} style={styles.backText}>{showSeries ? '⌃' : '⌄'}</Text>
      </Pressable>
      {showSeries && (
        <View style={styles.series}>
          {previousSet && previousAt !== null && (
            <View style={styles.previousRecord}>
              <Text style={styles.previousLabel}>ÚLTIMO REGISTO · {new Date(previousAt).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })}</Text>
              <Text style={styles.previousValue}>{previousSets.length} séries · {previousSet.reps} reps. × {formatLoad(previousSet.load)} kg</Text>
            </View>
          )}
          <View style={styles.seriesRow}>
            <Text style={styles.number}>#</Text>
            <Text style={[ui.label, ui.flex]}>CARGA (KG)</Text>
            <Text style={[ui.label, ui.flex]}>REPS</Text>
            <View style={styles.markSpace} />
          </View>
          {Array.from({ length: Math.max(exercise.target, sets.length + (hasStarted ? 1 : 0)) }, (_, index) => {
            const entry = sets[index];
            const canRecord = hasStarted && index === sets.length;
            return (
              <View key={index} style={[styles.seriesRow, styles.seriesCard, canRecord && styles.activeRow]}>
                <Text style={styles.number}>{index + 1}</Text>
                {canRecord ? (
                  <>
                    <TextInput accessibilityLabel="Carga em quilogramas" keyboardType="decimal-pad" value={load} onChangeText={setLoad} style={styles.smallInput} selectTextOnFocus />
                    <TextInput accessibilityLabel="Repetições" keyboardType="number-pad" value={reps} onChangeText={setReps} style={styles.smallInput} selectTextOnFocus />
                    <Pressable accessibilityRole="button" accessibilityLabel={`Registar série ${index + 1}`} style={styles.mark} onPress={save}>
                      <Text style={[ui.buttonText, ui.onAction]}>✓</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Text style={[ui.muted, ui.flex]}>{entry ? formatLoad(entry.load) : exercise.addedByMember ? '—' : formatLoad(exercise.load)}</Text>
                    <Text style={[ui.muted, ui.flex]}>{entry?.reps ?? (exercise.reps || '—')}</Text>
                    <Text accessibilityLabel={entry ? 'Série registada' : 'Série pendente'} style={styles.check}>{entry ? '✓' : '○'}</Text>
                  </>
                )}
              </View>
            );
          })}
          {!!message && <Text accessibilityLiveRegion="polite" style={invalid ? ui.accentText : ui.muted}>{message}</Text>}
        </View>
      )}

      {hasStarted && exercise.restSeconds !== 0 && <RestTimer active={active} duration={exercise.restSeconds ?? 90} />}
      <Pressable accessibilityRole="button" onPress={onNext} style={ui.secondaryButton}>
        <Text style={ui.buttonText}>{nextLabel}</Text>
      </Pressable>
    </>
  );
}

function useElapsed(since: number | null, active: boolean, limit = Infinity) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active || since === null) return;
    const update = () => setNow(Date.now());
    update();
    if (Date.now() - since >= limit * 1000) return;
    const interval = setInterval(() => {
      update();
      if (Date.now() - since >= limit * 1000) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [since, active, limit]);

  return since === null ? 0 : Math.max(0, Math.floor((now - since) / 1000));
}

function Clock({ since, active }: { since: number; active: boolean }) {
  const styles = useStyles();
  const time = formatTime(useElapsed(since, active));
  return <Text accessibilityLabel={`Tempo de treino: ${time}`} style={styles.badge}>{time}</Text>;
}

function RestTimer({ active, duration }: { active: boolean; duration: number }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const [since, setSince] = useState<number | null>(null);
  const elapsed = useElapsed(since, active, duration);
  const remaining = Math.max(0, duration - elapsed);
  const running = since !== null && remaining > 0;
  const finished = since !== null && remaining === 0;

  return (
    <View style={styles.rest}>
      <View style={styles.restHeader}>
        <View style={ui.flex}>
          <Text style={styles.cardTitle}>Descanso</Text>
          <Text accessibilityLiveRegion="polite" style={ui.muted}>{finished ? 'Descanso concluído' : running ? 'Tempo restante' : formatTime(duration)}</Text>
        </View>
        {since !== null && <Text style={styles.restTime}>{formatTime(remaining)}</Text>}
      </View>
      {since !== null && (
        <View accessibilityRole="progressbar" accessibilityLabel="Tempo de descanso restante" accessibilityValue={{ min: 0, max: duration, now: remaining }} style={styles.progress}>
          <View style={[styles.progressFill, { width: `${remaining / duration * 100}%` }]} />
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={() => setSince(running ? null : Date.now())} style={styles.planChoiceButton}>
        <Text style={styles.backText}>{running ? 'Terminar descanso' : finished ? 'Repetir descanso' : 'Iniciar descanso'}</Text>
      </Pressable>
    </View>
  );
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function formatLoad(load: number) {
  return String(load).replace('.', ',');
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 11 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  toolbarTitle: { color: colors.text, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  back: { minHeight: 44, justifyContent: 'center', paddingRight: 8 },
  backText: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  title: { color: colors.text, fontSize: 31, fontWeight: '900', letterSpacing: -0.5 },
  planCard: { padding: 16, gap: 8, borderRadius: 16, backgroundColor: colors.surface },
  planChoiceButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: 8 },
  planOption: { flexDirection: 'row', alignItems: 'center', minHeight: 48, padding: 10, gap: 8, borderRadius: 10, backgroundColor: colors.surfaceLow },
  planOptionSelected: { backgroundColor: colors.accentSurface },
  hero: { padding: 16, gap: 8, borderRadius: 16, backgroundColor: colors.surface },
  description: { color: colors.text, fontSize: 15, lineHeight: 21 },
  badge: { alignSelf: 'flex-start', color: colors.accent, backgroundColor: colors.accentBadge, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12, overflow: 'hidden', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progressSummary: { padding: 12, gap: 8, borderRadius: 12, backgroundColor: colors.surfaceLow },
  progressCaption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  progressCount: { color: colors.text, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progress: { backgroundColor: colors.border, height: 6, borderRadius: 4, overflow: 'hidden' },
  progressFill: { backgroundColor: colors.accent, height: '100%' },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  exerciseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 14, padding: 13, minHeight: 70 },
  exerciseCardPressed: { backgroundColor: colors.accentSurface },
  exerciseNumber: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.surfaceRaised },
  exerciseNumberText: { color: colors.accent, fontSize: 12, fontWeight: '900', fontVariant: ['tabular-nums'] },
  exerciseStatus: { width: 27, height: 27, color: colors.muted, textAlign: 'center', textAlignVertical: 'center', fontSize: 21, fontWeight: '700' },
  exerciseStatusComplete: { color: colors.success, fontSize: 17 },
  previousRecord: { padding: 12, gap: 5, borderRadius: 12, backgroundColor: colors.surfaceLow, borderLeftWidth: 3, borderLeftColor: colors.accent },
  previousLabel: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  previousValue: { color: colors.text, fontSize: 13, fontWeight: '700' },
  series: { gap: 6 },
  seriesToggle: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 48, borderRadius: 12, backgroundColor: colors.surface },
  seriesRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 },
  seriesCard: { minHeight: 46, backgroundColor: colors.surface, borderRadius: 10 },
  activeRow: { backgroundColor: colors.accentSurface, borderWidth: 1, borderColor: colors.accentBorder },
  number: { color: colors.text, minWidth: 24, textAlign: 'center', fontWeight: '700' },
  smallInput: { flex: 1, minWidth: 0, minHeight: 44, color: colors.text, backgroundColor: colors.surfaceRaised, borderRadius: 8, paddingHorizontal: 8, fontSize: 16 },
  mark: { width: 44, minHeight: 44, borderRadius: 22, backgroundColor: colors.action, justifyContent: 'center' },
  markSpace: { width: 44 },
  check: { width: 44, textAlign: 'center', color: colors.accent, fontSize: 19, fontWeight: '700' },
  rest: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, gap: 7, borderLeftWidth: 3, borderLeftColor: colors.accent },
  restHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  restTime: { color: colors.accent, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'] },
}));
