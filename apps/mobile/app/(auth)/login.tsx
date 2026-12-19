import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import * as AppleAuthentication from 'expo-apple-authentication';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { isMobileSupabaseConfigured, supabase } from '../../src/lib/supabase';

export default function MobileLoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!supabase) {
      Alert.alert(
        'Configuration Needed',
        'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env.'
      );
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        Alert.alert('Sign In Failed', error.message);
        return;
      }
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    if (!supabase) return;
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (cred.identityToken) {
        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'apple',
          token: cred.identityToken,
        });
        if (error) Alert.alert('Apple Sign-In Error', error.message);
        else router.replace('/(tabs)');
      }
    } catch (e: unknown) {
      if ((e as { code?: string })?.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Apple Sign-In Unavailable', 'Ensure Apple Sign-In is configured in Supabase Auth.');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.brand}>FITVERSE</Text>
        <Text style={styles.tagline}>Your Body. Your Data. Your Transformation.</Text>

        {!isMobileSupabaseConfigured() && (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>
              Supabase env keys are missing in apps/mobile/.env. Copy .env.example to .env first.
            </Text>
          </View>
        )}

        <TextInput
          style={styles.input}
          placeholder="Email address"
          placeholderTextColor="#667085"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#667085"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSignIn} disabled={loading}>
          <Text style={styles.primaryBtnText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
        </TouchableOpacity>

        {Platform.OS === 'ios' && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={14}
            style={{ width: '100%', height: 46, marginTop: 10 }}
            onPress={handleAppleSignIn}
          />
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>New to FITVERSE? </Text>
          <Link href="/(auth)/register" style={styles.link}>
            Create account
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FITVERSE_COLORS.obsidian,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  brand: {
    color: FITVERSE_COLORS.electricLime,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagline: {
    color: '#98A2B3',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
  },
  warnBox: {
    backgroundColor: 'rgba(245,158,11,0.14)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  warnText: { color: '#FCD34D', fontSize: 12 },
  input: {
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    color: '#F4F7FB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: FITVERSE_COLORS.electricLime,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: FITVERSE_COLORS.obsidian,
    fontWeight: '700',
    fontSize: 15,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  footerText: { color: '#98A2B3', fontSize: 13 },
  link: { color: FITVERSE_COLORS.electricLime, fontSize: 13, fontWeight: '600' },
});
