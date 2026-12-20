import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Flame,
  Info,
  Leaf,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
  Wheat,
} from 'lucide-react';
import { apiFetch } from '../../auth/apiClient';
import { useCooking } from '../../context/CookingContext';
import type {
  AiFoodNutritionScanResult,
  PlatformPageId,
} from '../../types/cookingPlatform';
import type { MealCategory } from '../../types/smartMeal';
import sampleFreshProduce from '../../assets/images/sample_fresh_produce_1797530136886.jpg';
import sampleIndianThali from '../../assets/images/sample_indian_thali_1797530137872.jpg';

interface AiNutritionScanPageProps {
  onNavigate?: (page: PlatformPageId) => void;
}

const MEAL_CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

const SAMPLE_PHOTOS = [
  { label: 'Fruits & Produce', url: sampleFreshProduce, filename: 'sample-produce.jpg' },
  { label: 'Mixed Meal Plate', url: sampleIndianThali, filename: 'sample-meal.jpg' },
];

export const AiNutritionScanPage: React.FC<AiNutritionScanPageProps> = ({ onNavigate }) => {
  const { showToast, aiConfigured } = useCooking();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<AiFoodNutritionScanResult | null>(null);

  // Quick log to Diet Tracker state
  const [logCategory, setLogCategory] = useState<MealCategory>('Lunch');
  const [logging, setLogging] = useState<boolean>(false);
  const [loggedSuccess, setLoggedSuccess] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const acceptImageFile = (chosen: File) => {
    setError('');
    setResult(null);
    setLoggedSuccess(false);

    const validTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!validTypes.has(chosen.type.toLowerCase())) {
      setError('Please upload a JPG, PNG, or WEBP image file.');
      return;
    }
    if (chosen.size > 8 * 1024 * 1024) {
      setError('Image size must be 8 MB or smaller.');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    if (chosen) acceptImageFile(chosen);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const chosen = e.dataTransfer.files?.[0];
    if (chosen) acceptImageFile(chosen);
  };

  const handleUseSample = async (url: string, filename: string) => {
    setError('');
    setResult(null);
    setLoggedSuccess(false);
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      const sampleFile = new File([blob], filename, { type: blob.type || 'image/jpeg' });
      acceptImageFile(sampleFile);
    } catch {
      setError('Could not load the sample image. Please upload a photo from your device.');
    }
  };

  const handleReset = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl('');
    setResult(null);
    setError('');
    setLoggedSuccess(false);
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError('Please upload an image of any food, vegetable, or fruit first.');
      return;
    }
    setAnalyzing(true);
    setError('');
    setLoggedSuccess(false);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await apiFetch('/api/nutrition-scan/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze nutrition for this image.');
      }
      setResult(data as AiFoodNutritionScanResult);
      if (!data.isFood) {
        showToast('No clear food, vegetable, or fruit detected in this image.', 'error');
      } else {
        showToast('AI nutrition analysis complete');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze this image right now.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLogToTracker = async () => {
    if (!result || !result.isFood) return;
    setLogging(true);
    try {
      const primaryName =
        result.items.length === 1
          ? result.items[0].name
          : result.summary.slice(0, 72) || 'Scanned Meal';

      const weightG =
        result.totalNutrition.estimatedWeightG > 0 ? result.totalNutrition.estimatedWeightG : 100;

      const res = await apiFetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          foodName: primaryName,
          mealCategory: logCategory,
          quantity: weightG,
          unit: 'grams',
          calories: result.totalNutrition.calories,
          protein: result.totalNutrition.proteinG,
          carbohydrates: result.totalNutrition.carbohydratesG,
          fat: result.totalNutrition.fatG,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not log meal.');
      }
      setLoggedSuccess(true);
      showToast(`Saved to ${logCategory} in Diet Tracker`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not log meal.', 'error');
    } finally {
      setLogging(false);
    }
  };

  const macroCalTotal = result
    ? Math.max(
        1,
        result.totalNutrition.carbohydratesG * 4 +
          result.totalNutrition.proteinG * 4 +
          result.totalNutrition.fatG * 9
      )
    : 1;

  const carbsPct = result
    ? Math.round(((result.totalNutrition.carbohydratesG * 4) / macroCalTotal) * 100)
    : 0;
  const proteinPct = result
    ? Math.round(((result.totalNutrition.proteinG * 4) / macroCalTotal) * 100)
    : 0;
  const fatPct = result ? Math.max(0, 100 - carbsPct - proteinPct) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 pb-24">
      {/* Header */}
      <section className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#34d399] inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          AI Vision Nutrition Analyzer
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Analyze Food, Vegetables &amp; Fruits
        </h1>
        <p className="text-sm sm:text-base text-[#a5bbb0] max-w-2xl">
          Upload an image of any meal, vegetable, fruit, snack, or beverage to get AI-estimated
          calories, carbohydrates, fat, protein, fiber, sugar, sodium, and key vitamins &amp; minerals.
        </p>
      </section>

      {!aiConfigured && (
        <div className="rounded-2xl bg-[#271b0d] border border-[#78350f] px-4 py-3 text-xs sm:text-sm text-[#fde68a] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#fbbf24]" />
          <span>
            Live AI nutrition analysis requires <strong className="text-white">GEMINI_API_KEY</strong>{' '}
            to be configured on the server.
          </span>
        </div>
      )}

      {/* Upload Workspace (Strictly Upload-Only — No Camera Capture) */}
      <section className="rounded-3xl bg-[#111f18] border border-[#1f3328] p-5 sm:p-7 space-y-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload food image"
        />

        {!previewUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-2xl border-2 border-dashed p-10 sm:p-14 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#10b981] bg-[#10b981]/10'
                : 'border-[#274435] hover:border-[#10b981]/60 bg-[#0d1712]'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-[#10b981]/15 text-[#34d399] mx-auto flex items-center justify-center mb-4">
              <Upload className="w-7 h-7" />
            </div>
            <h2 className="font-display text-lg font-semibold text-white">
              Upload a food, vegetable, or fruit image
            </h2>
            <p className="text-xs sm:text-sm text-[#8ba396] mt-1.5 max-w-md mx-auto">
              Drag and drop an image here, or click to choose a file from your device (JPG, PNG, or WEBP up to 8 MB).
            </p>
            <span className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] text-sm font-semibold">
              <Upload className="w-4 h-4" />
              Choose Image File
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
            <div className="lg:col-span-2 rounded-2xl overflow-hidden bg-[#0b1410] border border-[#22382c] aspect-[4/3] relative">
              <img
                src={previewUrl}
                alt="Uploaded food preview"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-3 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#34d399]">Image ready for AI analysis</p>
                <p className="text-base font-semibold text-white truncate">
                  {file?.name || 'Uploaded image'}
                </p>
                {file && (
                  <p className="text-xs text-[#8ba396] tabular-nums">
                    {(file.size / 1024).toFixed(0)} KB · {file.type || 'image'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleAnalyze()}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052e16] text-sm font-semibold cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing Nutrition...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Analyze Nutrition with AI
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#162920] hover:bg-[#1e372b] border border-[#264234] text-[#dce8e0] text-sm font-medium cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  Replace Image
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#131d18] hover:bg-[#1c2b23] border border-[#23352b] text-[#9ab0a4] text-sm font-medium cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Sample Photos */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#1b2f24]">
          <span className="text-xs text-[#8ba396]">Try with a sample image:</span>
          {SAMPLE_PHOTOS.map((sample) => (
            <button
              key={sample.filename}
              type="button"
              onClick={() => void handleUseSample(sample.url, sample.filename)}
              disabled={analyzing}
              className="px-3 py-1.5 rounded-lg bg-[#16271f] hover:bg-[#1f362a] border border-[#243d30] text-xs font-medium text-[#d1e3d9] cursor-pointer disabled:opacity-50"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-[#2c1416] border border-[#7f1d1d] px-4 py-3 text-xs sm:text-sm text-[#fecaca] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* AI Nutrition Results */}
      {result && (
        <section className="space-y-6">
          {!result.isFood ? (
            <div className="rounded-2xl bg-[#241a10] border border-[#78350f] p-6 space-y-2">
              <h2 className="font-display text-lg font-semibold text-[#fde68a] flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#fbbf24]" />
                No Food Detected
              </h2>
              <p className="text-sm text-[#e8d5b0]">{result.summary}</p>
              <p className="text-xs text-[#c7b38e]">
                Please upload a clear photo showing edible food, vegetables, fruits, snacks, or drinks.
              </p>
            </div>
          ) : (
            <>
              {/* Overview & Quick Log */}
              <div className="rounded-3xl bg-[#111f18] border border-[#1f3328] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#34d399]">
                    AI Estimate · Confidence: {result.confidenceLabel} · ~
                    {result.totalNutrition.estimatedWeightG} g total
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {result.summary}
                  </h2>
                </div>

                {/* Log directly to Diet Tracker */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={logCategory}
                    onChange={(e) => setLogCategory(e.target.value as MealCategory)}
                    aria-label="Meal category"
                    className="rounded-xl bg-[#0b1410] border border-[#243d30] px-3 py-2.5 text-xs font-medium text-[#eef4f0]"
                  >
                    {MEAL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleLogToTracker()}
                    disabled={logging || loggedSuccess}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-70 text-[#052e16] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {loggedSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Logged to Tracker
                      </>
                    ) : logging ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        Log to Diet Tracker
                      </>
                    )}
                  </button>
                  {loggedSuccess && onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('diet-tracker')}
                      className="text-xs font-semibold text-[#6ee7b7] hover:underline cursor-pointer"
                    >
                      View Tracker
                    </button>
                  )}
                </div>
              </div>

              {/* Primary 4 Macro Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Calories',
                    value: result.totalNutrition.calories,
                    unit: 'kcal',
                    icon: Flame,
                    color: '#10b981',
                  },
                  {
                    label: 'Carbohydrates',
                    value: result.totalNutrition.carbohydratesG,
                    unit: 'g',
                    icon: Wheat,
                    color: '#fb923c',
                  },
                  {
                    label: 'Protein',
                    value: result.totalNutrition.proteinG,
                    unit: 'g',
                    icon: Leaf,
                    color: '#38bdf8',
                  },
                  {
                    label: 'Fat',
                    value: result.totalNutrition.fatG,
                    unit: 'g',
                    icon: Droplets,
                    color: '#a78bfa',
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#9eb4a8]">{m.label}</span>
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${m.color}20`, color: m.color }}
                      >
                        <m.icon className="w-4 h-4" />
                      </span>
                    </div>
                    <p className="font-display text-3xl font-bold text-white tabular-nums">
                      {m.value}
                      <span className="text-sm font-normal text-[#8ba396] ml-1.5">{m.unit}</span>
                    </p>
                  </div>
                ))}
              </div>

              {/* Macro Energy Share + Related Nutrition Facts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Energy Distribution */}
                <div className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    Calorie Breakdown by Macro
                  </h3>
                  <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-[#0b1410]">
                    <div
                      style={{ width: `${carbsPct}%`, backgroundColor: '#fb923c' }}
                      title={`Carbs ${carbsPct}%`}
                    />
                    <div
                      style={{ width: `${proteinPct}%`, backgroundColor: '#38bdf8' }}
                      title={`Protein ${proteinPct}%`}
                    />
                    <div
                      style={{ width: `${fatPct}%`, backgroundColor: '#a78bfa' }}
                      title={`Fat ${fatPct}%`}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                    <div>
                      <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#fb923c] mr-1.5 align-middle" />
                      <span className="text-[#a5bbb0]">Carbs</span>
                      <p className="font-semibold text-white text-sm mt-0.5">{carbsPct}%</p>
                    </div>
                    <div>
                      <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#38bdf8] mr-1.5 align-middle" />
                      <span className="text-[#a5bbb0]">Protein</span>
                      <p className="font-semibold text-white text-sm mt-0.5">{proteinPct}%</p>
                    </div>
                    <div>
                      <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#a78bfa] mr-1.5 align-middle" />
                      <span className="text-[#a5bbb0]">Fat</span>
                      <p className="font-semibold text-white text-sm mt-0.5">{fatPct}%</p>
                    </div>
                  </div>
                </div>

                {/* Related Nutrition Values */}
                <div className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-3">
                  <h3 className="font-display text-base font-semibold text-white">
                    Additional Nutrition Facts
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                    {[
                      { label: 'Dietary Fiber', value: `${result.totalNutrition.fiberG} g` },
                      { label: 'Total Sugars', value: `${result.totalNutrition.sugarG} g` },
                      { label: 'Saturated Fat', value: `${result.totalNutrition.saturatedFatG} g` },
                      { label: 'Sodium', value: `${result.totalNutrition.sodiumMg} mg` },
                      {
                        label: 'Est. Portion Weight',
                        value: `${result.totalNutrition.estimatedWeightG} g`,
                      },
                    ].map((fact) => (
                      <div
                        key={fact.label}
                        className="rounded-xl bg-[#0d1712] border border-[#1c2f25] p-3"
                      >
                        <p className="text-[11px] text-[#8ba396]">{fact.label}</p>
                        <p className="text-base font-semibold text-white mt-0.5">{fact.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Per-Item Breakdown Table */}
              {result.items.length > 0 && (
                <div className="rounded-2xl bg-[#111f18] border border-[#1f3328] overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#1c2f25]">
                    <h3 className="font-display text-base font-semibold text-white">
                      Detected Items Breakdown
                    </h3>
                    <p className="text-xs text-[#8ba396]">
                      Individual estimates for each food, fruit, or vegetable found in the photo
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#0d1712] text-xs text-[#8ba396] border-b border-[#1c2f25]">
                        <tr>
                          <th className="px-5 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Category</th>
                          <th className="px-4 py-3 font-medium">Est. Portion</th>
                          <th className="px-4 py-3 font-medium text-right">Calories</th>
                          <th className="px-4 py-3 font-medium text-right">Carbs</th>
                          <th className="px-4 py-3 font-medium text-right">Protein</th>
                          <th className="px-4 py-3 font-medium text-right">Fat</th>
                          <th className="px-4 py-3 font-medium text-right">Fiber</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#182920] tabular-nums">
                        {result.items.map((item, idx) => (
                          <tr key={`${item.name}-${idx}`} className="hover:bg-[#14251c]/70">
                            <td className="px-5 py-3.5 font-semibold text-white">{item.name}</td>
                            <td className="px-4 py-3.5 text-xs text-[#9eb4a8]">{item.category}</td>
                            <td className="px-4 py-3.5 text-xs text-[#b7cbc0]">
                              {item.estimatedPortion}
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold text-[#6ee7b7]">
                              {item.calories} kcal
                            </td>
                            <td className="px-4 py-3.5 text-right text-[#fed7aa]">
                              {item.carbohydratesG} g
                            </td>
                            <td className="px-4 py-3.5 text-right text-[#bae6fd]">
                              {item.proteinG} g
                            </td>
                            <td className="px-4 py-3.5 text-right text-[#ddd6fe]">
                              {item.fatG} g
                            </td>
                            <td className="px-4 py-3.5 text-right text-[#c7d6ce]">
                              {item.fiberG} g
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Vitamins/Minerals & Health Insights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {result.micronutrients.length > 0 && (
                  <div className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-3">
                    <h3 className="font-display text-base font-semibold text-white">
                      Key Vitamins &amp; Minerals
                    </h3>
                    <div className="space-y-2">
                      {result.micronutrients.map((micro, idx) => (
                        <div
                          key={`${micro.name}-${idx}`}
                          className="flex items-start justify-between gap-3 rounded-xl bg-[#0d1712] border border-[#1c2f25] px-3.5 py-2.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">{micro.name}</p>
                            <p className="text-xs text-[#8ba396]">{micro.benefit}</p>
                          </div>
                          <span className="text-xs font-semibold text-[#6ee7b7] whitespace-nowrap tabular-nums">
                            {micro.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    Nutrition Insights &amp; Allergens
                  </h3>
                  {result.healthNotes.length > 0 && (
                    <ul className="space-y-2 text-xs sm:text-sm text-[#c7d6ce]">
                      {result.healthNotes.map((note, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Info className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {result.possibleAllergens.length > 0 && (
                    <div className="rounded-xl bg-[#271819] border border-[#5b2427] p-3.5 flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-[#f87171] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#fecaca]">
                        <strong className="text-white">Possible Allergens:</strong>{' '}
                        {result.possibleAllergens.map((a) => a.replace(/_/g, ' ')).join(', ')}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Honest Estimate Disclaimer */}
              <div className="rounded-2xl bg-[#0d1712] border border-[#1c2f25] px-4 py-3 text-xs text-[#8ba396] flex items-start gap-2.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#34d399]" />
                <span>{result.disclaimer}</span>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};
