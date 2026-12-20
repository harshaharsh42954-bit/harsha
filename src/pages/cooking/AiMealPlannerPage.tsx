import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Info,
  Loader2,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FloatingProduceBackdrop } from '../../components/FloatingProduce';
import { PlannerChatPanel } from '../../components/mealPlanner/PlannerChatPanel';
import { PlannerRecipeModal } from '../../components/mealPlanner/PlannerRecipeModal';
import { useAuth } from '../../context/AuthContext';
import { useMealPlanner } from '../../context/MealPlannerContext';
import { ALLERGEN_OPTIONS, type AllergenId } from '../../types/cookingPlatform';
import {
  CUISINE_SUGGESTIONS,
  PLANNER_DIET_OPTIONS,
  PLANNER_SLOTS_BY_COUNT,
  type PlannedMealItem,
  type PlannerDurationDays,
  type PlannerMealsPerDay,
} from '../../types/mealPlanner';

export const AiMealPlannerPage: React.FC = () => {
  const { user } = useAuth();
  const {
    status,
    preferences,
    updatePreferences,
    sessionPlans,
    activePlan,
    selectPlan,
    removePlan,
    generating,
    generateError,
    clearGenerateError,
    generatePlan,
    replacingMealId,
    replaceError,
    replaceMeal,
    chatMessages,
    resetSession,
  } = useMealPlanner();

  const [rightTab, setRightTab] = useState<'plan' | 'chat'>('plan');
  const [activeDayNumber, setActiveDayNumber] = useState(1);
  const [selectedRecipe, setSelectedRecipe] = useState<PlannedMealItem | null>(null);
  const [swapPromptMealId, setSwapPromptMealId] = useState<string | null>(null);
  const [swapReason, setSwapReason] = useState('');

  useEffect(() => {
    setActiveDayNumber(1);
    setSelectedRecipe(null);
    setSwapPromptMealId(null);
    setSwapReason('');
  }, [activePlan?.planId]);

  const toggleAllergy = (id: AllergenId) => {
    const exists = preferences.allergies.includes(id);
    updatePreferences({
      allergies: exists
        ? preferences.allergies.filter((a) => a !== id)
        : [...preferences.allergies, id],
    });
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRightTab('plan');
    await generatePlan();
  };

  const handleConfirmSwap = async (dayNumber: number, mealId: string) => {
    const ok = await replaceMeal(dayNumber, mealId, swapReason.trim() || undefined);
    if (ok) {
      setSwapPromptMealId(null);
      setSwapReason('');
    }
  };

  const activeDay =
    activePlan?.days.find((d) => d.dayNumber === activeDayNumber) || activePlan?.days[0] || null;
  const activeSlotsPreview = PLANNER_SLOTS_BY_COUNT[preferences.mealsPerDay];

  const disclaimerText =
    activePlan?.disclaimer ||
    status?.disclaimer ||
    'Nutrition figures are approximate AI estimates based on typical home-cooked portion sizes and are not medical or clinical dietary advice. Verify ingredient labels carefully for allergies.';

  return (
    <div className="relative">
      <FloatingProduceBackdrop />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 pb-24">
        {/* Welcome Header */}
        <section className="animate-stagger-1 flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1c2f25] pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#6ee7b7] flex items-center gap-2 flex-wrap">
              <span>AI Meal Planner</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#8ba396]">Session-only (not saved to database)</span>
              {user?.isGuest && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#fb923c]">Guest session</span>
                </>
              )}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Plan practical meals tailored to your taste and pantry
            </h1>
            <p className="text-sm text-[#a5bbb0] leading-relaxed">
              Combine your meal preferences with conversational AI adjustments. Recipes and plans
              stay inside this planner for your current session and include approximate AI nutrition
              estimates.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {(sessionPlans.length > 0 || chatMessages.length > 0) && (
              <button
                type="button"
                onClick={resetSession}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111f18] hover:bg-[#192c22] border border-[#1f3328] text-xs font-medium text-[#c7d6ce] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Session
              </button>
            )}
          </div>
        </section>

        {/* Main Configuration Status Alert if Missing Key */}
        {status && !status.configured && (
          <div
            role="alert"
            className="rounded-2xl bg-[#241b12] border border-[#5b3d21] px-4 py-3 text-xs sm:text-sm text-[#f3dfc9] flex items-start gap-2.5"
          >
            <Info className="w-4 h-4 text-[#fb923c] shrink-0 mt-0.5" />
            <span>
              The AI Meal Planner requires a configured Gemini API key on the server before
              generating plans or answering chat messages.
            </span>
          </div>
        )}

        {/* Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Smart Preference Form */}
          <form
            onSubmit={handleGenerateSubmit}
            className="lg:col-span-4 rounded-2xl bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] p-5 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1c2f25]">
              <h2 className="font-display text-base font-semibold text-white">Meal Preferences</h2>
              <span className="text-xs text-[#8ba396]">Optional fields skippable</span>
            </div>

            {/* Duration Toggle */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#a5bbb0]">Plan duration</label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0d1712] border border-[#1f3328]">
                {([1, 7] as PlannerDurationDays[]).map((days) => {
                  const active = preferences.durationDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => updatePreferences({ durationDays: days })}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#10b981] text-[#052e16]'
                          : 'text-[#a5bbb0] hover:text-white'
                      }`}
                    >
                      {days === 1 ? '1 Day Plan' : '7 Day Plan'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meals Per Day */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#a5bbb0]">Meals per day</label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0d1712] border border-[#1f3328]">
                {([3, 4, 5] as PlannerMealsPerDay[]).map((count) => {
                  const active = preferences.mealsPerDay === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => updatePreferences({ mealsPerDay: count })}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#163024] text-[#6ee7b7]'
                          : 'text-[#a5bbb0] hover:text-white'
                      }`}
                    >
                      {count} Meals
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#8ba396]">{activeSlotsPreview.join(' · ')}</p>
            </div>

            {/* Diet Style */}
            <div className="space-y-1.5">
              <label htmlFor="planner-diet" className="block text-xs font-medium text-[#a5bbb0]">
                Dietary style
              </label>
              <select
                id="planner-diet"
                value={preferences.diet}
                onChange={(e) =>
                  updatePreferences({ diet: e.target.value as typeof preferences.diet })
                }
                className="w-full rounded-xl bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-2.5 text-sm text-[#eef4f0]"
              >
                {PLANNER_DIET_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#0d1712] text-[#eef4f0]">
                    {opt.label} — {opt.hint}
                  </option>
                ))}
              </select>
            </div>

            {/* Cuisine */}
            <div className="space-y-1.5">
              <label htmlFor="planner-cuisine" className="block text-xs font-medium text-[#a5bbb0]">
                Cuisine preference
              </label>
              <input
                id="planner-cuisine"
                type="text"
                maxLength={60}
                value={preferences.cuisine}
                onChange={(e) => updatePreferences({ cuisine: e.target.value })}
                placeholder="e.g., Indian, Mediterranean, Mixed"
                className="w-full rounded-xl bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-2 text-sm text-[#eef4f0] placeholder:text-[#6f8679]"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {CUISINE_SUGGESTIONS.slice(0, 5).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updatePreferences({ cuisine: c })}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      preferences.cuisine === c
                        ? 'bg-[#163024] text-[#6ee7b7]'
                        : 'bg-[#0d1712] text-[#8ba396] hover:text-[#eef4f0]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Prep Time */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="planner-time" className="font-medium text-[#a5bbb0]">
                  Target cooking time
                </label>
                <span className="text-[#6ee7b7] font-semibold tabular-nums">
                  {preferences.maxPrepMinutes ? `Under ${preferences.maxPrepMinutes} min` : 'No limit'}
                </span>
              </div>
              <input
                id="planner-time"
                type="range"
                min={10}
                max={95}
                step={5}
                value={preferences.maxPrepMinutes ?? 95}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updatePreferences({ maxPrepMinutes: v >= 95 ? null : v });
                }}
                className="chef-slider w-full"
              />
            </div>

            {/* Allergies */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#a5bbb0]">
                Allergies to exclude strictly
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
                {ALLERGEN_OPTIONS.map((a) => {
                  const active = preferences.allergies.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAllergy(a.id)}
                      className={`rounded-lg px-2.5 py-2 border text-left text-xs flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#361b1d] border-[#b94a4f] text-[#fecaca]'
                          : 'bg-[#0d1712] border-[#1f3328] text-[#9eb5a8] hover:border-[#2d4a3a]'
                      }`}
                    >
                      <span className="truncate">{a.label}</span>
                      {active && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Text Preferences */}
            <div className="space-y-3 pt-1 border-t border-[#1c2f25]">
              <div>
                <label
                  htmlFor="planner-available"
                  className="block text-xs font-medium text-[#a5bbb0] mb-1"
                >
                  Available ingredients (optional)
                </label>
                <input
                  id="planner-available"
                  type="text"
                  maxLength={300}
                  value={preferences.availableIngredients}
                  onChange={(e) => updatePreferences({ availableIngredients: e.target.value })}
                  placeholder="e.g., spinach, eggs, brown rice, tomatoes"
                  className="w-full rounded-xl bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-2 text-xs text-[#eef4f0] placeholder:text-[#6f8679]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <div>
                  <label
                    htmlFor="planner-prefer"
                    className="block text-xs font-medium text-[#a5bbb0] mb-1"
                  >
                    Preferred foods (optional)
                  </label>
                  <input
                    id="planner-prefer"
                    type="text"
                    maxLength={240}
                    value={preferences.preferredFoods}
                    onChange={(e) => updatePreferences({ preferredFoods: e.target.value })}
                    placeholder="e.g., oats, chickpeas, salmon"
                    className="w-full rounded-xl bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-2 text-xs text-[#eef4f0] placeholder:text-[#6f8679]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="planner-avoid"
                    className="block text-xs font-medium text-[#a5bbb0] mb-1"
                  >
                    Avoided foods (optional)
                  </label>
                  <input
                    id="planner-avoid"
                    type="text"
                    maxLength={240}
                    value={preferences.avoidedFoods}
                    onChange={(e) => updatePreferences({ avoidedFoods: e.target.value })}
                    placeholder="e.g., mushrooms, cilantro, spicy food"
                    className="w-full rounded-xl bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-2 text-xs text-[#eef4f0] placeholder:text-[#6f8679]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="planner-notes"
                  className="block text-xs font-medium text-[#a5bbb0] mb-1"
                >
                  Other restrictions or note (optional)
                </label>
                <textarea
                  id="planner-notes"
                  rows={2}
                  maxLength={200}
                  value={preferences.goalNote}
                  onChange={(e) => updatePreferences({ goalNote: e.target.value })}
                  placeholder="e.g., simple lunches I can pack for class"
                  className="w-full resize-none rounded-xl bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-2 text-xs text-[#eef4f0] placeholder:text-[#6f8679]"
                />
              </div>
            </div>

            {generateError && (
              <div
                role="alert"
                className="rounded-xl bg-[#271516] border border-[#5b2427] px-3 py-2.5 text-xs text-[#fecaca] flex items-start justify-between gap-2"
              >
                <span className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
                  <span>{generateError}</span>
                </span>
                <button
                  type="button"
                  onClick={clearGenerateError}
                  className="underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={generating}
              className="btn-spring w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052e16] text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating {preferences.durationDays}-Day Plan...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Meal Plan
                </>
              )}
            </button>
          </form>

          {/* Right Column: Plan Results & Conversational AI Chat */}
          <div className="lg:col-span-8 space-y-4 min-w-0">
            {/* Segmented Mode Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111f18] border border-[#1f3328]">
                <button
                  type="button"
                  onClick={() => setRightTab('plan')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    rightTab === 'plan'
                      ? 'bg-[#163024] text-[#6ee7b7]'
                      : 'text-[#a5bbb0] hover:text-white'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Meal Plan{activePlan ? ` (${activePlan.durationDays}d)` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('chat')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    rightTab === 'chat'
                      ? 'bg-[#163024] text-[#6ee7b7]'
                      : 'text-[#a5bbb0] hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  AI Chat{chatMessages.length > 0 ? ` (${chatMessages.length})` : ''}
                </button>
              </div>

              {activePlan && rightTab === 'plan' && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void generatePlan(activePlan.preferencesSnapshot)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111f18] hover:bg-[#192e23] border border-[#1f3328] text-xs font-medium text-[#d6e4dc] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                  Regenerate Plan
                </button>
              )}
            </div>

            {/* Session Plans Switcher */}
            {rightTab === 'plan' && sessionPlans.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <span className="text-xs text-[#8ba396] whitespace-nowrap shrink-0">
                  Session plans:
                </span>
                {sessionPlans.map((plan) => {
                  const isSelected = activePlan?.planId === plan.planId;
                  return (
                    <div
                      key={plan.planId}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 shrink-0 text-xs transition-colors ${
                        isSelected
                          ? 'bg-[#163024] border-[#10b981]/50 text-[#d1fae5]'
                          : 'bg-[#111f18] border-[#1f3328] text-[#a5bbb0]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectPlan(plan.planId)}
                        className="font-medium max-w-[180px] truncate cursor-pointer"
                      >
                        {plan.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePlan(plan.planId)}
                        aria-label={`Remove ${plan.title} from session`}
                        className="text-[#8ba396] hover:text-[#fca5a5] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Plan View */}
            {rightTab === 'plan' ? (
              generating ? (
                <div className="space-y-4">
                  <div className="h-24 rounded-2xl bg-[#111f18] border border-[#1f3328] animate-pulse" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeSlotsPreview.map((slot) => (
                      <div
                        key={slot}
                        className="h-48 rounded-2xl bg-[#111f18] border border-[#1f3328] animate-pulse p-5 flex flex-col justify-between"
                      >
                        <div className="h-3 w-24 rounded bg-[#1b3026]" />
                        <div className="space-y-2">
                          <div className="h-5 w-3/4 rounded bg-[#1b3026]" />
                          <div className="h-3 w-full rounded bg-[#172820]" />
                          <div className="h-3 w-2/3 rounded bg-[#172820]" />
                        </div>
                        <div className="h-8 w-36 rounded-lg bg-[#1b3026]" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : !activePlan ? (
                <div className="rounded-2xl bg-[#111f18]/92 border border-[#1f3328] p-8 sm:p-10 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[#163024] text-[#6ee7b7] flex items-center justify-center">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="font-display text-lg font-semibold text-white">
                      No meal plan in this session yet
                    </h3>
                    <p className="text-sm text-[#8ba396] leading-relaxed">
                      Choose your duration, diet style, and any allergies on the left, then select{' '}
                      <strong className="text-[#d6e4dc]">Generate Meal Plan</strong>. Or switch to{' '}
                      <strong className="text-[#d6e4dc]">AI Chat</strong> to brainstorm quick ideas
                      first.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void generatePlan()}
                      className="btn-spring inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Generate Quick 1-Day Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightTab('chat')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d1712] hover:bg-[#16291f] border border-[#233b2e] text-sm font-medium text-[#d6e4dc] whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Ask AI Assistant
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Plan Summary Header */}
                  <div className="rounded-2xl bg-[#111f18]/92 border border-[#1f3328] p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="text-xs text-[#6ee7b7] flex items-center gap-2 flex-wrap">
                          <span>{activePlan.durationDays}-day plan</span>
                          <span aria-hidden="true">·</span>
                          <span>{activePlan.mealsPerDay} meals/day</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">
                            {activePlan.preferencesSnapshot.diet.replace(/_/g, ' ')}
                          </span>
                        </p>
                        <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                          {activePlan.title}
                        </h2>
                        <p className="text-sm text-[#a5bbb0]">{activePlan.summary}</p>
                      </div>
                    </div>

                    {/* Day Tabs for 7-Day Plans */}
                    {activePlan.days.length > 1 && (
                      <div
                        role="tablist"
                        aria-label="Meal plan days"
                        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-[#1c2f25]"
                      >
                        {activePlan.days.map((day) => {
                          const active = activeDay?.dayNumber === day.dayNumber;
                          return (
                            <button
                              key={day.dayNumber}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setActiveDayNumber(day.dayNumber)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#10b981] text-[#052e16]'
                                  : 'bg-[#0d1712] text-[#a5bbb0] hover:text-white'
                              }`}
                            >
                              Day {day.dayNumber}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Daily Approximate Macro Summary */}
                    {activeDay && (
                      <div className="pt-3 border-t border-[#1c2f25] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-[#eef4f0]">
                            {activeDay.label} · Approx. AI daily estimate
                          </p>
                          <p className="text-[11px] text-[#8ba396]">
                            Based on typical home portions — not exact clinical nutrition
                          </p>
                        </div>
                        <div className="flex items-center gap-4 text-xs tabular-nums flex-wrap">
                          <span>
                            <strong className="text-white font-semibold">
                              {activeDay.approxTotals.calories}
                            </strong>{' '}
                            <span className="text-[#10b981]">kcal</span>
                          </span>
                          <span>
                            <strong className="text-white font-semibold">
                              {activeDay.approxTotals.carbohydratesG}g
                            </strong>{' '}
                            <span className="text-[#fb923c]">carbs</span>
                          </span>
                          <span>
                            <strong className="text-white font-semibold">
                              {activeDay.approxTotals.proteinG}g
                            </strong>{' '}
                            <span className="text-[#38bdf8]">protein</span>
                          </span>
                          <span>
                            <strong className="text-white font-semibold">
                              {activeDay.approxTotals.fatG}g
                            </strong>{' '}
                            <span className="text-[#a78bfa]">fat</span>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {replaceError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-[#271516] border border-[#5b2427] px-4 py-2.5 text-xs text-[#fecaca] flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#f87171]" />
                      {replaceError}
                    </div>
                  )}

                  {/* Meal Cards Grid */}
                  {activeDay && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeDay.meals.map((meal) => {
                        const isSwapping = replacingMealId === meal.id;
                        const swapOpen = swapPromptMealId === meal.id;
                        const totalTime = meal.prepTimeMin + meal.cookTimeMin;
                        return (
                          <article
                            key={meal.id}
                            className="rounded-2xl bg-[#111f18]/92 border border-[#1f3328] hover:border-[#2e523f] transition-colors p-5 flex flex-col justify-between gap-4"
                          >
                            <div className="space-y-2.5">
                              {/* Unboxed Metadata Line */}
                              <div className="flex items-center gap-2 text-xs text-[#8ba396] flex-wrap">
                                <span className="font-semibold text-[#6ee7b7]">{meal.slot}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3 h-3" />
                                  {totalTime} min
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{meal.dietTag}</span>
                              </div>

                              <div>
                                <h3 className="font-display text-lg font-semibold text-white leading-snug">
                                  {meal.name}
                                </h3>
                                <p className="text-xs sm:text-sm text-[#a5bbb0] mt-1 leading-relaxed">
                                  {meal.description}
                                </p>
                              </div>

                              {/* Approximate Macro Line */}
                              <div className="pt-2 border-t border-[#1a2b22] flex items-center gap-3 text-xs tabular-nums flex-wrap text-[#c7d6ce]">
                                <span>
                                  ~{meal.estimatedNutrition.calories}{' '}
                                  <span className="text-[#10b981]">kcal</span>
                                </span>
                                <span aria-hidden="true" className="text-[#41594c]">·</span>
                                <span>
                                  {meal.estimatedNutrition.carbohydratesG}g{' '}
                                  <span className="text-[#fb923c]">C</span>
                                </span>
                                <span>
                                  {meal.estimatedNutrition.proteinG}g{' '}
                                  <span className="text-[#38bdf8]">P</span>
                                </span>
                                <span>
                                  {meal.estimatedNutrition.fatG}g{' '}
                                  <span className="text-[#a78bfa]">F</span>
                                </span>
                              </div>
                            </div>

                            <div className="space-y-2.5">
                              {swapOpen && (
                                <div className="space-y-2 pt-2 border-t border-[#1c2f25]">
                                  <input
                                    type="text"
                                    maxLength={160}
                                    value={swapReason}
                                    onChange={(e) => setSwapReason(e.target.value)}
                                    placeholder="Optional preference (e.g., faster, no eggs)"
                                    className="w-full rounded-lg bg-[#0d1712] border border-[#233b2e] focus:border-[#10b981] focus:outline-none px-3 py-1.5 text-xs text-[#eef4f0] placeholder:text-[#6f8679]"
                                  />
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isSwapping}
                                      onClick={() => void handleConfirmSwap(activeDay.dayNumber, meal.id)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-[#052e16] text-xs font-semibold cursor-pointer"
                                    >
                                      {isSwapping && <Loader2 className="w-3 h-3 animate-spin" />}
                                      Swap Now
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isSwapping}
                                      onClick={() => {
                                        setSwapPromptMealId(null);
                                        setSwapReason('');
                                      }}
                                      className="px-2.5 py-1.5 text-xs text-[#8ba396] hover:text-white cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedRecipe(meal)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#163024] hover:bg-[#1e4030] text-[#6ee7b7] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  View Recipe
                                </button>
                                <button
                                  type="button"
                                  disabled={isSwapping}
                                  onClick={() => {
                                    if (swapOpen) {
                                      setSwapPromptMealId(null);
                                      setSwapReason('');
                                    } else {
                                      setSwapPromptMealId(meal.id);
                                      setSwapReason('');
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0d1712] hover:bg-[#182920] border border-[#1f3328] text-[#c7d6ce] text-xs font-medium whitespace-nowrap disabled:opacity-50 cursor-pointer transition-colors"
                                >
                                  {isSwapping ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  )}
                                  {isSwapping ? 'Replacing...' : 'Replace Meal'}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Safety Notes & Disclaimer */}
                  <div className="rounded-2xl bg-[#0d1712]/90 border border-[#1c2f25] p-4 space-y-2 text-xs text-[#8ba396]">
                    {activePlan.safetyNotes.length > 0 && (
                      <ul className="space-y-1 text-[#b7cbc0]">
                        {activePlan.safetyNotes.map((note, idx) => (
                          <li key={idx}>• {note}</li>
                        ))}
                      </ul>
                    )}
                    <p className="text-[11px] text-[#7c9487] leading-relaxed">{disclaimerText}</p>
                  </div>
                </div>
              )
            ) : (
              /* Dedicated Page Chat View */
              <div className="rounded-2xl bg-[#111f18]/92 border border-[#1f3328] h-[600px] flex flex-col overflow-hidden">
                <PlannerChatPanel />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Recipe Detail Modal (Scoped strictly inside AI Meal Planner) */}
      <PlannerRecipeModal
        meal={selectedRecipe}
        disclaimer={disclaimerText}
        onClose={() => setSelectedRecipe(null)}
      />
    </div>
  );
};
