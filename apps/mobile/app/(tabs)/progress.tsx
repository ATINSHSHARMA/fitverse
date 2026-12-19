import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Camera, Plus, Scale } from 'lucide-react-native';
import { assessBMI, calculateBMI } from '@fitverse/core';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { GlassCard } from '../../src/components/GlassCard';
import { supabase } from '../../src/lib/supabase';

export default function MobileProgressScreen() {
  const [weightInput, setWeightInput] = useState('70');
  const [heightCm, setHeightCm] = useState(172);
  const [age, setAge] = useState<number | null>(25);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    client.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      client
        .from('profiles')
        .select('current_weight_kg, height_cm, age')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.current_weight_kg) setWeightInput(String(data.current_weight_kg));
          if (data?.height_cm) setHeightCm(Number(data.height_cm));
          if (data?.age) setAge(data.age);
        });
    });
  }, []);

  const currentWeight = Number(weightInput) || 0;
  const bmiInfo = assessBMI(currentWeight, heightCm, age);

  const logWeight = async () => {
    if (!supabase || currentWeight < 25) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from('weight_logs').upsert(
      {
        user_id: user.id,
        weight_kg: currentWeight,
        bmi: calculateBMI(currentWeight, heightCm),
        logged_date: today,
      },
      { onConflict: 'user_id,logged_date' }
    );
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    await supabase.from('profiles').update({ current_weight_kg: currentWeight }).eq('id', user.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Alert.alert('Saved', `Logged ${currentWeight} kg (BMI ${bmiInfo.bmi})`);
  };

  const uploadPrivateProgressPhoto = async () => {
    if (!supabase) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Grant gallery permission to upload a progress photo.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (picked.canceled || !picked.assets[0]) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const uri = picked.assets[0].uri;
    const resp = await fetch(uri);
    const blob = await resp.blob();
    const path = `${user.id}/${Date.now()}-front.jpg`;

    const { error } = await supabase.storage
      .from('progress-photos')
      .upload(path, blob, { contentType: 'image/jpeg' });
    if (error) {
      Alert.alert('Upload Failed', error.message);
      return;
    }

    await supabase.from('progress_photos').insert({
      user_id: user.id,
      storage_path: path,
      photo_date: new Date().toISOString().slice(0, 10),
      pose: 'front',
      weight_kg: currentWeight,
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Alert.alert('Uploaded Privately', 'Your progress photo is saved in private storage.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Body Transformation &amp; BMI</Text>

        <GlassCard style={{ marginBottom: 14 }}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Scale color={FITVERSE_COLORS.electricLime} size={18} />
              <Text style={styles.cardHeading}>Log Weight (kg)</Text>
            </View>
          </View>
          <View style={styles.weightRow}>
            <TextInput
              style={styles.weightInput}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={logWeight}>
              <Plus color={FITVERSE_COLORS.obsidian} size={16} />
              <Text style={styles.saveText}>Log</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>

        <GlassCard style={{ marginBottom: 14 }}>
          <Text style={styles.cardHeading}>BMI Screening Indicator</Text>
          <Text style={styles.bmiBig}>{bmiInfo.bmi}</Text>
          <Text style={styles.bmiCat}>{bmiInfo.category}</Text>
          <Text style={styles.bmiGuide}>{bmiInfo.guidance}</Text>
        </GlassCard>

        <GlassCard>
          <Text style={styles.cardHeading}>Private Transformation Photo</Text>
          <Text style={styles.bmiGuide}>
            Stored in private Supabase Storage. Accessible only to your authenticated session.
          </Text>
          <TouchableOpacity style={styles.photoBtn} onPress={uploadPrivateProgressPhoto}>
            <Camera color="#F4F7FB" size={18} />
            <Text style={styles.photoBtnText}>Upload Private Progress Photo</Text>
          </TouchableOpacity>
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian },
  scroll: { padding: 16, paddingBottom: 110 },
  title: { color: '#F4F7FB', fontSize: 24, fontWeight: '800', marginBottom: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardHeading: { color: '#F4F7FB', fontSize: 15, fontWeight: '700' },
  weightRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  weightInput: {
    flex: 1,
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    color: '#F4F7FB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 18,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FITVERSE_COLORS.electricLime,
    borderRadius: 12,
    paddingHorizontal: 18,
  },
  saveText: { color: FITVERSE_COLORS.obsidian, fontWeight: '700' },
  bmiBig: { color: FITVERSE_COLORS.electricLime, fontSize: 36, fontWeight: '800', marginTop: 8 },
  bmiCat: { color: '#F4F7FB', fontSize: 14, fontWeight: '600', marginTop: 2 },
  bmiGuide: { color: '#98A2B3', fontSize: 12, lineHeight: 18, marginTop: 8 },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  photoBtnText: { color: '#F4F7FB', fontWeight: '600', fontSize: 14 },
});
