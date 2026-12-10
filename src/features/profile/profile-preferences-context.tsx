import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { defaultPreferences, demoCustomerNumber, readPreferences, type AppPreferences, type HomeSection } from './profile-preferences';
import { readTrainingProfile, type TrainingProfile } from './training-profile';

const storageKey = `@moveup/demo/${demoCustomerNumber}/preferences`;
const profilePhotoKey = `@moveup/demo/${demoCustomerNumber}/photo`;
const trainingProfileKey = `@moveup/demo/${demoCustomerNumber}/training-profile`;

type PreferencesContextValue = {
  preferences: AppPreferences;
  profilePhoto: string | null;
  trainingProfile: TrainingProfile | null;
  ready: boolean;
  storageError: boolean;
  updatePreferences: (update: (current: AppPreferences) => AppPreferences) => void;
  saveHomeSections: (homeSections: readonly HomeSection[]) => Promise<void>;
  saveProfilePhoto: (photo: string | null) => Promise<void>;
  saveTrainingProfile: (profile: TrainingProfile) => Promise<void>;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [trainingProfile, setTrainingProfile] = useState<TrainingProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const currentPreferences = useRef(defaultPreferences);
  const pendingWrite = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    AsyncStorage.multiGet([storageKey, profilePhotoKey, trainingProfileKey]).then(([[, value], [, photo], [, training]]) => {
      if (!active) return;
      setProfilePhoto(photo?.startsWith('data:image/jpeg;base64,') ? photo : null);
      setTrainingProfile(readTrainingProfile(training));
      const saved = readPreferences(value);
      currentPreferences.current = saved;
      setPreferences(saved);
    }).catch(() => {
      if (active) setStorageError(true);
    }).finally(() => {
      if (active) setReady(true);
    });

    return () => { active = false; };
  }, []);

  const queuePreferenceWrite = useCallback((write: () => Promise<void>) => {
    const operation = pendingWrite.current.then(write).then(() => setStorageError(false));
    pendingWrite.current = operation.catch(() => setStorageError(true));
    return operation;
  }, []);

  const updatePreferences = useCallback((update: (current: AppPreferences) => AppPreferences) => {
    const next = update(currentPreferences.current);
    currentPreferences.current = next;
    setPreferences(next);

    void queuePreferenceWrite(() => AsyncStorage.setItem(storageKey, JSON.stringify(currentPreferences.current)));
  }, [queuePreferenceWrite]);

  const saveHomeSections = useCallback((homeSections: readonly HomeSection[]) => queuePreferenceWrite(async () => {
    await AsyncStorage.setItem(storageKey, JSON.stringify({ ...currentPreferences.current, homeSections }));
    const next = { ...currentPreferences.current, homeSections };
    currentPreferences.current = next;
    setPreferences(next);
  }), [queuePreferenceWrite]);

  const saveProfilePhoto = useCallback(async (photo: string | null) => {
    if (photo) await AsyncStorage.setItem(profilePhotoKey, photo);
    else await AsyncStorage.removeItem(profilePhotoKey);
    setProfilePhoto(photo);
  }, []);

  const saveTrainingProfile = useCallback(async (profile: TrainingProfile) => {
    await AsyncStorage.setItem(trainingProfileKey, JSON.stringify(profile));
    setTrainingProfile(profile);
  }, []);

  const value = useMemo(() => ({
    preferences, profilePhoto, trainingProfile, ready, storageError,
    updatePreferences, saveHomeSections, saveProfilePhoto, saveTrainingProfile,
  }), [preferences, profilePhoto, trainingProfile, ready, storageError, updatePreferences, saveHomeSections, saveProfilePhoto, saveTrainingProfile]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function useAppPreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('App preferences provider is missing.');
  return context;
}
