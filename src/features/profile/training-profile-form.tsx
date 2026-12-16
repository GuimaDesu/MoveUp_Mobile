import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';

import { useAppPreferences } from './profile-preferences-context';
import {
  emptyTrainingProfile,
  goalsMaxLength,
  parseTrainingMetric,
  toggleScheduleDay,
  weekdays,
  type DayType,
  type TrainingProfile,
  type Weekday,
  type WeeklySchedule,
} from './training-profile';

export function TrainingProfileForm({ allowSkip = false, onSaved }: { allowSkip?: boolean; onSaved?: () => void }) {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();
  const { trainingProfile, saveTrainingProfile } = useAppPreferences();
  const initial = trainingProfile ?? emptyTrainingProfile;
  const [age, setAge] = useState(initial.age?.toString() ?? '');
  const [weight, setWeight] = useState(initial.weightKg?.toString().replace('.', ',') ?? '');
  const [height, setHeight] = useState(initial.heightCm?.toString().replace('.', ',') ?? '');
  const [goals, setGoals] = useState(initial.goals);
  const [schedule, setSchedule] = useState(initial.schedule);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function persist(profile: TrainingProfile) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError('');
    Keyboard.dismiss();
    try {
      await saveTrainingProfile(profile);
      onSaved?.();
    } catch {
      setError('Não foi possível guardar os dados de treino. Tenta novamente.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  function save() {
    const ageYears = parseTrainingMetric(age, true);
    const weightKg = parseTrainingMetric(weight);
    const heightCm = parseTrainingMetric(height);

    if (ageYears === undefined || (ageYears !== null && (ageYears < 13 || ageYears > 120))) {
      setError('Indica uma idade entre 13 e 120 anos ou deixa o campo em branco.');
    } else if (weightKg === undefined || (weightKg !== null && weightKg > 500)) {
      setError('Indica um peso até 500 kg ou deixa o campo em branco.');
    } else if (heightCm === undefined || (heightCm !== null && heightCm > 300)) {
      setError('Indica uma altura até 300 cm ou deixa o campo em branco.');
    } else {
      void persist({ age: ageYears, weightKg, heightCm, goals: goals.trim(), schedule });
    }
  }

  function toggleDay(day: Weekday, type: DayType) {
    setSchedule((current) => toggleScheduleDay(current, day, type));
  }

  return (
    <View style={styles.form}>
      <Text style={styles.help}>Preenche apenas os dados de treino que pretendes partilhar com o profissional atribuído. Os campos são opcionais.</Text>

      <View style={styles.metrics}>
        <MetricField label="Idade" value={age} placeholder="25" onChange={setAge} integer disabled={saving} />
        <MetricField label="Peso (kg)" value={weight} placeholder="70,5" onChange={setWeight} disabled={saving} />
        <MetricField label="Altura (cm)" value={height} placeholder="175" onChange={setHeight} disabled={saving} />
      </View>

      <View style={ui.group}>
        <Text style={styles.label}>Metas</Text>
        <TextInput
          accessibilityLabel="Metas"
          editable={!saving}
          maxLength={goalsMaxLength}
          multiline
          placeholder="Ex.: melhorar a resistência e treinar com regularidade"
          placeholderTextColor={colors.muted}
          style={[ui.input, styles.field, styles.goals]}
          value={goals}
          onChangeText={setGoals}
        />
      </View>

      <View style={styles.schedule}>
        <Text style={styles.help}>Cada dia pode ser de treino ou de descanso. Toca novamente para o deixar sem plano.</Text>
        <WeekdaysPicker title="Dias de treino" type="training" schedule={schedule} disabled={saving} onToggle={toggleDay} />
        <WeekdaysPicker title="Dias de descanso" type="rest" schedule={schedule} disabled={saving} onToggle={toggleDay} />
      </View>

      {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: saving, busy: saving }}
        disabled={saving}
        onPress={save}
        style={ui.primaryButton}
      >
        <Text style={[ui.buttonText, ui.onAction]}>{saving ? 'A guardar…' : 'Guardar dados de treino'}</Text>
      </Pressable>
      {allowSkip ? (
        <Pressable accessibilityRole="button" disabled={saving} onPress={() => void persist(emptyTrainingProfile)} style={ui.secondaryButton}>
          <Text style={ui.buttonText}>Configurar mais tarde</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function MetricField({ label, value, placeholder, onChange, integer = false, disabled }: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  integer?: boolean;
  disabled: boolean;
}) {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();

  return (
    <View style={[ui.group, styles.metric]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        editable={!disabled}
        keyboardType={integer ? 'number-pad' : 'decimal-pad'}
        maxLength={10}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={[ui.input, styles.field]}
        value={value}
        onChangeText={onChange}
      />
    </View>
  );
}

function WeekdaysPicker({ title, type, schedule, disabled, onToggle }: {
  title: string;
  type: DayType;
  schedule: WeeklySchedule;
  disabled: boolean;
  onToggle: (day: Weekday, type: DayType) => void;
}) {
  const styles = useStyles();

  return (
    <View style={styles.week}>
      <Text accessibilityRole="header" style={styles.label}>{title}</Text>
      <View style={styles.days}>
        {weekdays.map(({ id, label, short }) => {
          const checked = schedule[id] === type;
          return (
            <Pressable
              key={id}
              accessibilityRole="checkbox"
              accessibilityLabel={title + ', ' + label}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              onPress={() => onToggle(id, type)}
              style={[styles.day, checked && (type === 'training' ? styles.trainingDay : styles.restDay)]}
            >
              <Text style={[styles.dayLabel, checked && (type === 'training' ? styles.trainingLabel : styles.restLabel)]}>{short}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  form: { gap: 16 },
  help: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexGrow: 1, flexBasis: 88, minWidth: 88 },
  label: { color: colors.text, fontSize: 14, fontWeight: '700' },
  field: { borderWidth: 1, borderColor: colors.border },
  goals: { minHeight: 90, textAlignVertical: 'top' },
  schedule: { gap: 12 },
  week: { gap: 6 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  day: { minWidth: 44, minHeight: 44, padding: 5, justifyContent: 'center', alignItems: 'center', borderRadius: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dayLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  trainingDay: { borderColor: colors.accent, backgroundColor: colors.accentSurface },
  trainingLabel: { color: colors.accent },
  restDay: { borderColor: colors.success, backgroundColor: colors.successSurface },
  restLabel: { color: colors.success },
}));
