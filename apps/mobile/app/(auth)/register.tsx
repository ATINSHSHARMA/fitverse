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
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { supabase } from '../../src/lib/supabase';

export default function MobileRegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!supabase) {
      Alert.alert('Configuration Needed', 'Configure Supabase keys in apps/mobile/.env first.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak Password', 'Use at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) {
        Alert.alert('Registration Failed', error.message);
        return;
      }
      if (data.session) {
        router.replace('/(tabs)');
      } else {
        Alert.alert('Verify Email', 'Check your inbox to verify your email, then sign in.');
        router.replace('/(auth)/login');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Create FITVERSE Account</Text>
        <Text style={styles.sub}>Shared profile across Android, iOS &amp; Web</Text>

        <TextInput
          style={styles.input}
          placeholder="Full name"
          placeholderTextColor="#667085"
          value={fullName}
          onChangeText={setFullName}
        />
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
          placeholder="Password (min 8 chars)"
          placeholderTextColor="#667085"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Creating...' : 'Create Account'}</Text>
        </TouchableOpacity>

        <Link href="/(auth)/login" style={styles.backLink}>
          Already have an account? Sign in
        </Link>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  title: { color: '#F4F7FB', fontSize: 22, fontWeight: '700' },
  sub: { color: '#98A2B3', fontSize: 13, marginTop: 4, marginBottom: 20 },
  input: {
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    color: '#F4F7FB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  btn: {
    backgroundColor: FITVERSE_COLORS.electricLime,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  btnText: { color: FITVERSE_COLORS.obsidian, fontWeight: '700', fontSize: 15 },
  backLink: { color: FITVERSE_COLORS.electricLime, textAlign: 'center', marginTop: 18, fontSize: 13 },
});
