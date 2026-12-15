import AsyncStorage from '@react-native-async-storage/async-storage';

import { demoCustomerNumber } from '@/features/profile/profile-preferences';

const sessionStorageKey = `@moveup/demo/${demoCustomerNumber}/session`;
const activeSessionValue = 'signed-in';

export async function readDemoSession(): Promise<boolean> {
  return (await AsyncStorage.getItem(sessionStorageKey)) === activeSessionValue;
}

export async function saveDemoSession(): Promise<void> {
  await AsyncStorage.setItem(sessionStorageKey, activeSessionValue);
}

export async function clearDemoSession(): Promise<void> {
  await AsyncStorage.removeItem(sessionStorageKey);
}
