import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Mic, Plus, Search } from 'lucide-react-native';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { GlassCard } from '../../src/components/GlassCard';
import { supabase } from '../../src/lib/supabase';
import { getApiBaseUrl, getAuthHeaders } from '../../src/lib/api';

interface MobileFood {
  id: string;
  name: string;
  serving_label: string;
  serving_size_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  source_type: 'verified_label' | 'estimated_standard';
}

export default function MobileNutritionScreen() {
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState<MobileFood[]>([]);
  const [voiceInput, setVoiceInput] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from('food_items')
      .select('id, name, serving_label, serving_size_g, calories, protein_g, carbs_g, fat_g, source_type')
      .order('is_indian_food', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (data) setFoods(data as MobileFood[]);
      });
  }, []);

  const filtered = foods.filter((f) =>
    !query.trim() ? true : f.name.toLowerCase().includes(query.toLowerCase())
  );

  const quickLogFood = async (food: MobileFood) => {
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const today = new Date().toISOString().slice(0, 10);

    let { data: meal } = await supabase
      .from('meals')
      .select('id')
      .eq('user_id', user.id)
      .eq('meal_date', today)
      .eq('meal_type', 'lunch')
      .eq('is_planned', false)
      .limit(1)
      .maybeSingle();

    if (!meal) {
      const { data: created } = await supabase
        .from('meals')
        .insert({ user_id: user.id, meal_date: today, meal_type: 'lunch', name: 'lunch', is_planned: false })
        .select('id')
        .single();
      meal = created;
    }

    if (!meal) return;

    await supabase.from('meal_entries').insert({
      meal_id: meal.id,
      food_item_id: food.id,
      user_id: user.id,
      food_name: food.name,
      quantity: 1,
      grams: food.serving_size_g,
      calories: food.calories,
      protein_g: food.protein_g,
      carbs_g: food.carbs_g,
      fat_g: food.fat_g,
      fibre_g: 0,
      source_type: food.source_type,
      logged_at: `${today}T12:00:00.000Z`,
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Alert.alert('Logged', `${food.name} (${food.calories} kcal) added.`);
  };

  const parseNaturalMeal = async () => {
    if (!voiceInput.trim()) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${getApiBaseUrl()}/api/ai/voice-food`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ transcript: voiceInput, language: 'en' }),
      });
      const json = await res.json();
      if (!res.ok) {
        Alert.alert('Parse Error', json.error || 'Could not parse meal.');
        return;
      }
      const names = (json.items ?? []).map((i: { name: string; calories: number }) => `${i.name} (${i.calories} kcal)`).join(', ');
      Alert.alert('Parsed Meal Estimate', names || 'No items detected');
    } catch {
      Alert.alert('Network Error', 'Check EXPO_PUBLIC_API_BASE_URL in apps/mobile/.env.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Indian &amp; Global Nutrition</Text>

        <GlassCard style={{ marginBottom: 14 }}>
          <View style={styles.voiceRow}>
            <Mic color={FITVERSE_COLORS.aiViolet} size={18} />
            <Text style={styles.cardLabel}>Natural / Voice Meal Quick-Parse</Text>
          </View>
          <View style={styles.rowGap}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="e.g. 2 boiled eggs and 2 rotis..."
              placeholderTextColor="#667085"
              value={voiceInput}
              onChangeText={setVoiceInput}
            />
            <TouchableOpacity style={styles.parseBtn} onPress={parseNaturalMeal}>
              <Text style={styles.parseBtnText}>Parse</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>

        <View style={styles.searchWrap}>
          <Search color="#667085" size={16} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Roti, Dal, Paneer, Oats..."
            placeholderTextColor="#667085"
            value={query}
            onChangeText={setQuery}
          />
        </View>

        {filtered.map((f) => (
          <GlassCard key={f.id} style={{ marginBottom: 10 }}>
            <View style={styles.foodRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.foodName}>{f.name}</Text>
                <Text style={styles.foodMeta}>
                  {f.serving_label} • {f.calories} kcal • P:{f.protein_g}g •{' '}
                  {f.source_type === 'verified_label' ? 'Verified Label' : 'Estimated'}
                </Text>
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={() => quickLogFood(f)}>
                <Plus color={FITVERSE_COLORS.obsidian} size={16} />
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
  title: { color: '#F4F7FB', fontSize: 24, fontWeight: '800', marginBottom: 14 },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  cardLabel: { color: '#F4F7FB', fontWeight: '700', fontSize: 14 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    color: '#F4F7FB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  parseBtn: {
    backgroundColor: FITVERSE_COLORS.aiViolet,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  parseBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 14,
  },
  searchInput: { flex: 1, color: '#F4F7FB', fontSize: 14 },
  foodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  foodName: { color: '#F4F7FB', fontSize: 15, fontWeight: '700' },
  foodMeta: { color: '#98A2B3', fontSize: 12, marginTop: 3 },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: FITVERSE_COLORS.electricLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
