import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Heart,
  Leaf,
  Loader2,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCooking } from '../context/CookingContext';
import {
  ALLERGEN_OPTIONS,
  CHALLENGE_OPTIONS,
  DIETARY_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  type AllergenId,
  type CookingExperience,
  type DietaryPreference,
  type EquipmentId,
} from '../types/cookingPlatform';

interface OnboardingFlowProps {
  onComplete: (goToSnapCook?: boolean) => void;
}

const TOTAL_STEPS = 10;

const HOUSEHOLD_PRESETS = [
  { size: 1, label: 'Single', desc: 'Solo meals with minimal leftovers' },
  { size: 2, label: 'Couple', desc: 'Portioned cleanly for two plates' },
  { size: 3, label: 'Small family', desc: 'Flexible servings for 3–4 people' },
  { size: 5, label: 'Larger family', desc: 'Crowd-friendly dinners & batch prep' },
  { size: 7, label: 'Custom household size', desc: 'Scale recipes for gatherings & big kitchens' },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const { user } = useAuth();
  const { profile, saveProfile } = useCooking();

  const [step, setStep] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [householdSize, setHouseholdSize] = useState<number>(profile?.householdSize || 2);
  const [challenges, setChallenges] = useState<string[]>(profile?.cookingChallenges || ['no_time']);
  const [experience, setExperience] = useState<CookingExperience>(profile?.cookingExperience || 'casual');
  const [dietIdx, setDietIdx] = useState<number>(() => {
    const found = DIETARY_OPTIONS.findIndex((d) => d.id === (profile?.dietaryPreference || 'balanced'));
    return found >= 0 ? found : 2;
  });
  const [allergies, setAllergies] = useState<AllergenId[]>(profile?.allergies || []);
  const [equipment, setEquipment] = useState<EquipmentId[]>(
    profile?.equipment?.length ? Array.from(new Set(['stovetop', ...profile.equipment])) : ['stovetop', 'oven']
  );

  const dietaryPref: DietaryPreference = DIETARY_OPTIONS[dietIdx]?.id || 'balanced';
  const dietaryInfo = DIETARY_OPTIONS[dietIdx] || DIETARY_OPTIONS[2];

  const householdLabel =
    householdSize === 1
      ? 'Single'
      : householdSize === 2
      ? 'Couple'
      : householdSize <= 4
      ? 'Small family'
      : householdSize <= 6
      ? 'Larger family'
      : `Custom (${householdSize} people)`;

  const householdDesc =
    householdSize === 1
      ? HOUSEHOLD_PRESETS[0].desc
      : householdSize === 2
      ? HOUSEHOLD_PRESETS[1].desc
      : householdSize <= 4
      ? HOUSEHOLD_PRESETS[2].desc
      : householdSize <= 6
      ? HOUSEHOLD_PRESETS[3].desc
      : HOUSEHOLD_PRESETS[4].desc;

  const toggleChallenge = (id: string) => {
    setChallenges((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const toggleAllergy = (id: AllergenId) => {
    setAllergies((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  };

  const toggleEquipment = (id: EquipmentId) => {
    if (id === 'stovetop') return; // required
    setEquipment((prev) => (prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]));
  };

  const persistProgress = async (completed = false) => {
    setSaving(true);
    try {
      await saveProfile({
        displayName: displayName.trim() || user?.displayName || 'Chef',
        householdSize,
        householdLabel,
        cookingChallenges: challenges,
        cookingExperience: experience,
        dietaryPreference: dietaryPref,
        allergies,
        equipment: Array.from(new Set(['stovetop', ...equipment])),
        onboardingCompleted: completed ? true : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (step === 1 && !displayName.trim()) return;
    if (step === 7) {
      await persistProgress(false);
    }
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
    } else {
      await persistProgress(true);
      onComplete(false);
    }
  };

  const handleFinishToSnap = async () => {
    await persistProgress(true);
    onComplete(true);
  };

  const handleSkipOnboarding = async () => {
    await persistProgress(true);
    onComplete(false);
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);
  const expIdx = EXPERIENCE_OPTIONS.findIndex((e) => e.id === experience);

  return (
    <div className="min-h-screen bg-[#0b1410] text-[#eef4f0] flex flex-col">
      {/* Top Progress Header */}
      <header className="sticky top-0 z-20 bg-[#0b1410]/90 backdrop-blur-md border-b border-[#1c2f25] px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => s - 1) : void handleSkipOnboarding())}
            className="w-10 h-10 rounded-xl bg-[#13221a] border border-[#22382c] flex items-center justify-center text-[#c7d6ce] hover:text-white transition-colors shrink-0 cursor-pointer"
            aria-label={step > 1 ? 'Previous step' : 'Skip onboarding'}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9db3a7]">
              <span>Step {step} of {TOTAL_STEPS}</span>
              <span className="tabular-nums font-semibold text-[#6ee7b7]">{progressPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#182c22] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#34d399] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSkipOnboarding()}
            className="text-xs font-semibold text-[#8ba396] hover:text-[#eef4f0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip
          </button>
        </div>
      </header>

      {/* Main Step Body */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div key={step} className="w-full max-w-2xl animate-page-enter space-y-7">
          {/* Screen 1: User Name */}
          {step === 1 && (
            <div className="text-center space-y-6">
              <div className="mx-auto w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden border-2 border-[#10b981]/40 shadow-[0_16px_45px_rgba(16,185,129,0.2)]">
                <img
                  src="/src/assets/images/chef_assistant_hero_1797613948479.jpg"
                  alt="Smart Meal friendly chef assistant"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Smart Meal Personal Chef</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  What should I call you?
                </h1>
                <p className="text-sm text-[#9db3a7] max-w-md mx-auto">
                  We will personalize your daily greeting, meal plans, and allergen-safe recommendations.
                </p>
              </div>
              <div className="max-w-sm mx-auto">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={60}
                  className="w-full px-5 py-4 rounded-2xl bg-[#13221a] border border-[#264234] text-center text-lg font-semibold text-white placeholder:text-[#657e71] focus:outline-none focus:ring-2 focus:ring-[#10b981]"
                />
              </div>
            </div>
          )}

          {/* Screen 2: Cooking Household */}
          {step === 2 && (
            <div className="space-y-7">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Household Sizing</p>
                <h1 className="font-display text-3xl font-bold text-white">
                  How many people are you cooking for?
                </h1>
              </div>

              <div className="rounded-3xl bg-[#111f18] border border-[#22382c] p-6 sm:p-8 space-y-6 text-center">
                <div className="mx-auto w-16 h-16 rounded-2xl bg-[#10b981]/15 text-[#34d399] flex items-center justify-center">
                  <Users className="w-8 h-8" />
                </div>
                <div>
                  <p className="font-display text-4xl font-extrabold text-white tabular-nums">
                    {householdSize} {householdSize === 1 ? 'person' : 'people'}
                  </p>
                  <p className="text-base font-semibold text-[#6ee7b7] mt-1">{householdLabel}</p>
                  <p className="text-sm text-[#9db3a7] mt-1">{householdDesc}</p>
                </div>

                <div className="space-y-2 pt-2">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={householdSize}
                    onChange={(e) => setHouseholdSize(Number(e.target.value))}
                    className="chef-slider"
                    aria-label="Household size slider"
                  />
                  <div className="flex justify-between text-[11px] text-[#7a9487] tabular-nums">
                    <span>1 Single</span>
                    <span>2 Couple</span>
                    <span>4 Family</span>
                    <span>6 Larger</span>
                    <span>10 Custom</span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {HOUSEHOLD_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setHouseholdSize(p.size)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        householdLabel === p.label || (p.size === 7 && householdSize >= 7)
                          ? 'bg-[#10b981] text-[#052e16]'
                          : 'bg-[#182c22] text-[#c7d6ce] hover:bg-[#1f382b]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Screen 3: Biggest Cooking Challenge */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Your Goals</p>
                <h1 className="font-display text-3xl font-bold text-white">
                  What&apos;s your biggest cooking challenge?
                </h1>
                <p className="text-sm text-[#9db3a7]">Select all that apply — we&apos;ll prioritize the right tools.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {CHALLENGE_OPTIONS.map((c) => {
                  const active = challenges.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleChallenge(c.id)}
                      className={`p-5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                        active
                          ? 'bg-[#10b981]/15 border-[#10b981] text-white'
                          : 'bg-[#111f18] border-[#22382c] text-[#c7d6ce] hover:border-[#2e523e]'
                      }`}
                    >
                      <div>
                        <p className="font-display text-base font-semibold">{c.label}</p>
                        <p className="text-xs text-[#9db3a7] mt-1">{c.description}</p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          active
                            ? 'bg-[#10b981] border-[#10b981] text-[#052e16]'
                            : 'border-[#335241]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 4: Cooking Confidence & Experience */}
          {step === 4 && (
            <div className="space-y-7">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Skill Level</p>
                <h1 className="font-display text-3xl font-bold text-white">
                  How confident do you feel in the kitchen?
                </h1>
              </div>

              <div className="rounded-3xl bg-[#111f18] border border-[#22382c] p-6 sm:p-8 space-y-6">
                <div className="text-center">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-[#10b981]/15 text-[#34d399] flex items-center justify-center mb-3">
                    <ChefHat className="w-7 h-7" />
                  </div>
                  <p className="font-display text-2xl font-bold text-white">
                    {EXPERIENCE_OPTIONS[expIdx]?.label}
                  </p>
                  <p className="text-sm text-[#9db3a7] mt-1 max-w-md mx-auto">
                    {EXPERIENCE_OPTIONS[expIdx]?.description}
                  </p>
                </div>

                <input
                  type="range"
                  min={0}
                  max={EXPERIENCE_OPTIONS.length - 1}
                  step={1}
                  value={expIdx >= 0 ? expIdx : 1}
                  onChange={(e) => setExperience(EXPERIENCE_OPTIONS[Number(e.target.value)].id)}
                  className="chef-slider"
                  aria-label="Cooking experience slider"
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {EXPERIENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setExperience(opt.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        experience === opt.id
                          ? 'bg-[#10b981] text-[#052e16]'
                          : 'bg-[#182c22] text-[#c7d6ce] hover:bg-[#1f382b]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Screen 5: Dietary Preferences Slider */}
          {step === 5 && (
            <div className="space-y-7">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Diet Style</p>
                <h1 className="font-display text-3xl font-bold text-white">
                  Plant Friend or Meat Lover?
                </h1>
              </div>

              <div className="rounded-3xl bg-[#111f18] border border-[#22382c] p-6 sm:p-8 space-y-6 text-center">
                <div
                  className="mx-auto w-20 h-20 rounded-full flex items-center justify-center transition-colors"
                  style={{ backgroundColor: `${dietaryInfo.color}22`, color: dietaryInfo.color }}
                >
                  {dietaryPref === 'vegan' || dietaryPref === 'vegetarian' ? (
                    <Leaf className="w-10 h-10" />
                  ) : dietaryPref === 'balanced' ? (
                    <UtensilsCrossed className="w-10 h-10" />
                  ) : (
                    <Flame className="w-10 h-10" />
                  )}
                </div>

                <div>
                  <p className="font-display text-2xl font-bold" style={{ color: dietaryInfo.color }}>
                    {dietaryInfo.label}
                  </p>
                  <p className="text-sm text-[#b4c7bc] mt-1.5 max-w-md mx-auto">
                    {dietaryInfo.description}
                  </p>
                </div>

                <input
                  type="range"
                  min={0}
                  max={DIETARY_OPTIONS.length - 1}
                  step={1}
                  value={dietIdx}
                  onChange={(e) => setDietIdx(Number(e.target.value))}
                  className="chef-slider"
                  aria-label="Dietary preference slider"
                />

                <div className="grid grid-cols-5 gap-1 text-[10px] sm:text-xs font-medium text-[#8ba396]">
                  {DIETARY_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDietIdx(idx)}
                      className={`py-1.5 rounded-lg transition-colors cursor-pointer truncate ${
                        dietIdx === idx ? 'text-white font-semibold bg-[#1a3326]' : 'hover:text-white'
                      }`}
                    >
                      {opt.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Screen 6: Food Allergies */}
          {step === 6 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#f87171]">Strict Safety Filter</p>
                <h1 className="font-display text-3xl font-bold text-white">
                  Any food allergies?
                </h1>
                <p className="text-sm text-[#9db3a7]">
                  Selected allergens are strictly excluded from recipe picks, Swipe, and AI meal plans.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setAllergies([])}
                className={`w-full p-4 rounded-2xl border flex items-center justify-between transition-colors cursor-pointer ${
                  allergies.length === 0
                    ? 'bg-[#10b981]/15 border-[#10b981] text-white'
                    : 'bg-[#111f18] border-[#22382c] text-[#c7d6ce]'
                }`}
              >
                <span className="font-semibold text-sm">No food allergies</span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                    allergies.length === 0 ? 'bg-[#10b981] border-[#10b981] text-[#052e16]' : 'border-[#335241]'
                  }`}
                >
                  {allergies.length === 0 && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ALLERGEN_OPTIONS.map((a) => {
                  const active = allergies.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAllergy(a.id)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                        active
                          ? 'bg-[#3b151a] border-[#ef4444] text-white'
                          : 'bg-[#111f18] border-[#22382c] text-[#c7d6ce] hover:border-[#375243]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                          style={{ backgroundColor: `${a.color}55` }}
                        >
                          <ShieldAlert className="w-4 h-4" />
                        </span>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-[#ef4444] text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{a.label}</p>
                        <p className="text-[11px] text-[#8ba396] leading-snug">{a.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 7: Kitchen Equipment */}
          {step === 7 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Appliance Match</p>
                <h1 className="font-display text-3xl font-bold text-white">
                  What&apos;s in your kitchen?
                </h1>
                <p className="text-sm text-[#9db3a7]">
                  We filter recipes to match the tools you own. Stovetop stays enabled as baseline.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {EQUIPMENT_OPTIONS.map((eq) => {
                  const active = equipment.includes(eq.id);
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => toggleEquipment(eq.id)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#10b981]/15 border-[#10b981] text-white'
                          : 'bg-[#111f18] border-[#22382c] text-[#c7d6ce] hover:border-[#325240]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-sm">{eq.label}</span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            active
                              ? 'bg-[#10b981] border-[#10b981] text-[#052e16]'
                              : 'border-[#355442]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8ba396]">
                        {eq.required ? 'Required baseline' : eq.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen 8: Onboarding Completion */}
          {step === 8 && (
            <div className="text-center space-y-6 rounded-3xl bg-[#111f18] border border-[#22382c] p-8 sm:p-10">
              <div className="mx-auto w-20 h-20 rounded-full bg-[#10b981]/20 text-[#34d399] flex items-center justify-center animate-welcome-pop">
                <CheckCircle2 className="w-11 h-11" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  Perfect! We&apos;re all set!
                </h1>
                <p className="text-base text-[#b4c7bc] max-w-md mx-auto">
                  {displayName || 'Chef'}, your personalized smart cooking kitchen is saved for{' '}
                  <span className="text-[#6ee7b7] font-semibold">{householdLabel}</span> ({dietaryInfo.label})
                  {allergies.length > 0
                    ? ` with ${allergies.length} allergen filter${allergies.length === 1 ? '' : 's'} strictly active.`
                    : '.'}
                </p>
              </div>
            </div>
          )}

          {/* Screen 9: AI Food & Produce Nutrition Scan Introduction */}
          {step === 9 && (
            <div className="space-y-6 text-center">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#34d399]">AI Nutrition Vision</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  AI Food &amp; Produce Analyzer
                </h1>
                <p className="text-sm text-[#9db3a7] max-w-md mx-auto">
                  Upload a photo of any food, vegetable, or fruit to analyze calories, carbs, fat, protein, and key vitamins &amp; minerals.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                {[
                  {
                    icon: Sparkles,
                    title: 'Upload Any Photo',
                    desc: 'Upload images of meals, vegetables, fruits, snacks, or drinks from your device.',
                  },
                  {
                    icon: Sparkles,
                    title: 'Full Macro Breakdown',
                    desc: 'Get AI-estimated calories, carbs, protein, fat, fiber, sugar, and sodium.',
                  },
                  {
                    icon: ShoppingBag,
                    title: 'Track Daily Intake',
                    desc: 'Save analyzed nutrition totals directly to your daily Diet Tracker.',
                  },
                ].map((item) => (
                  <div key={item.title} className="p-5 rounded-2xl bg-[#111f18] border border-[#22382c] space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#10b981]/15 text-[#34d399] flex items-center justify-center">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-[#9db3a7] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => void handleFinishToSnap()}
                  className="px-6 py-3.5 rounded-2xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Try AI Nutrition Scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(10)}
                  className="px-6 py-3.5 rounded-2xl bg-[#13221a] border border-[#264234] text-[#dce8e0] hover:bg-[#1b3025] font-semibold text-sm cursor-pointer"
                >
                  Skip for now
                </button>
              </div>
            </div>
          )}

          {/* Screen 10: Personalized Experience Benefits */}
          {step === 10 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-[#34d399]">Built for {displayName || 'You'}</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  Your Personalized Cooking Journey
                </h1>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Heart,
                    title: 'Relaxed Cooking Experience',
                    desc: `Step-by-step guidance calibrated to your ${EXPERIENCE_OPTIONS[expIdx]?.label.toLowerCase()} pace and ${householdLabel.toLowerCase()} portions.`,
                  },
                  {
                    icon: Clock,
                    title: 'Quick 20-Minute Meals',
                    desc: challenges.includes('no_time')
                      ? 'Prioritized at the top of your dashboard because time matters most to you.'
                      : 'Fast weeknight recipes always ready whenever your schedule gets busy.',
                  },
                  {
                    icon: Sparkles,
                    title: 'Personal AI Chef Assistant',
                    desc: `Every dish respects your ${dietaryInfo.label} preference${allergies.length ? ' and strictly excludes your selected allergens' : ''}.`,
                  },
                  {
                    icon: Leaf,
                    title: 'Cooking as Everyday Self-Care',
                    desc: 'Track nutrition macros, reduce food waste, and celebrate healthy streaks each week.',
                  },
                ].map((b) => (
                  <div key={b.title} className="p-5 rounded-2xl bg-[#111f18] border border-[#22382c] flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#10b981]/15 text-[#34d399] flex items-center justify-center shrink-0">
                      <b.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-white">{b.title}</h3>
                      <p className="text-xs text-[#9db3a7] mt-1 leading-relaxed">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Primary Footer Navigation CTA (Steps 1–8 and 10) */}
          {step !== 9 && (
            <div className="pt-2 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={step === 1}
                className="px-5 py-3 rounded-xl bg-[#13221a] border border-[#22382c] text-sm font-semibold text-[#c7d6ce] disabled:opacity-40 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving || (step === 1 && !displayName.trim())}
                className="flex-1 sm:flex-none sm:min-w-[200px] px-7 py-3.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{step === TOTAL_STEPS ? 'Enter My Kitchen' : 'Continue'}</span>
                {!saving && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
