import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { defaultPreferences, readPreferences, type AppPreferences, type HomeSection } from './profile-preferences';
import { readTrainingProfile, weekdays, type TrainingProfile, type WeeklySchedule } from './training-profile';
import { getSupabaseClient } from '@/services/supabase/client';

type PreferencesContextValue = {
  memberId: string | null;
  loadFailed: boolean;
  retry: () => void;
  preferences: AppPreferences;
  profilePhoto: string | null;
  trainingProfile: TrainingProfile | null;
  onboardingComplete: boolean;
  ready: boolean;
  storageError: boolean;
  updatePreferences: (update: (current: AppPreferences) => AppPreferences) => void;
  saveHomeSections: (homeSections: readonly HomeSection[]) => Promise<void>;
  saveProfilePhoto: (photo: string | null) => Promise<void>;
  saveTrainingProfile: (profile: TrainingProfile) => Promise<void>;
  completeOnboarding: () => Promise<void>;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function AppPreferencesProvider({ children, accountId, accountName }: {
  children: ReactNode;
  accountId: string | null;
  accountName: string | null;
}) {
  const [ready, setReady] = useState(!accountId);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const retry = useCallback(() => {
    setReady(false);
    setLoadFailed(false);
    setAttempt((value) => value + 1);
  }, []);
  const [preferences, setPreferences] = useState<AppPreferences>(() => ({ ...defaultPreferences, displayName: accountName ?? '' }));
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [trainingProfile, setTrainingProfile] = useState<TrainingProfile | null>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const currentPreferences = useRef(preferences);
  const pendingWrite = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (accountId) {
      let active = true;
      const client = getSupabaseClient();
      void AsyncStorage.getItem('@moveup/' + accountId + '/photo').then((value) => {
        if (active && value?.startsWith('data:image/jpeg;base64,')) setProfilePhoto(value);
      }).catch(() => undefined);
      if (client) void Promise.all([
        client.from('training_profiles').select('age_years, weight_kg, height_cm, goals, training_days, rest_days, setup_complete').eq('user_id', accountId).maybeSingle(),
        client.from('user_preferences').select('theme, notify_gym, notify_classes, notify_coaching, home_sections, onboarding_completed_at').eq('user_id', accountId).maybeSingle(),
      ]).then(([training, saved]) => {
        if (training.error || saved.error) throw training.error ?? saved.error;
        if (!active) return;
        if (training.data?.setup_complete) {
          const schedule: WeeklySchedule = {};
          for (const [index, day] of weekdays.entries()) {
            if (training.data.training_days.includes(index + 1)) schedule[day.id] = 'training';
            else if (training.data.rest_days.includes(index + 1)) schedule[day.id] = 'rest';
          }
          setTrainingProfile(readTrainingProfile(JSON.stringify({ age: training.data.age_years, weightKg: training.data.weight_kg, heightCm: training.data.height_cm, goals: training.data.goals, schedule })));
        }
        const next = saved.data ? readPreferences(JSON.stringify({
          displayName: accountName, theme: saved.data.theme,
          notifications: { gym: saved.data.notify_gym, classes: saved.data.notify_classes, coaching: saved.data.notify_coaching },
          homeSections: saved.data.home_sections,
        })) : { ...defaultPreferences, displayName: accountName ?? '' };
        next.displayName = accountName ?? '';
        currentPreferences.current = next;
        setPreferences(next);
        setOnboardingComplete(Boolean(saved.data?.onboarding_completed_at));
      }).catch(() => {
        if (active) setLoadFailed(true);
      }).finally(() => {
        if (active) setReady(true);
      });
      else setTimeout(() => {
        if (active) {
          setLoadFailed(true);
          setReady(true);
        }
      }, 0);
      return () => { active = false; };
    }
  }, [attempt, accountId, accountName]);

  const writeRemotePreferences = useCallback(async (next: AppPreferences) => {
    if (!accountId) return;
    const client = getSupabaseClient();
    if (!client) throw new Error('Configuração Supabase em falta.');
    const { error } = await client.from('user_preferences').upsert({
      user_id: accountId, theme: next.theme,
      notify_gym: next.notifications.gym, notify_classes: next.notifications.classes,
      notify_coaching: next.notifications.coaching,
      home_sections: next.homeSections.map(({ id, visible, size }) => ({ id, visible, size })),
    }, { onConflict: 'user_id' });
    if (error) throw new Error('Não foi possível guardar as preferências na conta. Confirma a ligação.');
  }, [accountId]);

  const queuePreferenceWrite = useCallback((write: () => Promise<void>) => {
    const operation = pendingWrite.current.then(write).then(() => setStorageError(false));
    pendingWrite.current = operation.catch(() => setStorageError(true));
    return operation;
  }, []);

  const updatePreferences = useCallback((update: (current: AppPreferences) => AppPreferences) => {
    const next = update(currentPreferences.current);
    if (accountId) next.displayName = accountName ?? '';
    currentPreferences.current = next;
    setPreferences(next);

    void queuePreferenceWrite(() => writeRemotePreferences(currentPreferences.current));
  }, [queuePreferenceWrite, accountId, accountName, writeRemotePreferences]);

  const saveHomeSections = useCallback((homeSections: readonly HomeSection[]) => queuePreferenceWrite(async () => {
    if (accountId) await writeRemotePreferences({ ...currentPreferences.current, homeSections });
    // Theme and notification settings can change while the layout is saving.
    const next = { ...currentPreferences.current, homeSections };
    currentPreferences.current = next;
    setPreferences(next);
  }), [queuePreferenceWrite, accountId, writeRemotePreferences]);

  const saveProfilePhoto = useCallback(async (photo: string | null) => {
    if (accountId) {
      const key = '@moveup/' + accountId + '/photo';
      if (photo) await AsyncStorage.setItem(key, photo);
      else await AsyncStorage.removeItem(key);
    }
    setProfilePhoto(photo);
  }, [accountId]);

  const saveTrainingProfile = useCallback(async (profile: TrainingProfile) => {
    if (accountId) {
      const client = getSupabaseClient();
      if (!client) throw new Error('Configuração Supabase em falta.');
      const trainingDays: number[] = [];
      const restDays: number[] = [];
      for (const [index, day] of weekdays.entries()) {
        if (profile.schedule[day.id] === 'training') trainingDays.push(index + 1);
        else if (profile.schedule[day.id] === 'rest') restDays.push(index + 1);
      }
      const { error } = await client.from('training_profiles').upsert({
        user_id: accountId, age_years: profile.age, weight_kg: profile.weightKg,
        height_cm: profile.heightCm, goals: profile.goals, training_days: trainingDays,
        rest_days: restDays, setup_complete: true,
      }, { onConflict: 'user_id' });
      if (error) throw new Error('Não foi possível guardar o perfil de treino na conta. Confirma os valores e a ligação.');
      setTrainingProfile(profile);
      return;
    }
    setTrainingProfile(profile);
  }, [accountId]);

  const completeOnboarding = useCallback(async () => {
    if (!accountId) return;
    const client = getSupabaseClient();
    if (!client) throw new Error('Configuração Supabase em falta.');
    const { error } = await client.from('user_preferences').upsert({
      user_id: accountId,
      theme: currentPreferences.current.theme,
      notify_gym: currentPreferences.current.notifications.gym,
      notify_classes: currentPreferences.current.notifications.classes,
      notify_coaching: currentPreferences.current.notifications.coaching,
      home_sections: currentPreferences.current.homeSections.map(({ id, visible, size }) => ({ id, visible, size })),
      onboarding_completed_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (error) throw new Error('Não foi possível guardar a conclusão do tutorial. Verifica a ligação e tenta novamente.');
    setOnboardingComplete(true);
  }, [accountId]);

  const value = useMemo(() => ({
    memberId: accountId, loadFailed, retry,
    preferences, profilePhoto, trainingProfile, onboardingComplete, ready, storageError,
    updatePreferences, saveHomeSections, saveProfilePhoto, saveTrainingProfile, completeOnboarding,
  }), [accountId, loadFailed, retry, preferences, profilePhoto, trainingProfile, onboardingComplete, ready, storageError, updatePreferences, saveHomeSections, saveProfilePhoto, saveTrainingProfile, completeOnboarding]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function useAppPreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('App preferences provider is missing.');
  return context;
}
