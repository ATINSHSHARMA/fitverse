import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Bot, Camera, Droplets, Dumbbell, Plus, Settings, Utensils } from 'lucide-react-native';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { GlassCard } from '../../src/components/GlassCard';
import { supabase } from '../../src/lib/supabase';
import { enqueueOfflineMutation, flushOfflineQueue, getOfflineQueueCount } from '../../src/lib/offline-queue';

export default function MobileHomeScreen() {
  const [name, setName] = useState('Athlete');
  const [calories, setCalories] = useState(0);
  const [calorieGoal, setCalorieGoal] = useState(2200);
  const [protein, setProtein] = useState(0);
  const [proteinGoal, setProteinGoal] = useState(140);
  const [waterMl, setWaterMl] = useState(0);
  const [waterGoal, setWaterGoal] = useState(3000);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    try {
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          // Flush any offline queued logs first
          await flushOfflineQueue(async (item) => {
            const { error } = await supabase!.from(item.table).insert({ ...item.payload, user_id: user.id });
            return !error;
          });

          const [{ data: profile }, { data: prefs }, { data: meals }, { data: water }] = await Promise.all([
            supabase.from('profiles').select('full_name, current_weight_kg').eq('id', user.id).maybeSingle(),
            supabase.from('user_preferences').select('calorie_goal, protein_goal_g, water_goal_ml').eq('user_id', user.id).maybeSingle(),
            supabase
              .from('meal_entries')
              .select('calories, protein_g')
              .eq('user_id', user.id)
              .gte('logged_at', `${todayIso}T00:00:00`),
            supabase
              .from('water_logs')
              .select('amount_ml')
              .eq('user_id', user.id)
              .eq('logged_date', todayIso),
          ]);

          if (profile?.full_name) setName(profile.full_name.split(' ')[0]);
          if (profile?.current_weight_kg) setWeightKg(Number(profile.current_weight_kg));
          if (prefs) {
            setCalorieGoal(prefs.calorie_goal ?? 2200);
            setProteinGoal(prefs.protein_goal_g ?? 140);
            setWaterGoal(prefs.water_goal_ml ?? 3000);
          }
          setCalories(Math.round((meals ?? []).reduce((a, m) => a + Number(m.calories), 0)));
          setProtein(Math.round((meals ?? []).reduce((a, m) => a + Number(m.protein_g), 0)));
          setWaterMl((water ?? []).reduce((a, w) => a + w.amount_ml, 0));
        }
      }
      setQueuedCount(await getOfflineQueueCount());
    } finally {
      setRefreshing(false);
    }
  }, [todayIso]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const logWaterQuick = async (amount: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setWaterMl((prev) => prev + amount);

    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('water_logs').insert({
      user_id: user.id,
      amount_ml: amount,
      logged_date: todayIso,
    });
    if (error) {
      await enqueueOfflineMutation('water_logs', { amount_ml: amount, logged_date: todayIso });
      setQueuedCount(await getOfflineQueueCount());
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadDashboard} tintColor={FITVERSE_COLORS.electricLime} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.subLabel}>FITVERSE ECOSYSTEM</Text>
            <Text style={styles.title}>Hey, {name}</Text>
          </View>
          <View style={styles.headerIcons}>
            <Link href="/coach" asChild>
              <TouchableOpacity style={styles.iconBtn} accessibilityLabel="AI Coach">
                <Bot color={FITVERSE_COLORS.aiViolet} size={20} />
              </TouchableOpacity>
            </Link>
            <Link href="/settings" asChild>
              <TouchableOpacity style={styles.iconBtn} accessibilityLabel="Settings">
                <Settings color="#F4F7FB" size={20} />
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        {queuedCount > 0 && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineText}>{queuedCount} offline log(s) queued for sync</Text>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          <Link href="/(tabs)/scan" asChild>
            <TouchableOpacity style={styles.primaryQuick}>
              <Camera color={FITVERSE_COLORS.obsidian} size={18} />
              <Text style={styles.primaryQuickText}>Scan Meal</Text>
            </TouchableOpacity>
          </Link>
          <Link href="/(tabs)/workout" asChild>
            <TouchableOpacity style={styles.secondaryQuick}>
              <Dumbbell color={FITVERSE_COLORS.electricLime} size={18} />
              <Text style={styles.secondaryQuickText}>Workout</Text>
            </TouchableOpacity>
          </Link>
          <Link href="/(tabs)/nutrition" asChild>
            <TouchableOpacity style={styles.secondaryQuick}>
              <Utensils color={FITVERSE_COLORS.nutritionCoral} size={18} />
              <Text style={styles.secondaryQuickText}>Add Meal</Text>
            </TouchableOpacity>
          </Link>
        </View>

        {/* Calories & Protein */}
        <GlassCard style={styles.cardGap}>
          <Text style={styles.cardTitle}>Today&apos;s Nutrition</Text>
          <View style={styles.metricRow}>
            <View>
              <Text style={styles.metricValue}>{calories}</Text>
              <Text style={styles.metricSub}>/ {calorieGoal} kcal</Text>
            </View>
            <View>
              <Text style={[styles.metricValue, { color: FITVERSE_COLORS.hydrationAqua }]}>{protein}g</Text>
              <Text style={styles.metricSub}>/ {proteinGoal}g protein</Text>
            </View>
            <View>
              <Text style={[styles.metricValue, { color: FITVERSE_COLORS.electricLime }]}>
                {Math.max(0, calorieGoal - calories)}
              </Text>
              <Text style={styles.metricSub}>kcal left</Text>
            </View>
          </View>
        </GlassCard>

        {/* Hydration */}
        <GlassCard style={styles.cardGap}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Droplets color={FITVERSE_COLORS.hydrationAqua} size={18} />
              <Text style={[styles.cardTitle, { marginLeft: 8, marginBottom: 0 }]}>Hydration</Text>
            </View>
            <Text style={styles.aquaValue}>{waterMl} / {waterGoal} ml</Text>
          </View>
          <View style={styles.waterBtnRow}>
            {[250, 500].map((amt) => (
              <TouchableOpacity key={amt} style={styles.waterBtn} onPress={() => logWaterQuick(amt)}>
                <Plus color={FITVERSE_COLORS.hydrationAqua} size={14} />
                <Text style={styles.waterBtnText}>{amt} ml</Text>
              </TouchableOpacity>
            ))}
          </View>
        </GlassCard>

        {/* Current Weight */}
        <GlassCard style={styles.cardGap}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Current Body Weight</Text>
            <Link href="/(tabs)/progress" style={styles.linkText}>View BMI →</Link>
          </View>
          <Text style={styles.metricValue}>{weightKg ? `${weightKg.toFixed(1)} kg` : '--'}</Text>
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian },
  scroll: { padding: 16, paddingBottom: 110 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  subLabel: { color: '#667085', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { color: '#F4F7FB', fontSize: 28, fontWeight: '800', marginTop: 2 },
  headerIcons: { flexDirection: 'row', gap: 10 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineBanner: {
    backgroundColor: 'rgba(245,158,11,0.15)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  offlineText: { color: '#FCD34D', fontSize: 12, fontWeight: '600' },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  primaryQuick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: FITVERSE_COLORS.electricLime,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryQuickText: { color: FITVERSE_COLORS.obsidian, fontWeight: '700', fontSize: 13 },
  secondaryQuick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 12,
    borderRadius: 14,
  },
  secondaryQuickText: { color: '#F4F7FB', fontWeight: '600', fontSize: 13 },
  cardGap: { marginBottom: 14 },
  cardTitle: { color: '#F4F7FB', fontSize: 15, fontWeight: '700', marginBottom: 10 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metricValue: { color: '#F4F7FB', fontSize: 24, fontWeight: '800' },
  metricSub: { color: '#98A2B3', fontSize: 12, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center' },
  aquaValue: { color: FITVERSE_COLORS.hydrationAqua, fontSize: 14, fontWeight: '700' },
  waterBtnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  waterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    paddingVertical: 10,
    borderRadius: 12,
  },
  waterBtnText: { color: '#F4F7FB', fontWeight: '600', fontSize: 13 },
  linkText: { color: FITVERSE_COLORS.electricLime, fontSize: 12, fontWeight: '600' },
});
