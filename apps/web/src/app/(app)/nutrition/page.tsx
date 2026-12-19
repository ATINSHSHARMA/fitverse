'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChefHat,
  Heart,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Edit3,
} from 'lucide-react';
import { toast } from 'sonner';
import type { FoodItem, FoodSourceType, Meal, MealEntry, MealType } from '@/types/database';
import { scaleNutrition } from '@/lib/fitness-math';
import { formatLocalDate, cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/controls';
import { Progress, Skeleton } from '@/components/ui/progress';
import { Modal } from '@/components/ui/modal';

const MEAL_SLOTS: Array<{ type: MealType; label: string }> = [
  { type: 'breakfast', label: 'Breakfast' },
  { type: 'lunch', label: 'Lunch' },
  { type: 'evening_snacks', label: 'Evening Snacks' },
  { type: 'dinner', label: 'Dinner' },
  { type: 'custom', label: 'Custom Meals' },
];

type FoodWithFav = FoodItem & { is_favorite?: boolean };

export default function NutritionPage() {
  const [selectedDate, setSelectedDate] = useState(formatLocalDate());
  const [mode, setMode] = useState<'logged' | 'planner'>('logged');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [foods, setFoods] = useState<FoodWithFav[]>([]);
  const [targets, setTargets] = useState({
    calorie_goal: 2200,
    protein_goal_g: 140,
    carbs_goal_g: 240,
    fat_goal_g: 65,
    fibre_goal_g: 30,
  });
  const [loading, setLoading] = useState(true);

  // Add food modal state
  const [addModalSlot, setAddModalSlot] = useState<MealType | null>(null);
  const [foodQuery, setFoodQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'indian' | 'favorites' | 'recipes'>('all');
  const [chosenFood, setChosenFood] = useState<FoodWithFav | null>(null);
  const [gramsInput, setGramsInput] = useState('100');
  const [qtyInput, setQtyInput] = useState('1');

  // Create custom food / recipe modal
  const [customFoodOpen, setCustomFoodOpen] = useState(false);
  const [customFood, setCustomFood] = useState({
    name: '',
    brand_or_region: 'Home Kitchen',
    serving_size_g: '100',
    serving_label: '100g bowl',
    calories: '',
    protein_g: '',
    carbs_g: '',
    fat_g: '',
    fibre_g: '0',
    source_type: 'estimated_standard' as FoodSourceType,
    is_indian_food: true,
    is_recipe: false,
    recipe_ingredients_text: '',
  });

  // Edit entry modal
  const [editEntry, setEditEntry] = useState<MealEntry | null>(null);
  const [editGrams, setEditGrams] = useState('100');

  const fetchData = async (dateStr: string) => {
    setLoading(true);
    try {
      const [mealsRes, foodsRes] = await Promise.all([
        fetch(`/api/nutrition/meals?date=${dateStr}`),
        fetch('/api/nutrition/foods'),
      ]);
      const [mealsData, foodsData] = await Promise.all([mealsRes.json(), foodsRes.json()]);
      if (mealsRes.ok) {
        setMeals(mealsData.meals ?? []);
        if (mealsData.targets) setTargets(mealsData.targets);
      }
      if (foodsRes.ok) {
        setFoods(foodsData.foods ?? []);
      }
    } catch {
      toast.error('Failed to load nutrition data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(selectedDate);
  }, [selectedDate]);

  const activeMeals = useMemo(
    () => meals.filter((m) => m.is_planned === (mode === 'planner')),
    [meals, mode]
  );

  const totals = useMemo(() => {
    const entries = activeMeals.flatMap((m) => m.meal_entries ?? []);
    return entries.reduce(
      (acc, e) => ({
        calories: acc.calories + Number(e.calories),
        protein: acc.protein + Number(e.protein_g),
        carbs: acc.carbs + Number(e.carbs_g),
        fat: acc.fat + Number(e.fat_g),
        fibre: acc.fibre + Number(e.fibre_g),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }
    );
  }, [activeMeals]);

  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      if (filterTab === 'indian' && !f.is_indian_food) return false;
      if (filterTab === 'favorites' && !f.is_favorite) return false;
      if (filterTab === 'recipes' && !f.is_recipe) return false;
      if (foodQuery.trim()) {
        const q = foodQuery.toLowerCase();
        return (
          f.name.toLowerCase().includes(q) || f.brand_or_region.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [foods, filterTab, foodQuery]);

  const scaledPreview = useMemo(() => {
    if (!chosenFood) return null;
    const totalGrams = Math.max(1, Number(gramsInput) || chosenFood.serving_size_g);
    return scaleNutrition(chosenFood, totalGrams);
  }, [chosenFood, gramsInput]);

  const handleSelectFood = (food: FoodWithFav) => {
    setChosenFood(food);
    setQtyInput('1');
    setGramsInput(String(food.serving_size_g));
  };

  const handleQtyChange = (val: string) => {
    setQtyInput(val);
    if (chosenFood) {
      const q = Number(val);
      if (q > 0) setGramsInput(String(Math.round(chosenFood.serving_size_g * q)));
    }
  };

  const handleLogFood = async () => {
    if (!chosenFood || !addModalSlot || !scaledPreview) return;
    const grams = Math.max(1, Number(gramsInput));
    const quantity = Math.max(0.1, Number(qtyInput) || 1);

    const res = await fetch('/api/nutrition/meals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'log_entry',
        meal_date: selectedDate,
        meal_type: addModalSlot,
        is_planned: mode === 'planner',
        food_item_id: chosenFood.id,
        food_name: chosenFood.name,
        quantity,
        grams,
        calories: scaledPreview.calories,
        protein_g: scaledPreview.protein_g,
        carbs_g: scaledPreview.carbs_g,
        fat_g: scaledPreview.fat_g,
        fibre_g: scaledPreview.fibre_g,
        source_type: chosenFood.source_type,
      }),
    });
    if (res.ok) {
      toast.success(`Added ${chosenFood.name} to ${addModalSlot.replace('_', ' ')}`);
      setChosenFood(null);
      setAddModalSlot(null);
      fetchData(selectedDate);
    } else {
      toast.error('Failed to log food entry.');
    }
  };

  const handleToggleFavFood = async (foodId: string) => {
    const res = await fetch('/api/nutrition/foods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_favorite', food_item_id: foodId }),
    });
    const data = await res.json();
    if (res.ok) {
      setFoods((prev) =>
        prev.map((f) => (f.id === foodId ? { ...f, is_favorite: data.is_favorite } : f))
      );
    }
  };

  const handleCreateCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const ingredients = customFood.is_recipe
      ? customFood.recipe_ingredients_text
          .split('\n')
          .map((line) => {
            const [name, g] = line.split(':');
            return { name: (name ?? '').trim(), grams: Number(g) || 100 };
          })
          .filter((item) => item.name)
      : undefined;

    const res = await fetch('/api/nutrition/foods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: customFood.name,
        brand_or_region: customFood.brand_or_region,
        serving_size_g: Number(customFood.serving_size_g),
        serving_label: customFood.serving_label,
        calories: Number(customFood.calories),
        protein_g: Number(customFood.protein_g),
        carbs_g: Number(customFood.carbs_g),
        fat_g: Number(customFood.fat_g),
        fibre_g: Number(customFood.fibre_g || 0),
        source_type: customFood.source_type,
        is_indian_food: customFood.is_indian_food,
        is_recipe: customFood.is_recipe,
        recipe_ingredients: ingredients,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success(`Saved "${data.food.name}"`);
      setFoods((prev) => [data.food, ...prev]);
      setCustomFoodOpen(false);
    } else {
      toast.error(data.error || 'Could not create custom food.');
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    const res = await fetch('/api/nutrition/meals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_entry', entry_id: entryId }),
    });
    if (res.ok) {
      toast.success('Meal entry deleted.');
      fetchData(selectedDate);
    }
  };

  const handleSaveEditEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEntry) return;
    const newGrams = Math.max(1, Number(editGrams));
    const factor = newGrams / Math.max(1, editEntry.grams);
    const res = await fetch('/api/nutrition/meals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_entry',
        entry_id: editEntry.id,
        quantity: Number((editEntry.quantity * factor).toFixed(2)),
        grams: newGrams,
        calories: Math.round(editEntry.calories * factor),
        protein_g: Number((editEntry.protein_g * factor).toFixed(1)),
        carbs_g: Number((editEntry.carbs_g * factor).toFixed(1)),
        fat_g: Number((editEntry.fat_g * factor).toFixed(1)),
        fibre_g: Number((editEntry.fibre_g * factor).toFixed(1)),
      }),
    });
    if (res.ok) {
      toast.success('Updated serving size.');
      setEditEntry(null);
      fetchData(selectedDate);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Nutrition &amp; Diet Tracker</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track Indian staples, packaged labels, custom recipes, and daily meal plans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Calendar className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-3" />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-9 w-40"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={() => setCustomFoodOpen(true)}>
            <ChefHat className="h-4 w-4" />
            Custom Food / Recipe
          </Button>
        </div>
      </div>

      {/* Mode Switch: Daily Log vs Daily Meal Planner */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setMode('logged')}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors',
              mode === 'logged'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            Daily Food Log
          </button>
          <button
            type="button"
            onClick={() => setMode('planner')}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors',
              mode === 'planner'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            Daily Meal Planner
          </button>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Verified Label
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Estimated Standard
          </span>
        </div>
      </div>

      {/* Macro Summary */}
      <Card>
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--text-muted)]">Calories</p>
            <p className="text-xl font-bold tabular-nums">
              {Math.round(totals.calories)}{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                / {targets.calorie_goal} kcal
              </span>
            </p>
            <Progress value={totals.calories} max={targets.calorie_goal} />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--text-muted)]">Protein</p>
            <p className="text-xl font-bold tabular-nums">
              {totals.protein.toFixed(1)}g{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                / {targets.protein_goal_g}g
              </span>
            </p>
            <Progress value={totals.protein} max={targets.protein_goal_g} barClassName="bg-sky-400" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--text-muted)]">Carbs</p>
            <p className="text-xl font-bold tabular-nums">
              {totals.carbs.toFixed(1)}g{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                / {targets.carbs_goal_g}g
              </span>
            </p>
            <Progress value={totals.carbs} max={targets.carbs_goal_g} barClassName="bg-amber-400" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--text-muted)]">Fats</p>
            <p className="text-xl font-bold tabular-nums">
              {totals.fat.toFixed(1)}g{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                / {targets.fat_goal_g}g
              </span>
            </p>
            <Progress value={totals.fat} max={targets.fat_goal_g} barClassName="bg-purple-400" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--text-muted)]">Fibre</p>
            <p className="text-xl font-bold tabular-nums">
              {totals.fibre.toFixed(1)}g{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                / {targets.fibre_goal_g}g
              </span>
            </p>
            <Progress value={totals.fibre} max={targets.fibre_goal_g} barClassName="bg-emerald-400" />
          </div>
        </CardContent>
      </Card>

      {/* Meal Slots */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : (
        <div className="space-y-4">
          {MEAL_SLOTS.map((slot) => {
            const slotMeals = activeMeals.filter((m) => m.meal_type === slot.type);
            const entries = slotMeals.flatMap((m) => m.meal_entries ?? []);
            const slotCals = Math.round(entries.reduce((a, e) => a + Number(e.calories), 0));
            const slotProt = entries.reduce((a, e) => a + Number(e.protein_g), 0).toFixed(1);

            return (
              <Card key={slot.type}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{slot.label}</CardTitle>
                      <CardDescription className="tabular-nums">
                        {slotCals} kcal • {slotProt}g protein
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {mode === 'planner' && slotMeals.length > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await Promise.all(
                              slotMeals.map((m) =>
                                fetch('/api/nutrition/meals', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'convert_planned_to_logged',
                                    meal_id: m.id,
                                  }),
                                })
                              )
                            );
                            toast.success(`Moved planned ${slot.label} into today's food log!`);
                            fetchData(selectedDate);
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Log Planned
                        </Button>
                      )}
                      <Button
                        size="sm"
                        onClick={() => {
                          setAddModalSlot(slot.type);
                          setChosenFood(null);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Food
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {entries.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-2">
                      No items in {slot.label.toLowerCase()} yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {entries.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 border border-[var(--border-subtle)]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium truncate">{entry.food_name}</span>
                              <Badge
                                variant={entry.source_type === 'verified_label' ? 'success' : 'warning'}
                              >
                                {entry.source_type === 'verified_label'
                                  ? 'Verified Label'
                                  : 'Estimated'}
                              </Badge>
                            </div>
                            <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                              {entry.grams}g ({entry.quantity}×) • {Math.round(entry.calories)} kcal • P:{' '}
                              {entry.protein_g}g • C: {entry.carbs_g}g • F: {entry.fat_g}g
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label="Edit entry"
                              onClick={() => {
                                setEditEntry(entry);
                                setEditGrams(String(entry.grams));
                              }}
                              className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete entry"
                              onClick={() => handleDeleteEntry(entry.id)}
                              className="p-1.5 rounded-lg hover:bg-red-500/15 text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Food Search Modal */}
      <Modal
        open={Boolean(addModalSlot)}
        onClose={() => setAddModalSlot(null)}
        title={`Add Food to ${addModalSlot?.replace('_', ' ') ?? ''}`}
        description="Search Indian & global foods. Toggle serving grams or quantities."
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
            <Input
              placeholder="Search Roti, Dal, Paneer, Oats, Chicken..."
              value={foodQuery}
              onChange={(e) => setFoodQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto">
            {[
              { id: 'all', label: 'All Foods' },
              { id: 'indian', label: 'Indian Staples' },
              { id: 'favorites', label: 'Favourites' },
              { id: 'recipes', label: 'My Recipes' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterTab(t.id as typeof filterTab)}
                className={cn(
                  'px-3 py-1 rounded-xl text-xs font-medium border cursor-pointer',
                  filterTab === t.id
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!chosenFood ? (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {filteredFoods.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 border border-[var(--border-subtle)] hover:border-[var(--accent)]/40"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectFood(f)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{f.name}</span>
                      <Badge variant={f.source_type === 'verified_label' ? 'success' : 'warning'}>
                        {f.source_type === 'verified_label' ? 'Verified Label' : 'Estimated'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {f.serving_label} • {f.calories} kcal • P:{f.protein_g}g C:{f.carbs_g}g F:{f.fat_g}g
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFavFood(f.id)}
                    aria-label="Toggle favorite food"
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <Heart
                      className={cn(
                        'h-4 w-4',
                        f.is_favorite ? 'fill-red-500 text-red-500' : 'text-[var(--text-muted)]'
                      )}
                    />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-[var(--accent)]/30 bg-[var(--bg-elevated)] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold">{chosenFood.name}</h4>
                  <p className="text-xs text-[var(--text-muted)]">
                    Base serving: {chosenFood.serving_label} ({chosenFood.serving_size_g}g)
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setChosenFood(null)}>
                  Change
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Quantity (servings)</label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0.25"
                    value={qtyInput}
                    onChange={(e) => handleQtyChange(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Weight (grams)</label>
                  <Input
                    type="number"
                    min="1"
                    value={gramsInput}
                    onChange={(e) => setGramsInput(e.target.value)}
                  />
                </div>
              </div>

              {scaledPreview && (
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)] block">Calories</span>
                    <strong className="tabular-nums">{scaledPreview.calories}</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)] block">Protein</span>
                    <strong className="tabular-nums">{scaledPreview.protein_g}g</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)] block">Carbs</span>
                    <strong className="tabular-nums">{scaledPreview.carbs_g}g</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                    <span className="text-[var(--text-muted)] block">Fat</span>
                    <strong className="tabular-nums">{scaledPreview.fat_g}g</strong>
                  </div>
                </div>
              )}

              <Button className="w-full" onClick={handleLogFood}>
                {mode === 'planner' ? 'Add to Meal Plan' : 'Log Food Entry'}
              </Button>
            </div>
          )}
        </div>
      </Modal>

      {/* Custom Food / Recipe Modal */}
      <Modal
        open={customFoodOpen}
        onClose={() => setCustomFoodOpen(false)}
        title="Add Custom Food or Recipe"
        description="Specify verified nutrition label data or home-cooked estimates."
      >
        <form onSubmit={handleCreateCustomFood} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Food / Recipe Name</label>
            <Input
              required
              placeholder="e.g. Homemade Paneer Bhurji"
              value={customFood.name}
              onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Serving Size (g)</label>
              <Input
                type="number"
                required
                min={1}
                value={customFood.serving_size_g}
                onChange={(e) => setCustomFood({ ...customFood, serving_size_g: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Serving Label</label>
              <Input
                required
                value={customFood.serving_label}
                onChange={(e) => setCustomFood({ ...customFood, serving_label: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Calories</label>
              <Input
                type="number"
                required
                min={0}
                value={customFood.calories}
                onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Protein (g)</label>
              <Input
                type="number"
                step="0.1"
                required
                min={0}
                value={customFood.protein_g}
                onChange={(e) => setCustomFood({ ...customFood, protein_g: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Carbs (g)</label>
              <Input
                type="number"
                step="0.1"
                required
                min={0}
                value={customFood.carbs_g}
                onChange={(e) => setCustomFood({ ...customFood, carbs_g: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Fat (g)</label>
              <Input
                type="number"
                step="0.1"
                required
                min={0}
                value={customFood.fat_g}
                onChange={(e) => setCustomFood({ ...customFood, fat_g: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Data Source Type</label>
              <Select
                value={customFood.source_type}
                onChange={(e) =>
                  setCustomFood({ ...customFood, source_type: e.target.value as FoodSourceType })
                }
              >
                <option value="estimated_standard">Estimated Standard / Home-Cooked</option>
                <option value="verified_label">Verified Nutrition Label</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Type</label>
              <Select
                value={customFood.is_recipe ? 'recipe' : 'food'}
                onChange={(e) =>
                  setCustomFood({ ...customFood, is_recipe: e.target.value === 'recipe' })
                }
              >
                <option value="food">Single Food Item</option>
                <option value="recipe">Custom Recipe</option>
              </Select>
            </div>
          </div>
          {customFood.is_recipe && (
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">
                Recipe Ingredients (format: Name:grams per line)
              </label>
              <textarea
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                rows={3}
                placeholder="Paneer:150&#10;Onion & Tomato:80&#10;Ghee:10"
                value={customFood.recipe_ingredients_text}
                onChange={(e) =>
                  setCustomFood({ ...customFood, recipe_ingredients_text: e.target.value })
                }
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCustomFoodOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Food</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Meal Entry Grams Modal */}
      <Modal
        open={Boolean(editEntry)}
        onClose={() => setEditEntry(null)}
        title={`Edit ${editEntry?.food_name ?? ''}`}
      >
        <form onSubmit={handleSaveEditEntry} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Updated Weight (grams)</label>
            <Input
              type="number"
              min={1}
              required
              value={editGrams}
              onChange={(e) => setEditGrams(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setEditEntry(null)}>
              Cancel
            </Button>
            <Button type="submit">Update Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
