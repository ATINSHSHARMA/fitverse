import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Check, Dumbbell, Timer } from 'lucide-react-native';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { GlassCard } from '../../src/components/GlassCard';
import { supabase } from '../../src/lib/supabase';

interface MobileExercise {
  id: string;
  name: string;
  muscle_group: string;
  equipment: string;
  default_sets: number;
  default_reps: string;
}

export default function MobileWorkoutScreen() {
  const [exercises, setExercises] = useState<MobileExercise[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState('40');
  const [repsInput, setRepsInput] = useState('10');
  const [restSec, setRestSec] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from('exercises')
      .select('id, name, muscle_group, equipment, default_sets, default_reps')
      .limit(20)
      .then(({ data }) => {
        if (data) setExercises(data as MobileExercise[]);
      });
  }, []);

  useEffect(() => {
    if (restSec <= 0) return;
    const t = setInterval(() => setRestSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [restSec]);

  const startQuickSession = async () => {
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({ user_id: user.id, name: 'Mobile Training Session', status: 'in_progress' })
      .select('id')
      .single();
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setActiveSessionId(data.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  const logSet = async (exerciseId: string) => {
    if (!supabase || !activeSessionId) {
      Alert.alert('Start Session', 'Tap "Start Session" first to log sets.');
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('workout_sets').insert({
      session_id: activeSessionId,
      exercise_id: exerciseId,
      user_id: user.id,
      set_number: 1,
      weight_kg: Number(weightInput) || 0,
      reps: Number(repsInput) || 0,
      completed: true,
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setRestSec(90);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.title}>Strength &amp; Workouts</Text>
          {!activeSessionId ? (
            <TouchableOpacity style={styles.startBtn} onPress={startQuickSession}>
              <Dumbbell color={FITVERSE_COLORS.obsidian} size={16} />
              <Text style={styles.startBtnText}>Start Session</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.timerBadge}>
              <Timer color={FITVERSE_COLORS.electricLime} size={14} />
              <Text style={styles.timerText}>Rest: {restSec}s</Text>
            </View>
          )}
        </View>

        {activeSessionId && (
          <GlassCard style={{ marginBottom: 14 }}>
            <Text style={styles.sub}>Active Set Logger (kg × reps)</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.numInput}
                keyboardType="numeric"
                value={weightInput}
                onChangeText={setWeightInput}
                placeholder="kg"
                placeholderTextColor="#667085"
              />
              <TextInput
                style={styles.numInput}
                keyboardType="numeric"
                value={repsInput}
                onChangeText={setRepsInput}
                placeholder="reps"
                placeholderTextColor="#667085"
              />
            </View>
          </GlassCard>
        )}

        {exercises.map((ex) => (
          <GlassCard key={ex.id} style={{ marginBottom: 10 }}>
            <View style={styles.exRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.exName}>{ex.name}</Text>
                <Text style={styles.exMeta}>
                  {ex.muscle_group.toUpperCase()} • {ex.equipment} • {ex.default_sets}×{ex.default_reps}
                </Text>
              </View>
              <TouchableOpacity style={styles.logBtn} onPress={() => logSet(ex.id)}>
                <Check color={FITVERSE_COLORS.obsidian} size={16} />
              </TouchableOpacity>
            </View>
          </GlassCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian },
  scroll: { padding: 16, paddingBottom: 110 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { color: '#F4F7FB', fontSize: 24, fontWeight: '800' },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FITVERSE_COLORS.electricLime,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  startBtnText: { color: FITVERSE_COLORS.obsidian, fontWeight: '700', fontSize: 13 },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  timerText: { color: FITVERSE_COLORS.electricLime, fontWeight: '700', fontSize: 13 },
  sub: { color: '#98A2B3', fontSize: 12, marginBottom: 8 },
  inputRow: { flexDirection: 'row', gap: 10 },
  numInput: {
    flex: 1,
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    color: '#F4F7FB',
    borderRadius: 12,
    padding: 10,
    fontSize: 15,
    fontWeight: '700',
  },
  exRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  exName: { color: '#F4F7FB', fontSize: 15, fontWeight: '700' },
  exMeta: { color: '#98A2B3', fontSize: 12, marginTop: 3 },
  logBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: FITVERSE_COLORS.electricLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
