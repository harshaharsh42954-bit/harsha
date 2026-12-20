import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../auth/apiClient';
import { useAuth } from './AuthContext';
import { useCooking } from './CookingContext';
import {
  DEFAULT_PLANNER_PREFERENCES,
  computeDayApproxTotals,
  type GeneratedMealPlan,
  type MealPlannerPreferences,
  type MealPlannerStatusResponse,
  type PlannedMealItem,
  type PlannerChatMessage,
  type PlannerDietOption,
} from '../types/mealPlanner';

interface PersistedSessionState {
  preferences: MealPlannerPreferences;
  sessionPlans: GeneratedMealPlan[];
  activePlanId: string | null;
  chatMessages: PlannerChatMessage[];
  prefsCustomized: boolean;
}

interface MealPlannerContextValue {
  status: MealPlannerStatusResponse | null;
  preferences: MealPlannerPreferences;
  updatePreferences: (patch: Partial<MealPlannerPreferences>) => void;
  sessionPlans: GeneratedMealPlan[];
  activePlan: GeneratedMealPlan | null;
  selectPlan: (planId: string) => void;
  removePlan: (planId: string) => void;
  generating: boolean;
  generateError: string | null;
  clearGenerateError: () => void;
  generatePlan: (overridePrefs?: MealPlannerPreferences) => Promise<GeneratedMealPlan | null>;
  replacingMealId: string | null;
  replaceError: string | null;
  replaceMeal: (dayNumber: number, mealId: string, reason?: string) => Promise<boolean>;
  chatMessages: PlannerChatMessage[];
  chatLoading: boolean;
  chatError: string | null;
  clearChatError: () => void;
  sendChatMessage: (text: string) => Promise<boolean>;
  clearChat: () => void;
  resetSession: () => void;
  floatingOpen: boolean;
  setFloatingOpen: (open: boolean) => void;
  floatingExpanded: boolean;
  setFloatingExpanded: (expanded: boolean) => void;
}

const MealPlannerContext = createContext<MealPlannerContextValue | null>(null);

const STORAGE_PREFIX = 'sma_meal_planner_session_v1_';
const MAX_SESSION_PLANS = 6;
const MAX_CHAT_MESSAGES = 40;

function mapProfileDietToPlanner(diet?: string): PlannerDietOption {
  if (diet === 'vegan') return 'vegan';
  if (diet === 'vegetarian') return 'vegetarian';
  if (diet === 'carnivore_keto') return 'low_carb';
  if (diet === 'meat_focused') return 'high_protein';
  return 'balanced';
}

function summarizePlanForClientChat(plan: GeneratedMealPlan | null): string | undefined {
  if (!plan) return undefined;
  const lines = [
    `Title: ${plan.title} (${plan.durationDays} day(s), ${plan.mealsPerDay} meals/day, diet: ${plan.preferencesSnapshot.diet.replace(/_/g, ' ')})`,
  ];
  if (plan.preferencesSnapshot.allergies.length > 0) {
    lines.push(
      `Excluded allergens: ${plan.preferencesSnapshot.allergies.map((a) => a.replace(/_/g, ' ')).join(', ')}`
    );
  }
  for (const day of plan.days.slice(0, 7)) {
    const mealNames = day.meals
      .map((m) => `${m.slot}: ${m.name} (~${m.estimatedNutrition.calories} kcal)`)
      .join('; ');
    lines.push(`${day.label}: ${mealNames}`);
  }
  return lines.join('\n').slice(0, 1750);
}

function readSessionState(uid: string): PersistedSessionState | null {
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSessionState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      preferences: { ...DEFAULT_PLANNER_PREFERENCES, ...(parsed.preferences || {}) },
      sessionPlans: Array.isArray(parsed.sessionPlans) ? parsed.sessionPlans.slice(0, MAX_SESSION_PLANS) : [],
      activePlanId: typeof parsed.activePlanId === 'string' ? parsed.activePlanId : null,
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages.slice(-MAX_CHAT_MESSAGES) : [],
      prefsCustomized: Boolean(parsed.prefsCustomized),
    };
  } catch {
    return null;
  }
}

function writeSessionState(uid: string, state: PersistedSessionState): void {
  try {
    window.sessionStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function clearAllSessionStorageExcept(activeUid: string | null): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (!k || !k.startsWith(STORAGE_PREFIX)) continue;
      if (!activeUid || k !== `${STORAGE_PREFIX}${activeUid}`) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

function makeLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const MealPlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { profile } = useCooking();

  const [status, setStatus] = useState<MealPlannerStatusResponse | null>(null);
  const [preferences, setPreferences] = useState<MealPlannerPreferences>(DEFAULT_PLANNER_PREFERENCES);
  const [prefsCustomized, setPrefsCustomized] = useState(false);
  const [sessionPlans, setSessionPlans] = useState<GeneratedMealPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<PlannerChatMessage[]>([]);

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [replacingMealId, setReplacingMealId] = useState<string | null>(null);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [floatingOpen, setFloatingOpen] = useState(false);
  const [floatingExpanded, setFloatingExpanded] = useState(false);

  const hydratedUidRef = useRef<string | null>(null);

  // Hydrate or clear strictly when user changes
  useEffect(() => {
    const uid = user?.uid ?? null;
    if (!uid) {
      clearAllSessionStorageExcept(null);
      hydratedUidRef.current = null;
      setStatus(null);
      setPreferences(DEFAULT_PLANNER_PREFERENCES);
      setPrefsCustomized(false);
      setSessionPlans([]);
      setActivePlanId(null);
      setChatMessages([]);
      setGenerateError(null);
      setReplaceError(null);
      setChatError(null);
      setFloatingOpen(false);
      setFloatingExpanded(false);
      return;
    }

    if (hydratedUidRef.current === uid) return;
    clearAllSessionStorageExcept(uid);
    hydratedUidRef.current = uid;

    const stored = readSessionState(uid);
    if (stored) {
      setPreferences(stored.preferences);
      setSessionPlans(stored.sessionPlans);
      setActivePlanId(stored.activePlanId || stored.sessionPlans[0]?.planId || null);
      setChatMessages(stored.chatMessages);
      setPrefsCustomized(stored.prefsCustomized);
    } else {
      setPreferences(DEFAULT_PLANNER_PREFERENCES);
      setSessionPlans([]);
      setActivePlanId(null);
      setChatMessages([]);
      setPrefsCustomized(false);
    }

    // Fetch backend status once per session
    let cancelled = false;
    void (async () => {
      try {
        const res = await apiFetch('/api/meal-planner/status');
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as MealPlannerStatusResponse;
        if (!cancelled) setStatus(data);
      } catch {
        // Non-fatal; errors surface during user actions
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  // Read-only pre-fill from existing user profile before user edits preferences
  useEffect(() => {
    if (!user?.uid || !profile || prefsCustomized) return;
    setPreferences((prev) => ({
      ...prev,
      diet: mapProfileDietToPlanner(profile.dietaryPreference),
      allergies: Array.isArray(profile.allergies) ? [...profile.allergies] : [],
    }));
  }, [user?.uid, profile, prefsCustomized]);

  // Persist current session snapshot to sessionStorage (no DB history)
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || hydratedUidRef.current !== uid) return;
    writeSessionState(uid, {
      preferences,
      sessionPlans,
      activePlanId,
      chatMessages,
      prefsCustomized,
    });
  }, [user?.uid, preferences, sessionPlans, activePlanId, chatMessages, prefsCustomized]);

  const activePlan =
    sessionPlans.find((p) => p.planId === activePlanId) || sessionPlans[0] || null;

  const updatePreferences = useCallback((patch: Partial<MealPlannerPreferences>) => {
    setPrefsCustomized(true);
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const selectPlan = useCallback((planId: string) => {
    setActivePlanId(planId);
    setReplaceError(null);
  }, []);

  const removePlan = useCallback((planId: string) => {
    setSessionPlans((prev) => {
      const next = prev.filter((p) => p.planId !== planId);
      setActivePlanId((curr) => (curr === planId ? next[0]?.planId ?? null : curr));
      return next;
    });
  }, []);

  const generatePlan = useCallback(
    async (overridePrefs?: MealPlannerPreferences): Promise<GeneratedMealPlan | null> => {
      const payloadPrefs = overridePrefs ?? preferences;
      setGenerating(true);
      setGenerateError(null);
      setReplaceError(null);
      try {
        const res = await apiFetch('/api/meal-planner/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preferences: payloadPrefs }),
        });
        const data = (await res.json()) as { plan?: GeneratedMealPlan; error?: string };
        if (!res.ok || !data.plan) {
          setGenerateError(data.error || 'Could not generate a meal plan. Please try again.');
          return null;
        }
        const newPlan = data.plan;
        setSessionPlans((prev) => [newPlan, ...prev].slice(0, MAX_SESSION_PLANS));
        setActivePlanId(newPlan.planId);
        return newPlan;
      } catch {
        setGenerateError('Network error while generating your meal plan. Please retry.');
        return null;
      } finally {
        setGenerating(false);
      }
    },
    [preferences]
  );

  const replaceMeal = useCallback(
    async (dayNumber: number, mealId: string, reason?: string): Promise<boolean> => {
      if (!activePlan) return false;
      const targetDay = activePlan.days.find((d) => d.dayNumber === dayNumber);
      const targetMeal = targetDay?.meals.find((m) => m.id === mealId);
      if (!targetDay || !targetMeal) return false;

      const avoidMealNames = activePlan.days.flatMap((d) => d.meals.map((m) => m.name));
      setReplacingMealId(mealId);
      setReplaceError(null);

      try {
        const res = await apiFetch('/api/meal-planner/replace-meal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            preferences: activePlan.preferencesSnapshot,
            slot: targetMeal.slot,
            currentMealName: targetMeal.name,
            avoidMealNames,
            reason,
          }),
        });
        const data = (await res.json()) as { meal?: PlannedMealItem; error?: string };
        if (!res.ok || !data.meal) {
          setReplaceError(data.error || 'Could not replace that meal. Please try again.');
          return false;
        }

        const swappedMeal = data.meal;
        setSessionPlans((prev) =>
          prev.map((plan) => {
            if (plan.planId !== activePlan.planId) return plan;
            return {
              ...plan,
              days: plan.days.map((day) => {
                if (day.dayNumber !== dayNumber) return day;
                const nextMeals = day.meals.map((m) => (m.id === mealId ? swappedMeal : m));
                return {
                  ...day,
                  meals: nextMeals,
                  approxTotals: computeDayApproxTotals(nextMeals),
                };
              }),
            };
          })
        );
        return true;
      } catch {
        setReplaceError('Network error while swapping the meal. Please retry.');
        return false;
      } finally {
        setReplacingMealId(null);
      }
    },
    [activePlan]
  );

  const sendChatMessage = useCallback(
    async (text: string): Promise<boolean> => {
      const cleaned = text.trim();
      if (cleaned.length < 2 || chatLoading) return false;

      const userMsg: PlannerChatMessage = {
        id: makeLocalId(),
        role: 'user',
        content: cleaned,
        timestamp: new Date().toISOString(),
      };

      const historyPayload = chatMessages
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      setChatMessages((prev) => [...prev, userMsg].slice(-MAX_CHAT_MESSAGES));
      setChatLoading(true);
      setChatError(null);

      try {
        const res = await apiFetch('/api/meal-planner/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: cleaned,
            history: historyPayload,
            activePlanSummary: summarizePlanForClientChat(activePlan),
          }),
        });
        const data = (await res.json()) as {
          reply?: string;
          isRefusal?: boolean;
          suggestedFollowUps?: string[];
          error?: string;
        };

        if (!res.ok || !data.reply) {
          setChatError(data.error || 'The assistant could not respond. Please try again.');
          return false;
        }

        const assistantMsg: PlannerChatMessage = {
          id: makeLocalId(),
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
          isRefusal: Boolean(data.isRefusal),
          suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
            ? data.suggestedFollowUps
            : [],
        };

        setChatMessages((prev) => [...prev, assistantMsg].slice(-MAX_CHAT_MESSAGES));
        return true;
      } catch {
        setChatError('Connection error. Please check your connection and try again.');
        return false;
      } finally {
        setChatLoading(false);
      }
    },
    [chatLoading, chatMessages, activePlan]
  );

  const clearChat = useCallback(() => {
    setChatMessages([]);
    setChatError(null);
  }, []);

  const resetSession = useCallback(() => {
    const uid = user?.uid;
    if (uid) clearAllSessionStorageExcept(null);
    setPreferences({
      ...DEFAULT_PLANNER_PREFERENCES,
      diet: mapProfileDietToPlanner(profile?.dietaryPreference),
      allergies: Array.isArray(profile?.allergies) ? [...profile.allergies] : [],
    });
    setPrefsCustomized(false);
    setSessionPlans([]);
    setActivePlanId(null);
    setChatMessages([]);
    setGenerateError(null);
    setReplaceError(null);
    setChatError(null);
  }, [user?.uid, profile]);

  return (
    <MealPlannerContext.Provider
      value={{
        status,
        preferences,
        updatePreferences,
        sessionPlans,
        activePlan,
        selectPlan,
        removePlan,
        generating,
        generateError,
        clearGenerateError: () => setGenerateError(null),
        generatePlan,
        replacingMealId,
        replaceError,
        replaceMeal,
        chatMessages,
        chatLoading,
        chatError,
        clearChatError: () => setChatError(null),
        sendChatMessage,
        clearChat,
        resetSession,
        floatingOpen,
        setFloatingOpen,
        floatingExpanded,
        setFloatingExpanded,
      }}
    >
      {children}
    </MealPlannerContext.Provider>
  );
};

export function useMealPlanner(): MealPlannerContextValue {
  const ctx = useContext(MealPlannerContext);
  if (!ctx) {
    throw new Error('useMealPlanner must be used within a MealPlannerProvider');
  }
  return ctx;
}
