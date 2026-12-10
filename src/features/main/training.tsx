import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { type Animated, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { useDemoSession } from '@/features/session/demo-session';
import { exerciseCatalog } from '@/features/training/catalog';
import { ExerciseInstructions, MuscleTags } from '@/features/training/exercise-instructions';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { TabScrollView } from '@/components/tab-scroll-view';
import { parseTrainingSet, type PlannedExercise, type TrainingSet, workout } from '@/features/training/workout';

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
  const { sets, recordSet, startWorkout, startedAt, lastRecordedAt, exercises, finishWorkout, currentExerciseId } = useDemoSession();
  const scroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const position = exercises.findIndex((item) => item.id === exerciseId);
  const exercise = exercises[position];
  const next = exercises[position + 1];
  const exercisesDone = exercises.filter(
    (item) => sets.filter((entry) => entry.exerciseId === item.id).length >= item.target,
  ).length;

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (active && exercise) startWorkout(exercise.id);
  }, [active, exercise, startWorkout]);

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
                <Text accessibilityRole="header" style={styles.toolbarTitle}>{workout.title.toUpperCase()}</Text>
                {startedAt !== null && <Clock since={startedAt} active={active} />}
              </View>
            </Reveal>

            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Exercícios concluídos"
              accessibilityValue={{ min: 0, max: exercises.length, now: exercisesDone }}
              style={styles.progress}
            >
              <View style={[styles.progressFill, { width: `${exercisesDone / exercises.length * 100}%` }]} />
            </View>

            {exercise ? (
              <ExerciseForm
                key={exercise.id}
                exercise={exercise}
                position={position + 1}
                total={exercises.length}
                sets={sets.filter((entry) => entry.exerciseId === exercise.id)}
                restFrom={lastRecordedAt}
                active={active}
                onSave={recordSet}
                onNext={() => {
                  if (next) onSelectExercise(next.id);
                  else leave();
                }}
                nextLabel={next ? 'Próximo exercício  →' : 'Voltar ao plano'}
              />
            ) : (
              <>
                <Reveal order={1}>
                  <Text style={ui.label}>PLANO DE DEMONSTRAÇÃO</Text>
                  <Text accessibilityRole="header" style={styles.title}>O teu treino</Text>
                  <Text style={ui.muted}>{exercisesDone} de {exercises.length} exercícios concluídos</Text>
                </Reveal>
                <Pressable accessibilityRole="button" style={ui.primaryButton} onPress={() => {
                  onSelectExercise(currentExerciseId ?? exercises[0].id);
                }}>
                  <Text style={[ui.buttonText, ui.onAction]}>{startedAt === null ? 'Iniciar treino' : 'Retomar treino'}</Text>
                </Pressable>
                {sets.length > 0 && <Pressable accessibilityRole="button" style={ui.secondaryButton} onPress={() => { finishWorkout(); onFinish(); }}>
                  <Text style={ui.buttonText}>Concluir e guardar treino</Text>
                </Pressable>}
                {exercises.map((item, index) => {
                  const recorded = sets.filter((entry) => entry.exerciseId === item.id).length;
                  return (
                    <Reveal key={item.id} order={index + 2}>
                      <Pressable accessibilityRole="button" onPress={() => onSelectExercise(item.id)} style={styles.exerciseCard}>
                        <View style={ui.flex}>
                          <Text style={styles.cardTitle}>{item.name}</Text>
                          <Text style={ui.muted}>{item.muscle} · {item.addedByMember ? recorded + ' séries registadas' : recorded + ' de ' + item.target + ' séries'}</Text>
                        </View>
                        <Text accessible={false} style={styles.backText}>›</Text>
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

function ExerciseForm({ exercise, position, total, sets, restFrom, active, onSave, onNext, nextLabel }: {
  exercise: PlannedExercise;
  position: number;
  total: number;
  sets: TrainingSet[];
  restFrom: number | null;
  active: boolean;
  onSave: (entry: TrainingSet, expectedCount: number) => void;
  onNext: () => void;
  nextLabel: string;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const lastSet = sets.at(-1);
  const [reps, setReps] = useState(lastSet || !exercise.addedByMember ? String(lastSet?.reps ?? exercise.reps) : '');
  const [load, setLoad] = useState(lastSet || !exercise.addedByMember ? formatLoad(lastSet?.load ?? exercise.load) : '');
  const [message, setMessage] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const details = exerciseCatalog.find((item) => item.id === exercise.id);
  const targetReached = !exercise.addedByMember && sets.length >= exercise.target;

  function save() {
    const entry = parseTrainingSet(exercise.id, reps, load);
    setInvalid(!entry);
    if (!entry) {
      setMessage('Indica 1 a 999 repetições e uma carga de 0 a 1000 kg, com até duas casas decimais.');
      return;
    }
    Keyboard.dismiss();
    onSave(entry, sets.length);
    setMessage(`Série ${sets.length + 1} registada.`);
  }

  return (
    <>
      <Reveal order={1}>
        <View style={styles.hero}>
          <Text style={styles.badge}>{targetReached ? 'OBJETIVO ATINGIDO' : 'EM EXECUÇÃO'} · {position}/{total}</Text>
          <Text accessibilityRole="header" style={styles.title}>{exercise.name}</Text>
          <Text style={ui.muted}>{exercise.addedByMember ? 'Adicionado por ti' : `${exercise.target} séries · ${exercise.reps} repetições`}{details ? ` · ${details.equipment}` : ''}</Text>
          {details && <>
            <MuscleTags muscles={details.muscles} />
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showInstructions }} onPress={() => setShowInstructions(!showInstructions)} style={ui.secondaryButton}>
              <Text style={ui.buttonText}>{showInstructions ? 'Ocultar instruções' : 'Ver instruções de execução'}</Text>
            </Pressable>
            {showInstructions && <ExerciseInstructions exercise={details} />}
          </>}
        </View>
      </Reveal>

      <Reveal order={2}>
        <Text accessibilityRole="header" style={styles.section}>SÉRIES</Text>
        <View style={styles.series}>
          <View style={styles.seriesRow}>
            <Text style={styles.number}>#</Text>
            <Text style={[ui.label, ui.flex]}>CARGA (KG)</Text>
            <Text style={[ui.label, ui.flex]}>REPS</Text>
            <View style={styles.markSpace} />
          </View>
          {Array.from({ length: Math.max(exercise.target, sets.length + 1) }, (_, index) => {
            const entry = sets[index];
            const active = index === sets.length;
            return (
              <View key={index} style={[styles.seriesRow, styles.seriesCard, active && styles.activeRow]}>
                <Text style={styles.number}>{index + 1}</Text>
                {active ? (
                  <>
                    <TextInput accessibilityLabel="Carga em quilogramas" keyboardType="decimal-pad" value={load} onChangeText={setLoad} style={styles.smallInput} selectTextOnFocus />
                    <TextInput accessibilityLabel="Repetições" keyboardType="number-pad" value={reps} onChangeText={setReps} style={styles.smallInput} selectTextOnFocus />
                    <Pressable accessibilityRole="button" accessibilityLabel="Registar série" style={styles.mark} onPress={save}>
                      <Text style={[ui.buttonText, ui.onAction]}>✓</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Text style={[ui.muted, ui.flex]}>{entry ? formatLoad(entry.load) : '—'}</Text>
                    <Text style={[ui.muted, ui.flex]}>{entry?.reps ?? '—'}</Text>
                    <Text accessibilityLabel={entry ? 'Série registada' : 'Série pendente'} style={styles.check}>{entry ? '✓' : '○'}</Text>
                  </>
                )}
              </View>
            );
          })}
          {!!message && <Text accessibilityLiveRegion="polite" style={invalid ? ui.accentText : ui.muted}>{message}</Text>}
        </View>
      </Reveal>

      <Reveal order={3}><RestTimer since={restFrom} active={active} /></Reveal>
      <Reveal order={4}>
        <Pressable accessibilityRole="button" onPress={onNext} style={ui.primaryButton}>
          <Text style={[ui.buttonText, ui.onAction]}>{nextLabel}</Text>
        </Pressable>
      </Reveal>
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
  const elapsed = useElapsed(since, active);
  return <Text accessibilityLabel="Tempo de treino" style={styles.badge}>● {formatTime(elapsed)}</Text>;
}

function RestTimer({ since, active }: { since: number | null; active: boolean }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const duration = 90;
  const elapsed = useElapsed(since, active, duration);
  const remaining = Math.max(0, duration - elapsed);
  return (
    <View style={styles.rest}>
      <Text style={ui.label}>DESCANSO</Text>
      <Text style={styles.restTime}>{since ? formatTime(remaining) : '01:30'}</Text>
      <View accessibilityRole="progressbar" accessibilityLabel="Tempo de descanso restante" accessibilityValue={{ min: 0, max: duration, now: remaining }} style={styles.progress}>
        <View style={[styles.progressFill, { width: `${remaining / duration * 100}%` }]} />
      </View>
      <Text style={ui.muted}>{since ? remaining ? 'Até à próxima série' : 'Descanso concluído' : 'Começa após registares uma série'}</Text>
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
  toolbarTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  back: { minHeight: 44, justifyContent: 'center', paddingRight: 8 },
  backText: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  title: { color: colors.text, fontSize: 31, fontWeight: '900', letterSpacing: -0.5 },
  section: { color: colors.accent, fontSize: 13, fontWeight: '800', marginBottom: 8 },
  hero: { padding: 16, gap: 8, borderRadius: 16, backgroundColor: colors.surface },
  badge: { alignSelf: 'flex-start', color: colors.accent, backgroundColor: colors.accentBadge, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12, overflow: 'hidden', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progress: { backgroundColor: colors.border, height: 6, borderRadius: 4, overflow: 'hidden' },
  progressFill: { backgroundColor: colors.accent, height: '100%' },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  exerciseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 14, padding: 16, minHeight: 56 },
  series: { gap: 6 },
  seriesRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 },
  seriesCard: { minHeight: 46, backgroundColor: colors.surface, borderRadius: 10 },
  activeRow: { backgroundColor: colors.accentSurface, borderWidth: 1, borderColor: colors.accentBorder },
  number: { color: colors.text, minWidth: 24, textAlign: 'center', fontWeight: '700' },
  smallInput: { flex: 1, minWidth: 0, minHeight: 44, color: colors.text, backgroundColor: colors.surfaceRaised, borderRadius: 8, paddingHorizontal: 8, fontSize: 16 },
  mark: { width: 44, minHeight: 44, borderRadius: 22, backgroundColor: colors.action, justifyContent: 'center' },
  markSpace: { width: 44 },
  check: { width: 44, textAlign: 'center', color: colors.accent, fontSize: 19, fontWeight: '700' },
  rest: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, gap: 7, borderLeftWidth: 3, borderLeftColor: colors.accent },
  restTime: { color: colors.accent, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'] },
}));
