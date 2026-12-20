import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Edit3, Plus, Trash2, X } from 'lucide-react';
import type { FoodItem, MealCategory, MealRecord } from '../types/smartMeal';
import { AnimatedCounter } from '../components/AnimatedCounter';
import {
  FloatingApple,
  FloatingAvocado,
  FloatingCarrot,
  FloatingProduceBackdrop,
} from '../components/FloatingProduce';
import { TiltCard } from '../components/TiltCard';
import ScrollFloat from '../components/ScrollFloat';
import { apiFetch } from '../auth/apiClient';

const MEAL_CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

export const DietTrackerPage: React.FC = () => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [viewMode, setViewMode] = useState<'date' | 'all'>('date');
  const [categoryFilter, setCategoryFilter] = useState<MealCategory | 'All'>('All');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isCustomFood, setIsCustomFood] = useState<boolean>(false);
  const [foodName, setFoodName] = useState<string>('Idli');
  const [customFoodName, setCustomFoodName] = useState<string>('');
  const [mealCategory, setMealCategory] = useState<MealCategory>('Breakfast');
  const [quantity, setQuantity] = useState<string>('2');
  const [unit, setUnit] = useState<'grams' | 'pieces' | 'ml'>('pieces');
  const [entryDate, setEntryDate] = useState<string>(todayStr);
  const [entryTime, setEntryTime] = useState<string>(new Date().toTimeString().slice(0, 5));

  // Custom nutrition fields
  const [customCalories, setCustomCalories] = useState<string>('150');
  const [customProtein, setCustomProtein] = useState<string>('5');
  const [customCarbs, setCustomCarbs] = useState<string>('22');
  const [customFat, setCustomFat] = useState<string>('4');

  const fetchMeals = useCallback(async () => {
    setLoading(true);
    try {
      const url = viewMode === 'date' ? `/api/meals?date=${selectedDate}` : '/api/meals';
      const res = await apiFetch(url);
      const data = await res.json();
      if (Array.isArray(data.meals)) {
        setMeals(data.meals);
      }
    } catch {
      setError('Unable to load saved meal records.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, viewMode]);

  useEffect(() => {
    fetch('/api/foods')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.foods) && data.foods.length > 0) {
          setFoods(data.foods);
        }
      })
      .catch(() => setError('Unable to load reference food list.'));
  }, []);

  useEffect(() => {
    void fetchMeals();
  }, [fetchMeals]);

  const activeRefFood = useMemo(
    () => foods.find((f) => f.food_name === foodName) || null,
    [foods, foodName]
  );

  const previewMacros = useMemo(() => {
    const qty = Number(quantity);
    if (isCustomFood) {
      return {
        calories: Number(customCalories) || 0,
        protein: Number(customProtein) || 0,
        carbohydrates: Number(customCarbs) || 0,
        fat: Number(customFat) || 0,
      };
    }
    if (!activeRefFood || !Number.isFinite(qty) || qty <= 0) {
      return { calories: 0, protein: 0, carbohydrates: 0, fat: 0 };
    }
    let ratio = qty / activeRefFood.serving_size;
    if (activeRefFood.serving_unit === 'pieces' && unit === 'grams') {
      ratio = qty / (activeRefFood.serving_size * activeRefFood.grams_per_unit);
    } else if (activeRefFood.serving_unit === 'grams' && unit === 'pieces') {
      ratio = (qty * activeRefFood.grams_per_unit) / activeRefFood.serving_size;
    }
    const r1 = (n: number) => Math.round(n * 10) / 10;
    return {
      calories: r1(activeRefFood.calories * ratio),
      protein: r1(activeRefFood.protein * ratio),
      carbohydrates: r1(activeRefFood.carbohydrates * ratio),
      fat: r1(activeRefFood.fat * ratio),
    };
  }, [isCustomFood, activeRefFood, quantity, unit, customCalories, customProtein, customCarbs, customFat]);

  const handleSelectRefFood = (name: string) => {
    setFoodName(name);
    const found = foods.find((f) => f.food_name === name);
    if (found) {
      setUnit(found.serving_unit);
      setQuantity(String(found.serving_size));
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setIsCustomFood(false);
    setFoodName('Idli');
    setCustomFoodName('');
    setMealCategory('Breakfast');
    setQuantity('2');
    setUnit('pieces');
    setEntryDate(selectedDate);
    setEntryTime(new Date().toTimeString().slice(0, 5));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const chosenName = isCustomFood ? customFoodName.trim() : foodName;
    if (!chosenName) {
      setError('Please provide a food name.');
      return;
    }
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Please enter a valid positive serving quantity.');
      return;
    }

    const payload = {
      foodName: chosenName,
      mealCategory,
      quantity: qtyNum,
      unit,
      date: entryDate,
      time: entryTime,
      ...(isCustomFood
        ? {
            calories: Number(customCalories),
            protein: Number(customProtein),
            carbohydrates: Number(customCarbs),
            fat: Number(customFat),
          }
        : {}),
    };

    try {
      const endpoint = editingId ? `/api/meals/${editingId}` : '/api/meals';
      const method = editingId ? 'PUT' : 'POST';
      const res = await apiFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save meal entry.');
      }

      setNotice(
        editingId
          ? `Updated meal entry for ${data.meal.food_name}.`
          : `Logged ${data.meal.food_name} (${data.meal.calories} kcal) to ${data.meal.meal_category}.`
      );
      if (entryDate !== selectedDate && viewMode === 'date') {
        setSelectedDate(entryDate);
      }
      resetForm();
      await fetchMeals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save meal.');
    }
  };

  const handleStartEdit = (meal: MealRecord) => {
    setError('');
    setNotice('');
    setEditingId(meal.meal_id);

    const matchesRef = foods.some(
      (f) => f.food_name.toLowerCase() === meal.food_name.toLowerCase()
    );
    if (matchesRef) {
      setIsCustomFood(false);
      setFoodName(meal.food_name);
    } else {
      setIsCustomFood(true);
      setCustomFoodName(meal.food_name);
      setCustomCalories(String(meal.calories));
      setCustomProtein(String(meal.protein));
      setCustomCarbs(String(meal.carbohydrates));
      setCustomFat(String(meal.fat));
    }

    setMealCategory(meal.meal_category);
    setQuantity(String(meal.quantity));
    setUnit((meal.unit as 'grams' | 'pieces' | 'ml') || 'grams');
    setEntryDate(meal.date);
    setEntryTime(meal.time);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (mealId: number) => {
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/api/meals/${mealId}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error('Could not delete meal entry.');
      }
      if (editingId === mealId) resetForm();
      setNotice('Meal entry deleted and daily totals recalculated.');
      await fetchMeals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  const filteredMeals = useMemo(() => {
    if (categoryFilter === 'All') return meals;
    return meals.filter((m) => m.meal_category === categoryFilter);
  }, [meals, categoryFilter]);

  const totals = useMemo(() => {
    const round1 = (n: number) => Math.round(n * 10) / 10;
    const cal = meals.reduce((sum, m) => sum + m.calories, 0);
    const pro = meals.reduce((sum, m) => sum + m.protein, 0);
    const carb = meals.reduce((sum, m) => sum + m.carbohydrates, 0);
    const fat = meals.reduce((sum, m) => sum + m.fat, 0);
    return {
      calories: round1(cal),
      protein: round1(pro),
      carbohydrates: round1(carb),
      fat: round1(fat),
    };
  }, [meals]);

  const inputClass =
    'w-full rounded-xl border border-[#243d30] bg-[#0b1410] px-3 py-2 text-sm text-[#eef4f0] placeholder-[#6b8276] focus:outline-none focus:ring-2 focus:ring-[#10b981] focus:border-[#10b981] transition-colors';

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <FloatingProduceBackdrop />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 pb-24">
        {/* Header with subtle floating produce accents */}
        <div className="animate-stagger-1 relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="relative">
            <FloatingApple className="pointer-events-none hidden sm:block absolute -top-5 -left-8 w-10 h-10 opacity-45 animate-float-a" />
            <FloatingCarrot className="pointer-events-none hidden lg:block absolute -top-4 right-12 w-10 h-10 opacity-40 animate-float-c" />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#34d399] mb-1.5">
              Smart Diet Tracker &amp; Meal History
            </p>
            <h1 className="font-display text-3xl font-bold text-white tracking-tight mb-2">
              Daily Food Diary
            </h1>
            <p className="text-sm sm:text-base text-[#a5bbb0] max-w-2xl">
              Record meals across Breakfast, Lunch, Evening Snacks, and Dinner, edit or delete past
              entries, and track your live daily nutrition totals.
            </p>
          </div>

          {/* Date & History Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] rounded-xl p-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#0b1410] rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('date')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'date'
                    ? 'bg-[#10b981] text-[#052e16]'
                    : 'text-[#8ba396] hover:text-[#eef4f0]'
                }`}
              >
                By Date
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'all'
                    ? 'bg-[#10b981] text-[#052e16]'
                    : 'text-[#8ba396] hover:text-[#eef4f0]'
                }`}
              >
                All Meal History
              </button>
            </div>

            {viewMode === 'date' && (
              <label className="inline-flex items-center gap-2 px-2 text-xs text-[#a5bbb0]">
                <Calendar className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setEntryDate(e.target.value);
                  }}
                  aria-label="Filter meals by date"
                  className="rounded-lg border border-[#243d30] bg-[#0b1410] px-2.5 py-1 text-xs font-mono text-[#eef4f0] [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#10b981]"
                />
              </label>
            )}
          </div>
        </div>

        {/* Daily Totals Strip */}
        <div className="animate-stagger-2 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <TiltCard
            intensity={5}
            className="bg-gradient-to-br from-[#132c20]/95 to-[#0f2118]/95 backdrop-blur-sm border border-[#1f4734] rounded-2xl p-5"
          >
            <p className="text-xs font-medium text-[#6ee7b7] mb-1">
              {viewMode === 'date' ? `Daily Calories (${selectedDate})` : 'Total Logged Calories'}
            </p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={totals.calories} decimals={1} suffix=" kcal" />
            </p>
          </TiltCard>
          <TiltCard
            intensity={5}
            className="bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] rounded-2xl p-5"
          >
            <p className="text-xs font-medium text-[#38bdf8] mb-1">
              {viewMode === 'date' ? 'Daily Protein' : 'Total Logged Protein'}
            </p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={totals.protein} decimals={1} suffix=" g" />
            </p>
          </TiltCard>
          <TiltCard
            intensity={5}
            className="bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] rounded-2xl p-5"
          >
            <p className="text-xs font-medium text-[#fb923c] mb-1">
              {viewMode === 'date' ? 'Daily Carbohydrates' : 'Total Logged Carbs'}
            </p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={totals.carbohydrates} decimals={1} suffix=" g" />
            </p>
          </TiltCard>
          <TiltCard
            intensity={5}
            className="bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] rounded-2xl p-5"
          >
            <p className="text-xs font-medium text-[#a78bfa] mb-1">
              {viewMode === 'date' ? 'Daily Fat' : 'Total Logged Fat'}
            </p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={totals.fat} decimals={1} suffix=" g" />
            </p>
          </TiltCard>
        </div>

        <div className="animate-stagger-3 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add / Edit Meal Entry Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-4 relative overflow-hidden bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] rounded-2xl p-6 space-y-4"
          >
            <FloatingAvocado className="pointer-events-none absolute -top-4 -right-4 w-12 h-12 opacity-20 animate-float-b" />

            <div className="relative flex items-center justify-between">
              <ScrollFloat
                effect="float"
                splitBy="chars"
                fromColor="#6ee7b7"
                scrollStart="top bottom+=5%"
                scrollEnd="bottom center+=25%"
                stagger={0.02}
                distance={65}
                stretch={1.45}
                textClassName="font-display text-lg font-bold text-white"
              >
                {editingId ? 'Edit Meal Entry' : 'Add Food Entry'}
              </ScrollFloat>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 text-xs text-[#8ba396] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>

            {/* Reference vs Custom toggle */}
            <div className="flex items-center gap-1 p-1 bg-[#0b1410] rounded-lg border border-[#1c2f25]">
              <button
                type="button"
                onClick={() => setIsCustomFood(false)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  !isCustomFood ? 'bg-[#10b981] text-[#052e16]' : 'text-[#8ba396] hover:text-white'
                }`}
              >
                Reference Food
              </button>
              <button
                type="button"
                onClick={() => setIsCustomFood(true)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  isCustomFood ? 'bg-[#10b981] text-[#052e16]' : 'text-[#8ba396] hover:text-white'
                }`}
              >
                Custom Entry
              </button>
            </div>

            {!isCustomFood ? (
              <div>
                <label htmlFor="tracker-food" className="block text-xs font-semibold text-[#dce8e0] mb-1.5">
                  Food Item
                </label>
                <select
                  id="tracker-food"
                  value={foodName}
                  onChange={(e) => handleSelectRefFood(e.target.value)}
                  className={inputClass}
                >
                  {foods.map((f) => (
                    <option key={f.food_id} value={f.food_name}>
                      {f.food_name} ({f.serving_size} {f.serving_unit})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="custom-food-name" className="block text-xs font-semibold text-[#dce8e0] mb-1">
                    Custom Food Name
                  </label>
                  <input
                    id="custom-food-name"
                    type="text"
                    value={customFoodName}
                    onChange={(e) => setCustomFoodName(e.target.value)}
                    placeholder="e.g. Poha / Vegetable Soup"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs text-[#8ba396] mb-1">Calories (kcal)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={customCalories}
                      onChange={(e) => setCustomCalories(e.target.value)}
                      className={`${inputClass} font-mono text-xs py-1.5`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#8ba396] mb-1">Protein (g)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={customProtein}
                      onChange={(e) => setCustomProtein(e.target.value)}
                      className={`${inputClass} font-mono text-xs py-1.5`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#8ba396] mb-1">Carbs (g)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(e.target.value)}
                      className={`${inputClass} font-mono text-xs py-1.5`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#8ba396] mb-1">Fat (g)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={customFat}
                      onChange={(e) => setCustomFat(e.target.value)}
                      className={`${inputClass} font-mono text-xs py-1.5`}
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="tracker-category" className="block text-xs font-semibold text-[#dce8e0] mb-1.5">
                Meal Category
              </label>
              <select
                id="tracker-category"
                value={mealCategory}
                onChange={(e) => setMealCategory(e.target.value as MealCategory)}
                className={inputClass}
              >
                {MEAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tracker-qty" className="block text-xs font-semibold text-[#dce8e0] mb-1.5">
                  Quantity
                </label>
                <input
                  id="tracker-qty"
                  type="number"
                  step="any"
                  min="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="tracker-unit" className="block text-xs font-semibold text-[#dce8e0] mb-1.5">
                  Unit
                </label>
                <select
                  id="tracker-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as 'grams' | 'pieces' | 'ml')}
                  className={inputClass}
                >
                  {!isCustomFood && activeRefFood?.serving_unit === 'ml' ? (
                    <option value="ml">ml</option>
                  ) : (
                    <>
                      <option value="grams">grams</option>
                      {(isCustomFood || activeRefFood?.supports_pieces) && (
                        <option value="pieces">pieces</option>
                      )}
                      {isCustomFood && <option value="ml">ml</option>}
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tracker-date" className="block text-xs font-semibold text-[#dce8e0] mb-1.5">
                  Date
                </label>
                <input
                  id="tracker-date"
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className={`${inputClass} font-mono text-xs [color-scheme:dark]`}
                />
              </div>
              <div>
                <label htmlFor="tracker-time" className="block text-xs font-semibold text-[#dce8e0] mb-1.5">
                  Time
                </label>
                <input
                  id="tracker-time"
                  type="time"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  className={`${inputClass} font-mono text-xs [color-scheme:dark]`}
                />
              </div>
            </div>

            {/* Live Calculated Estimate Preview */}
            <div className="p-3.5 rounded-xl bg-[#0d1712] border border-[#1f3328] text-xs space-y-1">
              <p className="font-semibold text-[#6ee7b7]">Estimated Meal Nutrition</p>
              <p className="font-mono text-[#c7d6ce] tabular-nums">
                {previewMacros.calories} kcal · P {previewMacros.protein}g · C{' '}
                {previewMacros.carbohydrates}g · F {previewMacros.fat}g
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#2c1416] border border-[#7f1d1d] text-xs text-[#fecaca]"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="p-3 rounded-xl bg-[#0f291e] border border-[#10b981]/50 text-xs text-[#a7f3d0]">
                {notice}
              </div>
            )}

            <button
              type="submit"
              className="btn-spring w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#10b981] text-[#052e16] text-sm font-semibold hover:bg-[#059669] cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {editingId ? 'Save Changes' : 'Save Meal Entry'}
            </button>
          </form>

          {/* Meal Records Food Diary */}
          <div className="lg:col-span-8 bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <ScrollFloat
                effect="float"
                splitBy="words"
                fromColor="#6ee7b7"
                scrollStart="top bottom+=5%"
                scrollEnd="bottom center+=25%"
                stagger={0.035}
                distance={65}
                stretch={1.45}
                textClassName="font-display text-lg font-bold text-white"
              >
                {viewMode === 'date'
                  ? `Recorded Meals for ${selectedDate}`
                  : 'Complete Meal History'}
              </ScrollFloat>

              {/* Category filter tabs */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0b1410] rounded-lg border border-[#1c2f25]">
                {(['All', ...MEAL_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-[#162d22] text-[#6ee7b7]'
                        : 'text-[#8ba396] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-[#8ba396]">Loading meal records...</div>
            ) : filteredMeals.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-[#243d30] rounded-xl bg-[#0d1712]/70">
                <p className="text-sm font-medium text-[#eef4f0] mb-1">No meal records found</p>
                <p className="text-xs text-[#8ba396]">
                  Use the form on the left to add your first Breakfast, Lunch, Evening Snacks, or
                  Dinner entry.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1f3328] text-xs text-[#8ba396]">
                      <th className="py-2.5 pr-3 font-semibold">Food</th>
                      <th className="py-2.5 pr-3 font-semibold">Category</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Serving</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Calories</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">P / C / F (g)</th>
                      <th className="py-2.5 pr-3 font-semibold">Date &amp; Time</th>
                      <th className="py-2.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a2c22]">
                    {filteredMeals.map((meal) => (
                      <tr key={meal.meal_id} className="hover:bg-[#15281f]/80 transition-colors">
                        <td className="py-3 pr-3 font-semibold text-white">{meal.food_name}</td>
                        <td className="py-3 pr-3 text-xs text-[#a5bbb0] whitespace-nowrap">
                          {meal.meal_category}
                        </td>
                        <td className="py-3 pr-3 text-right font-mono text-xs tabular-nums text-[#a5bbb0] whitespace-nowrap">
                          {meal.quantity} {meal.unit}
                        </td>
                        <td className="py-3 pr-3 text-right font-mono font-semibold tabular-nums text-[#6ee7b7] whitespace-nowrap">
                          {meal.calories} kcal
                        </td>
                        <td className="py-3 pr-3 text-right font-mono text-xs tabular-nums text-[#c7d6ce] whitespace-nowrap">
                          {meal.protein} / {meal.carbohydrates} / {meal.fat}
                        </td>
                        <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[#8ba396] whitespace-nowrap">
                          {meal.date} · {meal.time}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(meal)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#34d399] hover:text-[#6ee7b7] cursor-pointer"
                              aria-label={`Edit ${meal.food_name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(meal.meal_id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#f87171] hover:text-[#fca5a5] cursor-pointer"
                              aria-label={`Delete ${meal.food_name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
