import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { supabase } from '../src/lib/supabase';
import { authenticateBiometric, getBiometricLockEnabled } from '../src/lib/biometrics';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const bioEnabled = await getBiometricLockEnabled();
        if (bioEnabled) {
          const ok = await authenticateBiometric();
          if (mounted && !ok) setLocked(true);
        }

        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (mounted) setHasSession(Boolean(data.session));

          supabase.auth.onAuthStateChange((_event, session) => {
            if (mounted) setHasSession(Boolean(session));
          });
        }
      } finally {
        if (mounted) setReady(true);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !supabase) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!hasSession && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (hasSession && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [ready, hasSession, segments, router]);

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={FITVERSE_COLORS.electricLime} size="large" />
      </View>
    );
  }

  if (locked) {
    return (
      <View style={styles.center}>
        <Text style={styles.lockTitle}>FITVERSE Locked</Text>
        <TouchableOpacity
          style={styles.unlockBtn}
          onPress={async () => {
            const ok = await authenticateBiometric();
            if (ok) setLocked(false);
          }}
        >
          <Text style={styles.unlockText}>Unlock with Biometrics</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: FITVERSE_COLORS.obsidian },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="coach" options={{ headerShown: true, title: 'AI Coach', headerStyle: { backgroundColor: FITVERSE_COLORS.obsidianSurface }, headerTintColor: '#F4F7FB' }} />
        <Stack.Screen name="settings" options={{ headerShown: true, title: 'Settings', headerStyle: { backgroundColor: FITVERSE_COLORS.obsidianSurface }, headerTintColor: '#F4F7FB' }} />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: FITVERSE_COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lockTitle: {
    color: '#F4F7FB',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  unlockBtn: {
    backgroundColor: FITVERSE_COLORS.electricLime,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  unlockText: {
    color: FITVERSE_COLORS.obsidian,
    fontWeight: '700',
  },
});
