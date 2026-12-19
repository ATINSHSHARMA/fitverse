import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, LogOut, ShieldCheck, Smartphone } from 'lucide-react-native';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { GlassCard } from '../src/components/GlassCard';
import { supabase } from '../src/lib/supabase';
import { getBiometricLockEnabled, isBiometricAvailable, setBiometricLockEnabled } from '../src/lib/biometrics';
import { scheduleDailyWorkoutReminder } from '../src/lib/notifications';

export default function MobileSettingsScreen() {
  const router = useRouter();
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);

  useEffect(() => {
    isBiometricAvailable().then(setBioAvailable);
    getBiometricLockEnabled().then(setBioEnabled);
  }, []);

  const toggleBiometrics = async (val: boolean) => {
    setBioEnabled(val);
    await setBiometricLockEnabled(val);
  };

  const enableReminder = async () => {
    const id = await scheduleDailyWorkoutReminder(18, 0);
    if (id) Alert.alert('Reminder Set', 'Daily 6:00 PM workout reminder scheduled.');
    else Alert.alert('Permission Needed', 'Allow notifications in OS settings.');
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <GlassCard style={{ marginBottom: 14 }}>
        <View style={styles.rowBetween}>
          <View style={styles.rowCenter}>
            <ShieldCheck color={FITVERSE_COLORS.electricLime} size={18} />
            <View>
              <Text style={styles.label}>Face ID / Biometric Lock</Text>
              <Text style={styles.sub}>
                {bioAvailable ? 'Protect private health records' : 'Biometric hardware unavailable'}
              </Text>
            </View>
          </View>
          <Switch
            value={bioEnabled}
            onValueChange={toggleBiometrics}
            disabled={!bioAvailable}
            trackColor={{ true: FITVERSE_COLORS.electricLime }}
          />
        </View>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <TouchableOpacity style={styles.rowCenter} onPress={enableReminder}>
          <Bell color={FITVERSE_COLORS.hydrationAqua} size={18} />
          <View>
            <Text style={styles.label}>Schedule Daily 6 PM Workout Reminder</Text>
            <Text style={styles.sub}>Uses native local notifications</Text>
          </View>
        </TouchableOpacity>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <View style={styles.rowCenter}>
          <Smartphone color="#98A2B3" size={18} />
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Apple HealthKit &amp; Android Health Connect</Text>
            <Text style={styles.sub}>
              Not Connected. Native HealthKit / Health Connect bridges require explicit OS entitlements and user permission grants before any device sync occurs.
            </Text>
          </View>
        </View>
      </GlassCard>

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <LogOut color="#F87171" size={18} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian },
  scroll: { padding: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { color: '#F4F7FB', fontSize: 15, fontWeight: '700' },
  sub: { color: '#98A2B3', fontSize: 12, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(239,68,68,0.14)',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
  },
  logoutText: { color: '#F87171', fontWeight: '700', fontSize: 15 },
});
