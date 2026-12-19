'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Barcode,
  Camera,
  CheckCircle2,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import type { DetectedMealItem, MealScanResult, MealType } from '@fitverse/core';
import { formatLocalDate, cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/controls';

type ScannerTab = 'camera' | 'voice' | 'barcode';

export default function ScanMealPage() {
  const [tab, setTab] = useState<ScannerTab>('camera');
  const [scanMode, setScanMode] = useState<'camera' | 'label'>('camera');
  const [mealDate, setMealDate] = useState(formatLocalDate());
  const [mealType, setMealType] = useState<MealType>('lunch');

  // Camera & upload state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Voice state
  const [voiceLang, setVoiceLang] = useState<'en' | 'hi'>('en');
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);

  // Barcode & External search state
  const [barcodeInput, setBarcodeInput] = useState('');
  const [extQuery, setExtQuery] = useState('');
  const [extResults, setExtResults] = useState<Array<Record<string, unknown>>>([]);

  // Confirmation workbench state
  const [scanResult, setScanResult] = useState<MealScanResult | null>(null);
  const [editableItems, setEditableItems] = useState<DetectedMealItem[]>([]);
  const [saving, setSaving] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const openLiveCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error('Camera access is not supported in this browser. Use Upload Photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 80);
    } catch {
      toast.error('Camera permission denied or unavailable. Please upload or drop an image.');
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `meal-${Date.now()}.jpg`, { type: 'image/jpeg' });
        setImageFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        stopCamera();
      },
      'image/jpeg',
      0.88
    );
  };

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please choose a JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Max image size is 5 MB.');
      return;
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    stopCamera();
  };

  const analyzeImage = async () => {
    if (!imageFile) {
      toast.error('Capture or upload a food photo first.');
      return;
    }
    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append('image', imageFile);
      fd.append('mode', scanMode);

      const res = await fetch('/api/ai/scan-meal', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not analyze meal image.');
        return;
      }
      setScanResult(data);
      setEditableItems(data.items ?? []);
      toast.success('Meal analyzed! Review and confirm portions below before saving.');
    } catch {
      toast.error('Network error analyzing meal.');
    } finally {
      setAnalyzing(false);
    }
  };

  const startVoiceCapture = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.info('Browser speech recognition is unavailable here—type your meal naturally below.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);

    rec.onresult = (event) => {
      const spoken = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? '')
        .join(' ')
        .trim();
      setTranscript((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.onerror = () => {
      setListening(false);
      toast.error('Microphone capture failed or permission was denied.');
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const parseVoiceTranscript = async () => {
    if (!transcript.trim()) {
      toast.error('Speak or type what you ate first.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/voice-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, language: voiceLang }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Voice parsing failed.');
        return;
      }
      setMealType(data.meal_type || 'custom');
      setEditableItems(data.items ?? []);
      setScanResult({
        meal_summary: 'Voice-Parsed Meal',
        confidence: 'medium',
        estimated_calorie_range: data.estimated_calorie_range,
        portion_assumptions: ['Quantities parsed from spoken description using standard Indian/global portions.'],
        uncertain_ingredients: [],
        items: data.items ?? [],
        disclaimer: data.disclaimer,
      });
      toast.success('Parsed spoken meal! Review items below before saving.');
    } catch {
      toast.error('Network error parsing voice log.');
    } finally {
      setAnalyzing(false);
    }
  };

  const lookupBarcode = async () => {
    if (!barcodeInput.trim()) return;
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/nutrition/barcode?code=${encodeURIComponent(barcodeInput.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Product not found.');
        return;
      }
      const p = data.product;
      const item: DetectedMealItem = {
        id: `barcode-${Date.now()}`,
        name: p.name,
        ingredients: [p.brand_or_region || 'Packaged item'],
        estimatedPortionLabel: p.serving_label || '100g',
        grams: Number(p.serving_size_g || 100),
        servings: 1,
        cookingMethod: 'Packaged / Ready-to-eat',
        oilOrSauceEstimate: 'Per label',
        calories: Number(p.calories || 0),
        protein_g: Number(p.protein_g || 0),
        carbs_g: Number(p.carbs_g || 0),
        fat_g: Number(p.fat_g || 0),
        fibre_g: Number(p.fibre_g || 0),
        confidence: 'high',
        uncertainIngredients: [],
      };
      setEditableItems([item]);
      setScanResult({
        meal_summary: `${p.name} (Verified Barcode)`,
        confidence: 'high',
        estimated_calorie_range: { min: item.calories, max: item.calories },
        portion_assumptions: [`Matched via ${data.source}`],
        uncertain_ingredients: [],
        items: [item],
        disclaimer: 'Label data retrieved per 100g/serving. Adjust grams to match what you consumed.',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const searchExternalDbs = async () => {
    if (extQuery.trim().length < 2) return;
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/nutrition/external-search?q=${encodeURIComponent(extQuery.trim())}`);
      const data = await res.json();
      if (res.ok) setExtResults(data.results ?? []);
    } finally {
      setAnalyzing(false);
    }
  };

  const updateItem = (id: string, patch: Partial<DetectedMealItem>) => {
    setEditableItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addBlankIngredient = () => {
    setEditableItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        name: 'Added Ingredient (e.g. Ghee / Curd)',
        ingredients: [],
        estimatedPortionLabel: '1 serving',
        grams: 50,
        servings: 1,
        cookingMethod: 'Manual entry',
        oilOrSauceEstimate: 'None',
        calories: 80,
        protein_g: 2,
        carbs_g: 5,
        fat_g: 5,
        fibre_g: 0,
        confidence: 'medium',
        uncertainIngredients: [],
      },
    ]);
  };

  const confirmAndSave = async () => {
    if (editableItems.length === 0) {
      toast.error('Add at least one food item before saving.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/ai/scan-meal/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scan_id: scanResult?.scan_id,
          meal_date: mealDate,
          meal_type: mealType,
          scan_mode: tab === 'barcode' ? 'barcode' : tab === 'voice' ? 'voice' : scanMode,
          items: editableItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not save meal entries.');
        return;
      }
      toast.success('Confirmed meal saved to your daily nutrition log!');
      setScanResult(null);
      setEditableItems([]);
      setPreviewUrl(null);
      setImageFile(null);
      setTranscript('');
    } catch {
      toast.error('Network error saving confirmed meal.');
    } finally {
      setSaving(false);
    }
  };

  const totalEdited = editableItems.reduce(
    (acc, i) => ({
      calories: acc.calories + Number(i.calories || 0),
      protein: acc.protein + Number(i.protein_g || 0),
      carbs: acc.carbs + Number(i.carbs_g || 0),
      fat: acc.fat + Number(i.fat_g || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-[var(--ai-violet)]" />
            AI Meal Scanner, Voice &amp; Barcode
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Snap a meal photo, speak in English/Hindi, scan a barcode, and confirm every portion before saving.
          </p>
        </div>
        <Link href="/nutrition">
          <Button size="sm" variant="secondary">
            View Daily Food Log
          </Button>
        </Link>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'camera', label: 'AI Camera & Label', icon: Camera },
          { id: 'voice', label: 'Voice Logging (EN/HI)', icon: Mic },
          { id: 'barcode', label: 'Barcode & USDA / OFF', icon: Barcode },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ScannerTab)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer transition-colors',
                tab === item.id
                  ? 'bg-[var(--ai-violet-soft)] border-[var(--ai-violet)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: AI Camera & Label OCR */}
      {tab === 'camera' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Photo &amp; Nutrition Label Analysis</CardTitle>
                <CardDescription>
                  Supports Indian plates (2 rotis + dal + paneer sabzi), packaged labels, or gallery images.
                </CardDescription>
              </div>
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] p-1 bg-[var(--bg-elevated)]">
                <button
                  type="button"
                  onClick={() => setScanMode('camera')}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs cursor-pointer',
                    scanMode === 'camera'
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  )}
                >
                  Meal Photo
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode('label')}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs cursor-pointer',
                    scanMode === 'label'
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  )}
                >
                  Nutrition Label
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileSelect(e.dataTransfer.files?.[0] ?? null);
              }}
              className="rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 text-center space-y-4"
            >
              {cameraOpen ? (
                <div className="space-y-3">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full max-h-80 rounded-xl mx-auto bg-black object-cover"
                  />
                  <div className="flex justify-center gap-2">
                    <Button type="button" onClick={captureFromCamera}>
                      <Camera className="h-4 w-4" /> Capture Photo
                    </Button>
                    <Button type="button" variant="ghost" onClick={stopCamera}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : previewUrl ? (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Selected meal preview"
                    className="max-h-72 mx-auto rounded-xl object-contain border border-[var(--border-subtle)]"
                  />
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setPreviewUrl(null);
                        setImageFile(null);
                      }}
                    >
                      <RefreshCw className="h-4 w-4" /> Retake / Clear
                    </Button>
                    <Button type="button" onClick={analyzeImage} disabled={analyzing}>
                      <Sparkles className="h-4 w-4" />
                      {analyzing ? 'Analyzing with AI Vision...' : 'Analyze Meal'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <Upload className="h-8 w-8 mx-auto text-[var(--text-muted)]" />
                  <p className="text-sm font-medium">
                    Drag &amp; drop a food photo here, use your camera, or choose from device
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <Button type="button" variant="secondary" onClick={openLiveCamera}>
                      <Camera className="h-4 w-4" /> Open Live Camera
                    </Button>
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] text-sm font-semibold cursor-pointer hover:bg-[var(--accent-hover)]">
                      <Upload className="h-4 w-4" />
                      Upload / Capture File
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Voice Food Logging */}
      {tab === 'voice' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Natural Voice Food Logging (English &amp; Hindi)</CardTitle>
            <CardDescription>
              Example: &ldquo;I ate two eggs, two slices of bread and one banana&rdquo; or &ldquo;दो रोटी और एक कटोरी दाल&rdquo;.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value as 'en' | 'hi')}
                className="w-40"
              >
                <option value="en">English (en-IN)</option>
                <option value="hi">Hindi (hi-IN)</option>
              </Select>
              <Button
                type="button"
                variant={listening ? 'destructive' : 'secondary'}
                onClick={startVoiceCapture}
                disabled={listening}
              >
                {listening ? (
                  <>
                    <MicOff className="h-4 w-4" /> Listening...
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" /> Speak Meal
                  </>
                )}
              </Button>
            </div>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm"
              placeholder="Your spoken meal transcript appears here — or type naturally..."
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
            <Button type="button" onClick={parseVoiceTranscript} disabled={analyzing}>
              <Sparkles className="h-4 w-4" />
              {analyzing ? 'Parsing Meal...' : 'Parse Spoken Meal'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Barcode & USDA / Open Food Facts */}
      {tab === 'barcode' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Packaged Barcode &amp; Verified Food Database Search</CardTitle>
            <CardDescription>
              Queries Open Food Facts and USDA FoodData Central live—never inventing nutrition values.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="Enter barcode digits (e.g. 8901430000125)..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
              />
              <Button type="button" onClick={lookupBarcode} disabled={analyzing}>
                <Barcode className="h-4 w-4" /> Lookup Barcode
              </Button>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Search USDA & Open Food Facts (e.g. Greek Yogurt, Oats, Paneer)..."
                  value={extQuery}
                  onChange={(e) => setExtQuery(e.target.value)}
                />
                <Button type="button" variant="secondary" onClick={searchExternalDbs} disabled={analyzing}>
                  <Search className="h-4 w-4" /> Search Verified DBs
                </Button>
              </div>
              {extResults.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {extResults.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs border border-[var(--border-subtle)]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{String(item.name)}</p>
                        <p className="text-[var(--text-muted)]">
                          {String(item.brand_or_region)} • {String(item.calories)} kcal • P:{String(item.protein_g)}g
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          const det: DetectedMealItem = {
                            id: `ext-${Date.now()}-${idx}`,
                            name: String(item.name),
                            ingredients: [String(item.brand_or_region)],
                            estimatedPortionLabel: String(item.serving_label || '100g'),
                            grams: 100,
                            servings: 1,
                            cookingMethod: 'Packaged / Reference DB',
                            oilOrSauceEstimate: 'Per database record',
                            calories: Number(item.calories || 0),
                            protein_g: Number(item.protein_g || 0),
                            carbs_g: Number(item.carbs_g || 0),
                            fat_g: Number(item.fat_g || 0),
                            fibre_g: Number(item.fibre_g || 0),
                            confidence: 'high',
                            uncertainIngredients: [],
                          };
                          setEditableItems([det]);
                          setScanResult({
                            meal_summary: det.name,
                            confidence: 'high',
                            estimated_calorie_range: { min: det.calories, max: det.calories },
                            portion_assumptions: [`Source: ${String(item.external_source)}`],
                            uncertain_ingredients: [],
                            items: [det],
                            disclaimer: 'Adjust grams below to match your actual serving before saving.',
                          });
                        }}
                      >
                        Select
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mandatory Confirmation & Manual Correction Workbench */}
      {scanResult && (
        <Card className="border-[var(--accent)]/40">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">{scanResult.meal_summary}</CardTitle>
                <CardDescription>
                  Estimated Range:{' '}
                  <strong className="text-[var(--text-primary)] tabular-nums">
                    {scanResult.estimated_calorie_range.min} – {scanResult.estimated_calorie_range.max} kcal
                  </strong>
                </CardDescription>
              </div>
              <Badge
                variant={
                  scanResult.confidence === 'high'
                    ? 'success'
                    : scanResult.confidence === 'medium'
                    ? 'warning'
                    : 'danger'
                }
              >
                {scanResult.confidence.toUpperCase()} CONFIDENCE
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" /> Review &amp; Confirm Assumptions
              </p>
              <p>{scanResult.disclaimer}</p>
              {scanResult.portion_assumptions.length > 0 && (
                <p>Assumptions: {scanResult.portion_assumptions.join(' • ')}</p>
              )}
              {scanResult.uncertain_ingredients.length > 0 && (
                <p>Uncertain items: {scanResult.uncertain_ingredients.join(', ')}</p>
              )}
            </div>

            <div className="space-y-3">
              {editableItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      value={item.name}
                      onChange={(e) => updateItem(item.id, { name: e.target.value })}
                      className="font-semibold"
                    />
                    <button
                      type="button"
                      aria-label="Remove detected item"
                      onClick={() =>
                        setEditableItems((prev) => prev.filter((x) => x.id !== item.id))
                      }
                      className="p-2 text-red-400 hover:bg-red-500/15 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--text-muted)]">Grams</label>
                      <Input
                        type="number"
                        value={item.grams}
                        onChange={(e) => updateItem(item.id, { grams: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-muted)]">Servings</label>
                      <Input
                        type="number"
                        step="0.25"
                        value={item.servings}
                        onChange={(e) => updateItem(item.id, { servings: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-muted)]">Calories</label>
                      <Input
                        type="number"
                        value={item.calories}
                        onChange={(e) => updateItem(item.id, { calories: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-muted)]">Protein (g)</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={item.protein_g}
                        onChange={(e) => updateItem(item.id, { protein_g: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-muted)]">Carbs (g)</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={item.carbs_g}
                        onChange={(e) => updateItem(item.id, { carbs_g: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-muted)]">Fat (g)</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={item.fat_g}
                        onChange={(e) => updateItem(item.id, { fat_g: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input
                      placeholder="Cooking method (e.g. Tawa, Tadka, Steamed)"
                      value={item.cookingMethod}
                      onChange={(e) => updateItem(item.id, { cookingMethod: e.target.value })}
                      className="text-xs"
                    />
                    <Input
                      placeholder="Oil / Ghee / Sauce quantity"
                      value={item.oilOrSauceEstimate}
                      onChange={(e) => updateItem(item.id, { oilOrSauceEstimate: e.target.value })}
                      className="text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <Button type="button" size="sm" variant="secondary" onClick={addBlankIngredient}>
                <Plus className="h-3.5 w-3.5" /> Add Missing Ingredient
              </Button>
              <div className="text-xs tabular-nums text-[var(--text-secondary)]">
                Edited Total: <strong>{Math.round(totalEdited.calories)} kcal</strong> • P:{' '}
                {totalEdited.protein.toFixed(1)}g • C: {totalEdited.carbs.toFixed(1)}g • F:{' '}
                {totalEdited.fat.toFixed(1)}g
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2">
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Date</label>
                <Input type="date" value={mealDate} onChange={(e) => setMealDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Meal Slot</label>
                <Select value={mealType} onChange={(e) => setMealType(e.target.value as MealType)}>
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="evening_snacks">Evening Snacks</option>
                  <option value="dinner">Dinner</option>
                  <option value="custom">Custom Meal</option>
                </Select>
              </div>
              <Button type="button" onClick={confirmAndSave} disabled={saving}>
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Saving...' : 'Confirm & Save to Daily Log'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
