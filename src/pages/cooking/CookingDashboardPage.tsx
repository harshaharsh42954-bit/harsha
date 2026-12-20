import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  ChevronRight,
  Flame,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../../auth/apiClient';
import {
  FloatingApple,
  FloatingAvocado,
  FloatingBroccoli,
  FloatingCarrot,
  FloatingProduceBackdrop,
} from '../../components/FloatingProduce';
import ScrollFloat from '../../components/ScrollFloat';
import { useAuth } from '../../context/AuthContext';
import { useCooking } from '../../context/CookingContext';
import type { PlatformPageId } from '../../types/cookingPlatform';
import type { DashboardSummary } from '../../types/smartMeal';

interface CookingDashboardPageProps {
  onNavigate: (page: PlatformPageId) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const CookingDashboardPage: React.FC<CookingDashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { profile } = useCooking();
  const [todaySummary, setTodaySummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const dashRes = await apiFetch(`/api/dashboard?date=${today}`);
      if (dashRes.ok) {
        const data = (await dashRes.json()) as DashboardSummary;
        setTodaySummary(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const displayName = profile?.displayName || user?.displayName || 'Friend';
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const totals = todaySummary?.totals || {
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    mealCount: 0,
  };

  const analysisTools: Array<{
    id: PlatformPageId;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    badge?: string;
  }> = [
    {
      id: 'ai-scan',
      title: 'AI Nutrition Scan',
      description:
        'Upload any food, vegetable, or fruit image to get AI-estimated calories, carbs, fat, protein, fiber, sugar & vitamins.',
      icon: Sparkles,
      accent: '#10b981',
      badge: 'AI Vision',
    },
    {
      id: 'ai-meal-planner',
      title: 'AI Meal Planner',
      description:
        'Generate personalized session-only meal plans and chat with FOODIX AI about swaps, diets, and allergies.',
      icon: Calendar,
      accent: '#34d399',
    },
    {
      id: 'diet-tracker',
      title: 'Daily Diet Tracker',
      description: 'Log breakfast, lunch, snacks, and dinner to track daily calorie and macro totals.',
      icon: Activity,
      accent: '#f59e0b',
    },
  ];

  return (
    <div className="relative">
      <FloatingProduceBackdrop />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 pb-24">
        {/* User Greeting Header */}
        <section className="animate-stagger-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-2xl object-cover border border-[#244032] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[#10b981]/20 border border-[#10b981]/40 text-[#6ee7b7] font-display font-bold text-lg flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div>
              <p className="text-xs font-medium text-[#8ba396] flex items-center gap-2 flex-wrap">
                <span>{todayLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#fbbf24] tabular-nums">
                  <Flame className="w-3.5 h-3.5" />
                  {profile?.cookingStreakWeeks || 1} wk streak
                </span>
                {user?.isGuest && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#fb923c]">Guest session</span>
                  </>
                )}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {getGreeting()}, {displayName}
              </h1>
            </div>
          </div>
        </section>

        {/* Primary AI Food & Produce Nutrition Scan Hero */}
        <section className="animate-stagger-2 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#13291f]/95 via-[#0f2018]/95 to-[#111f18]/95 backdrop-blur-sm border border-[#1f3d2e] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Decorative floating produce inside hero */}
          <FloatingApple className="pointer-events-none hidden sm:block absolute -top-3 right-56 w-12 h-12 opacity-40 animate-float-a" />
          <FloatingCarrot className="pointer-events-none hidden sm:block absolute -bottom-4 right-28 w-14 h-14 opacity-40 animate-float-c" />
          <FloatingBroccoli className="pointer-events-none hidden lg:block absolute top-4 right-6 w-11 h-11 opacity-35 animate-float-b" />
          <FloatingAvocado className="pointer-events-none sm:hidden absolute -bottom-3 -right-2 w-14 h-14 opacity-45 animate-float-a" />

          <div className="relative z-10 space-y-2.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#34d399] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              AI Food Nutrition Analyzer
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Upload any food, vegetable, or fruit image
            </h2>
            <p className="text-sm sm:text-base text-[#b7cbc0] leading-relaxed">
              Instantly estimate calories, carbohydrates, protein, fat, fiber, sugar, sodium, and
              key vitamins &amp; minerals using AI image analysis — then log straight to your daily tracker.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('ai-scan')}
              className="btn-spring inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] text-sm font-semibold whitespace-nowrap cursor-pointer shadow-[0_10px_24px_rgba(16,185,129,0.22)]"
            >
              <Upload className="w-4 h-4" />
              Upload Image to Analyze
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-meal-planner')}
              className="btn-spring inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#0d1712]/90 hover:bg-[#16291f] border border-[#244434] text-[#d1fae5] text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#6ee7b7]" />
              AI Meal Planner
            </button>
          </div>
        </section>

        {/* Active Allergen Reminder */}
        {profile && profile.allergies.length > 0 && (
          <div className="animate-stagger-2 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#14251d]/95 border border-[#1f3b2e] text-xs sm:text-sm text-[#c7d6ce]">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10b981] shrink-0" />
              Allergen awareness active for:{' '}
              <strong className="text-white">
                {profile.allergies.map((a) => a.replace(/_/g, ' ')).join(', ')}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('more')}
              className="text-[#6ee7b7] hover:underline font-semibold shrink-0 cursor-pointer"
            >
              Edit
            </button>
          </div>
        )}

        {/* Today's Nutrition Totals */}
        <section className="animate-stagger-3 rounded-3xl bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <ScrollFloat
                effect="float"
                splitBy="chars"
                fromColor="#6ee7b7"
                animationDuration={0.9}
                ease="back.out(1.7)"
                scrollStart="top bottom-=10px"
                scrollEnd="bottom center+=25%"
                stagger={0.02}
                distance={75}
                stretch={1.6}
                textClassName="font-display text-lg sm:text-xl font-bold text-white"
              >
                Today&apos;s Nutrition
              </ScrollFloat>
              <p className="text-xs text-[#8ba396] tabular-nums">
                {totals.mealCount} meal{totals.mealCount === 1 ? '' : 's'} logged today
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('diet-tracker')}
                className="text-xs font-semibold text-[#34d399] hover:text-[#6ee7b7] inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                Log Meal
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 rounded-2xl bg-[#0d1712] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              {[
                { label: 'Calories', value: totals.calories, unit: 'kcal', color: '#10b981' },
                { label: 'Carbohydrates', value: totals.carbohydrates, unit: 'g', color: '#fb923c' },
                { label: 'Protein', value: totals.protein, unit: 'g', color: '#38bdf8' },
                { label: 'Fat', value: totals.fat, unit: 'g', color: '#a78bfa' },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-2xl bg-[#0d1712]/90 border border-[#1c2f25] hover:border-[#2a4a3a] transition-all duration-200 hover:-translate-y-0.5 p-4 space-y-1.5"
                >
                  <p className="text-xs text-[#8ba396]">{m.label}</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {Math.round(m.value * 10) / 10}
                    <span className="text-xs font-normal ml-1" style={{ color: m.color }}>
                      {m.unit}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Core Food & Nutrition Analysis Tools */}
        <section className="animate-stagger-4 space-y-4">
          <div>
            <ScrollFloat
              effect="float"
              splitBy="chars"
              fromColor="#6ee7b7"
              animationDuration={0.95}
              ease="back.out(1.7)"
              scrollStart="top bottom-=10px"
              scrollEnd="bottom center+=20%"
              stagger={0.018}
              distance={80}
              stretch={1.65}
              textClassName="font-display text-lg sm:text-xl font-bold text-white"
            >
              Food &amp; Nutrition Analysis Tools
            </ScrollFloat>
            <p className="text-xs text-[#8ba396]">
              Focused on AI image nutrition analysis, meal planning, and daily intake tracking
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {analysisTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group text-left p-5 rounded-2xl bg-[#111f18]/92 backdrop-blur-sm border border-[#1f3328] hover:border-[#10b981]/60 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
                      style={{ backgroundColor: `${tool.accent}20`, color: tool.accent }}
                    >
                      <tool.icon className="w-5 h-5" />
                    </span>
                    {tool.badge && (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6ee7b7]">
                        {tool.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-white group-hover:text-[#6ee7b7] transition-colors">
                      {tool.title}
                    </h3>
                    <p className="text-xs text-[#8ba396] mt-1 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34d399]">
                  Open Tool
                  <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
