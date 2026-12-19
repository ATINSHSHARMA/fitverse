import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Camera, CheckCircle2, Image as ImageIcon, RefreshCw, Sparkles } from 'lucide-react-native';
import type { DetectedMealItem, MealScanResult } from '@fitverse/core';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { GlassCard } from '../../src/components/GlassCard';
import { getApiBaseUrl, getAuthHeaders } from '../../src/lib/api';

export default function MobileScanMealScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<MealScanResult | null>(null);
  const [items, setItems] = useState<DetectedMealItem[]>([]);

  const takePicture = async () => {
    if (!cameraRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const pic = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.75 });
    if (pic) {
      setPhotoUri(pic.uri);
      setPhotoBase64(pic.base64 ? `data:image/jpeg;base64,${pic.base64}` : null);
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Required', 'Allow photo library access to pick a meal photo.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      setPhotoUri(asset.uri);
      setPhotoBase64(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : null);
    }
  };

  const analyzePhoto = async () => {
    if (!photoBase64) {
      Alert.alert('Photo Required', 'Capture or select an image first.');
      return;
    }
    setAnalyzing(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${getApiBaseUrl()}/api/ai/scan-meal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ image_base64: photoBase64, mode: 'camera' }),
      });
      const json = await res.json();
      if (!res.ok) {
        Alert.alert('Scan Notice', json.error || 'Could not analyze meal photo.');
        return;
      }
      setResult(json);
      setItems(json.items ?? []);
    } catch {
      Alert.alert('Network Error', 'Ensure EXPO_PUBLIC_API_BASE_URL points to your running FITVERSE server.');
    } finally {
      setAnalyzing(false);
    }
  };

  const confirmAndSave = async () => {
    if (items.length === 0) return;
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(`${getApiBaseUrl()}/api/ai/scan-meal/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          scan_id: result?.scan_id,
          meal_date: today,
          meal_type: 'lunch',
          scan_mode: 'camera',
          items,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        Alert.alert('Save Failed', err.error || 'Could not log confirmed meal.');
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert('Saved', 'Confirmed meal logged to your nutrition diary.');
      setPhotoUri(null);
      setPhotoBase64(null);
      setResult(null);
      setItems([]);
    } finally {
      setSaving(false);
    }
  };

  if (!permission) return <View style={styles.container} />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>AI Meal Scanner</Text>
        <Text style={styles.subtitle}>
          Snap your plate, verify ingredients &amp; oil assumptions, then save.
        </Text>

        {!photoUri ? (
          permission.granted ? (
            <View style={styles.cameraBox}>
              <CameraView ref={cameraRef} style={styles.camera} facing="back" />
              <View style={styles.cameraControls}>
                <TouchableOpacity style={styles.galleryBtn} onPress={pickFromGallery}>
                  <ImageIcon color="#F4F7FB" size={20} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.shutterBtn} onPress={takePicture}>
                  <Camera color={FITVERSE_COLORS.obsidian} size={24} />
                </TouchableOpacity>
                <View style={{ width: 46 }} />
              </View>
            </View>
          ) : (
            <GlassCard style={styles.permCard}>
              <Text style={styles.permText}>
                Camera permission is required to scan meals live, or pick a photo from your gallery.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
                <Text style={styles.primaryBtnText}>Grant Camera Permission</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 10 }]} onPress={pickFromGallery}>
                <Text style={styles.secondaryBtnText}>Choose from Gallery</Text>
              </TouchableOpacity>
            </GlassCard>
          )
        ) : (
          <View style={styles.previewWrap}>
            <Image source={{ uri: photoUri }} style={styles.previewImg} />
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  setPhotoUri(null);
                  setPhotoBase64(null);
                  setResult(null);
                }}
              >
                <RefreshCw color="#F4F7FB" size={16} />
                <Text style={styles.secondaryBtnText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={analyzePhoto} disabled={analyzing}>
                {analyzing ? (
                  <ActivityIndicator color={FITVERSE_COLORS.obsidian} />
                ) : (
                  <>
                    <Sparkles color={FITVERSE_COLORS.obsidian} size={16} />
                    <Text style={styles.primaryBtnText}>Analyze Meal</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {result && (
          <GlassCard style={{ marginTop: 16 }}>
            <Text style={styles.cardHeading}>
              {result.meal_summary} ({result.confidence.toUpperCase()} CONFIDENCE)
            </Text>
            <Text style={styles.rangeText}>
              Estimated Range: {result.estimated_calorie_range.min} – {result.estimated_calorie_range.max} kcal
            </Text>
            <Text style={styles.disclaimer}>{result.disclaimer}</Text>

            {items.map((item) => (
              <View key={item.id} style={styles.itemBox}>
                <TextInput
                  style={styles.itemInput}
                  value={item.name}
                  onChangeText={(val) =>
                    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, name: val } : x)))
                  }
                />
                <View style={styles.macroInputs}>
                  <Text style={styles.macroLabel}>kcal: {item.calories} • P: {item.protein_g}g • {item.grams}g</Text>
                </View>
              </View>
            ))}

            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} onPress={confirmAndSave} disabled={saving}>
              <CheckCircle2 color={FITVERSE_COLORS.obsidian} size={16} />
              <Text style={styles.primaryBtnText}>{saving ? 'Saving...' : 'Confirm & Save Meal'}</Text>
            </TouchableOpacity>
          </GlassCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian },
  scroll: { padding: 16, paddingBottom: 110 },
  title: { color: '#F4F7FB', fontSize: 24, fontWeight: '800' },
  subtitle: { color: '#98A2B3', fontSize: 13, marginTop: 4, marginBottom: 16 },
  cameraBox: { borderRadius: 24, overflow: 'hidden', height: 380, backgroundColor: '#000' },
  camera: { flex: 1 },
  cameraControls: {
    position: 'absolute',
    bottom: 18,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  galleryBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(17,21,29,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: FITVERSE_COLORS.electricLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCard: { gap: 12 },
  permText: { color: '#F4F7FB', fontSize: 14, lineHeight: 20 },
  previewWrap: { gap: 12 },
  previewImg: { width: '100%', height: 280, borderRadius: 20, backgroundColor: '#11151D' },
  actionRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: FITVERSE_COLORS.electricLime,
    borderRadius: 14,
    paddingVertical: 13,
  },
  primaryBtnText: { color: FITVERSE_COLORS.obsidian, fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  secondaryBtnText: { color: '#F4F7FB', fontWeight: '600', fontSize: 14 },
  cardHeading: { color: '#F4F7FB', fontWeight: '700', fontSize: 15 },
  rangeText: { color: FITVERSE_COLORS.electricLime, fontWeight: '700', marginTop: 4 },
  disclaimer: { color: '#FCD34D', fontSize: 12, marginTop: 6, marginBottom: 10 },
  itemBox: {
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
  },
  itemInput: { color: '#F4F7FB', fontWeight: '600', fontSize: 14 },
  macroInputs: { marginTop: 4 },
  macroLabel: { color: '#98A2B3', fontSize: 12 },
});
