import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppTheme } from '@/components/app-theme';
import { useDemoSession } from '@/features/session/demo-session';
import { exerciseCatalog } from '@/features/training/catalog';
import { parseTrainingSet, type TrainingSet } from '@/features/training/workout';
import { exerciseProgress } from '@/features/training/workout-log';

function nameOf(id: string) {
  return exerciseCatalog.find((exercise) => exercise.id === id)?.name ?? id;
}

function describe(set: TrainingSet) {
  return set.reps + ' rep. × ' + set.load.toLocaleString('pt-PT') + ' kg';
}

export function HistoryScreen({ selectedActivityId, selectedExerciseId }: { selectedActivityId?: string; selectedExerciseId?: string }) {
  const { ui } = useAppTheme();
  const { history } = useDemoSession();
  const [expanded, setExpanded] = useState<string | undefined>(selectedActivityId);
  const progress = exerciseProgress(history);
  const selectedExerciseName = selectedExerciseId
    ? exerciseCatalog.find((exercise) => exercise.id === selectedExerciseId)?.name ?? selectedExerciseId
    : undefined;
  const selectedLoads = selectedExerciseId ? history.flatMap((entry) => entry.sets
    .filter((set) => set.exerciseId === selectedExerciseId)
    .map((set) => set.load)) : [];
  const selectedRecord = selectedLoads.length ? Math.max(...selectedLoads) : null;

  return (
    <ScrollView contentContainerStyle={ui.tabScroll}>
      <View style={[ui.column, styles.content]}>
        <Text accessibilityRole="header" style={[ui.buttonText, styles.heading]}>Histórico</Text>
        <Text style={ui.muted}>Registos desta demonstração. São apagados ao terminar a sessão ou fechar a aplicação.</Text>
        {history.length === 0 && <Text style={ui.buttonText}>Ainda não registaste atividades.</Text>}
        {selectedExerciseName && selectedRecord !== null && <View accessibilityRole="summary" style={[ui.secondaryButton, styles.focusedRecord]}>
          <Text style={ui.label}>RECORD PESSOAL</Text>
          <Text style={[ui.buttonText, styles.focusedRecordTitle]}>{selectedExerciseName}</Text>
          <Text style={ui.muted}>{selectedRecord.toLocaleString('pt-PT')} kg</Text>
        </View>}
        {history.map((entry) => (
          <View key={entry.id} style={ui.group}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === entry.id }} style={ui.secondaryButton}
              onPress={() => setExpanded(expanded === entry.id ? undefined : entry.id)}>
              <Text style={ui.label}>{entry.source === 'plan' ? 'TREINO COM PLANO' : 'REGISTO MANUAL'}</Text>
              <Text style={ui.buttonText}>{entry.title}</Text>
              <Text style={ui.muted}>{new Date(entry.finishedAt).toLocaleString('pt-PT')} · {Math.floor(entry.durationSeconds / 60)} min {entry.durationSeconds % 60} s · {entry.sets.length} séries</Text>
            </Pressable>
            {expanded === entry.id && <View style={styles.details}>
              {entry.sets.map((set, i) => <Text key={i} style={ui.muted}>{nameOf(set.exerciseId)} · {describe(set)}</Text>)}
              {!!entry.notes && <Text style={ui.muted}>{entry.notes}</Text>}
            </View>}
          </View>
        ))}
        {progress.length > 0 && <View style={ui.group}>
          <Text accessibilityRole="header" style={ui.label}>EVOLUÇÃO DA CARGA</Text>
          {progress.map((item) => <Text key={item.id} style={ui.muted}>{nameOf(item.id)} · Recorde {item.best} kg · Variação {item.change > 0 ? '+' : ''}{item.change.toLocaleString('pt-PT')} kg</Text>)}
        </View>}
      </View>
    </ScrollView>
  );
}

export function ManualActivityScreen({ onSaved }: { onSaved: () => void }) {
  const { ui, colors } = useAppTheme();
  const { saveActivity } = useDemoSession();
  const [exerciseId, setExerciseId] = useState(exerciseCatalog[0].id);
  const [sets, setSets] = useState<TrainingSet[]>([]);
  const [reps, setReps] = useState('');
  const [load, setLoad] = useState('');
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const saved = useRef(false);

  function addSet() {
    const set = parseTrainingSet(exerciseId, reps, load);
    if (!set) { setMessage('Indica 1 a 999 repetições e uma carga de 0 a 1000 kg.'); return; }
    setSets((current) => [...current, set]);
    setMessage('');
  }
  function save() {
    const minutes = Number(duration.trim());
    if (!sets.length || !/^\d+$/.test(duration.trim()) || minutes < 1 || minutes > 1440) {
      setMessage('Adiciona pelo menos uma série e indica a duração entre 1 e 1440 minutos.');
      return;
    }
    if (saved.current) return;
    saved.current = true;
    const now = Date.now();
    saveActivity({ id: 'manual-' + now, title: 'Treino individual', source: 'manual', finishedAt: now, durationSeconds: minutes * 60, notes: notes.trim(), sets });
    onSaved();
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={ui.tabScroll}>
      <View style={[ui.column, styles.content]}>
        <Text accessibilityRole="header" style={[ui.buttonText, styles.heading]}>Registar atividade</Text>
        <Text style={ui.muted}>Regista um treino que já fizeste, mesmo sem plano.</Text>
        <Text style={ui.label}>EXERCÍCIO</Text>
        <View style={styles.choices}>{exerciseCatalog.map((item) => (
          <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: exerciseId === item.id }}
            style={[styles.chip, { backgroundColor: item.id === exerciseId ? colors.action : colors.surface }]} onPress={() => setExerciseId(item.id)}>
            <Text style={[ui.buttonText, exerciseId === item.id && ui.onAction]}>{item.name}</Text>
          </Pressable>
        ))}</View>
        <View style={styles.fields}>
          <View style={ui.flex}><Text style={ui.label}>Repetições</Text><TextInput accessibilityLabel="Repetições" keyboardType="number-pad" value={reps} onChangeText={setReps} style={ui.input} /></View>
          <View style={ui.flex}><Text style={ui.label}>Carga (kg)</Text><TextInput accessibilityLabel="Carga em quilogramas" keyboardType="decimal-pad" value={load} onChangeText={setLoad} style={ui.input} /></View>
        </View>
        <Pressable accessibilityRole="button" onPress={addSet} style={ui.secondaryButton}><Text style={ui.buttonText}>Adicionar série</Text></Pressable>
        {sets.map((set, i) => <View key={i} style={styles.fields}>
          <Text style={[ui.muted, ui.flex]}>{nameOf(set.exerciseId)} · {describe(set)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={'Remover série ' + (i + 1)} style={styles.remove} onPress={() => setSets((current) => current.filter((_, n) => n !== i))}><Text style={ui.accentText}>Remover</Text></Pressable>
        </View>)}
        <Text style={ui.label}>Duração (minutos)</Text>
        <TextInput accessibilityLabel="Duração em minutos" keyboardType="number-pad" style={ui.input} value={duration} onChangeText={setDuration} />
        <Text style={ui.label}>Observações (opcional)</Text>
        <TextInput accessibilityLabel="Observações" multiline maxLength={1000} style={ui.input} value={notes} onChangeText={setNotes} />
        {!!message && <Text accessibilityLiveRegion="polite" style={ui.accentText}>{message}</Text>}
        <Pressable accessibilityRole="button" onPress={save} style={ui.primaryButton}><Text style={[ui.buttonText, ui.onAction]}>Guardar atividade</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 28, textAlign: 'left', fontWeight: '900' },
  focusedRecord: { gap: 5 },
  focusedRecordTitle: { fontSize: 17, fontWeight: '800' },
  content: { gap: 12 }, fields: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 16 },
  details: { gap: 6, padding: 10 }, remove: { minHeight: 44, justifyContent: 'center' },
});

