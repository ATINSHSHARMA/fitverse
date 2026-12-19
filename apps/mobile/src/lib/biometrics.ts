import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BIOMETRIC_PREF_KEY = 'fitverse_biometric_lock';

export async function isBiometricAvailable(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  return hasHardware && enrolled;
}

export async function getBiometricLockEnabled(): Promise<boolean> {
  const val = await AsyncStorage.getItem(BIOMETRIC_PREF_KEY);
  return val === 'true';
}

export async function setBiometricLockEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_PREF_KEY, enabled ? 'true' : 'false');
}

export async function authenticateBiometric(): Promise<boolean> {
  const available = await isBiometricAvailable();
  if (!available) return true;
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock FITVERSE',
    fallbackLabel: 'Use Passcode',
  });
  return result.success;
}
