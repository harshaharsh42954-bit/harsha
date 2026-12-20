import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  Check,
  HelpCircle,
  Loader2,
  LogOut,
  RotateCcw,
  Save,
  Send,
  Shield,
  Sliders,
} from 'lucide-react';
import { apiFetch } from '../../auth/apiClient';
import ScrollFloat from '../../components/ScrollFloat';
import { useAuth } from '../../context/AuthContext';
import { useCooking } from '../../context/CookingContext';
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
  type PlatformPageId,
} from '../../types/cookingPlatform';

interface MoreSettingsPageProps {
  onNavigate: (page: PlatformPageId) => void;
  onReplayOnboarding: () => void;
}

const FAQS = [
  {
    q: 'How does the AI Food & Produce Nutrition Scan work?',
    a: 'Upload an image of any food, vegetable, fruit, snack, or drink. Our server-side AI vision model identifies visible items and estimates calories, carbohydrates, protein, fat, fiber, sugar, sodium, and key vitamins & minerals.',
  },
  {
    q: 'Are photo nutrition values exact?',
    a: 'No — photo-based estimates are approximate. Hidden oils, sauces, exact weights, and preparation methods can affect real nutritional totals.',
  },
  {
    q: 'Where are my SMART MEAL Analyzer tools?',
    a: 'AI Nutrition Scan, AI Meal Planner, and Diet Tracker are directly available in the navigation and dashboard.',
  },
];

const GUIDES = [
  {
    title: 'Clear Photos Give Better Estimates',
    body: 'Upload well-lit, top-down or angled images where individual foods, fruits, or vegetables are separated and clearly visible.',
  },
  {
    title: 'Label Reading for Hidden Allergens',
    body: 'Always verify packaged sauces, snacks, and beverages for soy, wheat gluten, sesame, or dairy derivatives using the OCR Label Scanner.',
  },
];

export const MoreSettingsPage: React.FC<MoreSettingsPageProps> = ({
  onNavigate,
  onReplayOnboarding,
}) => {
  const { user, logout } = useAuth();
  const { profile, saveProfile, showToast, unreadNotifications } = useCooking();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || 'Chef');
  const [householdSize, setHouseholdSize] = useState(profile?.householdSize || 2);
  const [diet, setDiet] = useState<DietaryPreference>(profile?.dietaryPreference || 'balanced');
  const [experience, setExperience] = useState<CookingExperience>(
    profile?.cookingExperience || 'casual'
  );
  const [challenges, setChallenges] = useState<string[]>(profile?.cookingChallenges || []);
  const [allergies, setAllergies] = useState<AllergenId[]>(profile?.allergies || []);
  const [equipment, setEquipment] = useState<EquipmentId[]>(
    profile?.equipment?.length ? profile.equipment : ['stovetop']
  );
  const [notifPrefs, setNotifPrefs] = useState(
    profile?.notificationPrefs || {
      mealReminders: true,
      prepReminders: true,
      shoppingReminders: true,
      weeklyPlanReminders: true,
      newRecipes: true,
      familyUpdates: true,
    }
  );
  const [privacyPrefs, setPrivacyPrefs] = useState(
    profile?.privacyPrefs || {
      shareProfileWithFamily: true,
      saveInteractionHistory: true,
    }
  );
  const [saving, setSaving] = useState(false);

  const [feedbackType, setFeedbackType] = useState<'feedback' | 'issue'>('feedback');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);

  const householdLabel =
    householdSize === 1
      ? 'Single'
      : householdSize === 2
      ? 'Couple'
      : householdSize <= 4
      ? 'Small family'
      : householdSize <= 6
      ? 'Larger family'
      : 'Custom household';

  const toggleItem = <T extends string>(list: T[], val: T, setter: (v: T[]) => void) => {
    setter(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await saveProfile({
        displayName: displayName.trim() || 'Chef',
        householdSize,
        householdLabel,
        dietaryPreference: diet,
        cookingExperience: experience,
        cookingChallenges: challenges,
        allergies,
        equipment: equipment.includes('stovetop') ? equipment : ['stovetop', ...equipment],
        notificationPrefs: notifPrefs,
        privacyPrefs,
      });
      if (updated) {
        showToast('Preferences saved & recommendations updated');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingFeedback(true);
    try {
      const res = await apiFetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: feedbackType, subject, message }),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast(d.error || 'Could not submit message.', 'error');
        return;
      }
      setSubject('');
      setMessage('');
      showToast('Thank you! Your message has been recorded.');
    } finally {
      setSendingFeedback(false);
    }
  };

  const dietIdx = Math.max(0, DIETARY_OPTIONS.findIndex((d) => d.id === diet));
  const activeDietMeta = DIETARY_OPTIONS[dietIdx] || DIETARY_OPTIONS[2];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34d399]">
            <Sliders className="w-4 h-4" />
            Settings & Tools
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef4f0] mt-1">
            More
          </h1>
          <p className="text-sm text-[#8ba396] mt-1">
            Signed in as {user?.email || (user?.isGuest ? 'Guest session' : user?.displayName)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15251d] hover:bg-[#1e3529] border border-[#233b2e] text-xs font-semibold text-[#dcfce7] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay Onboarding
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#271516] hover:bg-[#3f1d20] border border-[#5b2427] text-xs font-semibold text-[#fca5a5] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Quick Destinations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('ai-meal-planner')}
          className="rounded-2xl bg-[#111f18] hover:bg-[#15271e] border border-[#1f3328] p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#163024] text-[#6ee7b7] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-[#eef4f0]">AI Meal Planner</p>
            <p className="text-xs text-[#8ba396]">Session plans & chat</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('notifications')}
          className="rounded-2xl bg-[#111f18] hover:bg-[#15271e] border border-[#1f3328] p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#163024] text-[#34d399] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-[#eef4f0]">Notifications</p>
            <p className="text-xs text-[#8ba396] tabular-nums">{unreadNotifications} unread</p>
          </div>
        </button>
      </div>

      {/* Profile & Preferences Editor */}
      <section className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-6">
        <div className="flex items-center justify-between border-b border-[#1c3025] pb-3">
          <ScrollFloat
            effect="float"
            splitBy="words"
            fromColor="#6ee7b7"
            scrollStart="top bottom+=5%"
            scrollEnd="bottom center+=20%"
            stagger={0.035}
            distance={65}
            stretch={1.45}
            textClassName="font-display text-lg font-semibold text-[#eef4f0]"
          >
            Profile &amp; Cooking Preferences
          </ScrollFloat>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052e16] text-sm font-semibold cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#a5bbb0] mb-1.5">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl bg-[#0b1410] border border-[#233b2e] px-3.5 py-2.5 text-sm text-[#eef4f0]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#a5bbb0] mb-1.5 tabular-nums">
              Household Size: {householdSize} ({householdLabel})
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={householdSize}
              onChange={(e) => setHouseholdSize(Number(e.target.value))}
              className="chef-slider w-full mt-2"
            />
          </div>
        </div>

        {/* Dietary Preference */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#a5bbb0]">Dietary Preference</label>
            <span className="text-xs font-semibold" style={{ color: activeDietMeta.color }}>
              {activeDietMeta.label}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={DIETARY_OPTIONS.length - 1}
            value={dietIdx}
            onChange={(e) => setDiet(DIETARY_OPTIONS[Number(e.target.value)].id)}
            className="chef-slider w-full"
          />
          <p className="text-xs text-[#8ba396]">{activeDietMeta.description}</p>
        </div>

        {/* Experience */}
        <div>
          <label className="block text-xs font-medium text-[#a5bbb0] mb-2">
            Cooking Experience
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {EXPERIENCE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setExperience(opt.id)}
                className={`rounded-xl px-3 py-2.5 border text-left text-xs font-semibold transition-colors cursor-pointer ${
                  experience === opt.id
                    ? 'bg-[#10b981]/20 border-[#10b981] text-[#d1fae5]'
                    : 'bg-[#0b1410] border-[#1f3328] text-[#a5bbb0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Challenges */}
        <div>
          <label className="block text-xs font-medium text-[#a5bbb0] mb-2">
            Cooking Challenges
          </label>
          <div className="flex flex-wrap gap-2">
            {CHALLENGE_OPTIONS.map((c) => {
              const active = challenges.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleItem(challenges, c.id, setChallenges)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    active
                      ? 'bg-[#10b981]/20 border-[#10b981] text-[#d1fae5]'
                      : 'bg-[#0b1410] border-[#1f3328] text-[#8ba396]'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Allergies (Strict Exclusions) */}
        <div>
          <label className="block text-xs font-medium text-[#a5bbb0] mb-2">
            Food Allergies (Strictly excluded from recipes & plans)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {ALLERGEN_OPTIONS.map((a) => {
              const active = allergies.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleItem(allergies, a.id, setAllergies)}
                  className={`rounded-xl px-3 py-2 border text-xs font-medium text-left flex items-center justify-between gap-1 cursor-pointer ${
                    active
                      ? 'bg-[#3b1b1d] border-[#ef4444] text-[#fecaca]'
                      : 'bg-[#0b1410] border-[#1f3328] text-[#a5bbb0]'
                  }`}
                >
                  <span className="truncate">{a.label}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Kitchen Equipment */}
        <div>
          <label className="block text-xs font-medium text-[#a5bbb0] mb-2">
            Kitchen Equipment
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {EQUIPMENT_OPTIONS.map((eq) => {
              const active = eq.required || equipment.includes(eq.id);
              return (
                <button
                  key={eq.id}
                  type="button"
                  disabled={eq.required}
                  onClick={() => !eq.required && toggleItem(equipment, eq.id, setEquipment)}
                  className={`rounded-xl px-3 py-2 border text-xs font-medium text-left flex items-center justify-between gap-1 ${
                    active
                      ? 'bg-[#10b981]/20 border-[#10b981] text-[#d1fae5]'
                      : 'bg-[#0b1410] border-[#1f3328] text-[#8ba396]'
                  } ${eq.required ? 'cursor-default opacity-90' : 'cursor-pointer'}`}
                >
                  <span className="truncate">{eq.label}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notification & Privacy Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#eef4f0] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#34d399]" />
            Notification Preferences
          </h2>
          {(
            [
              ['mealReminders', 'Meal reminders'],
              ['prepReminders', 'Prep reminders'],
              ['shoppingReminders', 'Shopping list updates'],
              ['weeklyPlanReminders', 'Weekly meal plan suggestions'],
              ['newRecipes', 'New recipe recommendations'],
              ['familyUpdates', 'Family group updates'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between text-sm text-[#c2d4ca] cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(notifPrefs[key])}
                onChange={(e) => setNotifPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                className="accent-[#10b981] w-4 h-4"
              />
            </label>
          ))}
        </section>

        <section className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#eef4f0] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#34d399]" />
            Privacy Settings
          </h2>
          <label className="flex items-center justify-between text-sm text-[#c2d4ca] cursor-pointer">
            <span>Share dietary & allergy profile with Family</span>
            <input
              type="checkbox"
              checked={privacyPrefs.shareProfileWithFamily}
              onChange={(e) =>
                setPrivacyPrefs((p) => ({ ...p, shareProfileWithFamily: e.target.checked }))
              }
              className="accent-[#10b981] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-[#c2d4ca] cursor-pointer">
            <span>Use likes/skips to improve recommendations</span>
            <input
              type="checkbox"
              checked={privacyPrefs.saveInteractionHistory}
              onChange={(e) =>
                setPrivacyPrefs((p) => ({ ...p, saveInteractionHistory: e.target.checked }))
              }
              className="accent-[#10b981] w-4 h-4"
            />
          </label>
          <p className="text-xs text-[#6f8679] pt-2">
            All account data is stored privately under your authenticated profile. Remember to tap “Save Changes” above after toggling preferences.
          </p>
        </section>
      </div>

      {/* Help Center, Cooking Guides & Feedback Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#eef4f0] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#34d399]" />
            Help Center & Cooking Guides
          </h2>
          <div className="space-y-3">
            {FAQS.map((f) => (
              <div key={f.q} className="rounded-xl bg-[#0d1913] border border-[#1c3025] p-3">
                <p className="text-sm font-semibold text-[#eef4f0]">{f.q}</p>
                <p className="text-xs text-[#8ba396] mt-1">{f.a}</p>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#1c3025] space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6ee7b7] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Quick Cooking Guides
            </p>
            {GUIDES.map((g) => (
              <div key={g.title} className="text-xs text-[#a5bbb0]">
                <span className="font-semibold text-[#eef4f0]">{g.title}: </span>
                {g.body}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-5">
          <h2 className="font-display text-base font-semibold text-[#eef4f0] mb-3">
            Report an Issue or Share Feedback
          </h2>
          <form onSubmit={handleSendFeedback} className="space-y-3">
            <div className="flex gap-2">
              {(['feedback', 'issue'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFeedbackType(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    feedbackType === t
                      ? 'bg-[#10b981] text-[#052e16]'
                      : 'bg-[#0b1410] border border-[#233b2e] text-[#a5bbb0]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="w-full rounded-xl bg-[#0b1410] border border-[#233b2e] px-3.5 py-2.5 text-sm text-[#eef4f0]"
            />
            <textarea
              required
              minLength={10}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your feedback or issue..."
              className="w-full rounded-xl bg-[#0b1410] border border-[#233b2e] px-3.5 py-2.5 text-sm text-[#eef4f0] resize-none"
            />
            <button
              type="submit"
              disabled={sendingFeedback}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] text-sm font-semibold cursor-pointer"
            >
              {sendingFeedback ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Submit
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
