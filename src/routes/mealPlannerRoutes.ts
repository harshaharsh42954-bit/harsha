import express from 'express';
import {
  chatWithMealAssistant,
  generateMealPlan,
  getMealPlannerModelConfig,
  replacePlannedMeal,
} from '../ai/mealPlannerClient';
import { getUserProfile } from '../db/cookingDb';
import type { VerifiedSessionUser } from '../auth/tokenVerifier';
import type { AllergenId } from '../types/cookingPlatform';
import type {
  MealPlannerPreferences,
  PlannerDietOption,
  PlannerDurationDays,
  PlannerMealSlot,
  PlannerMealsPerDay,
} from '../types/mealPlanner';

interface AuthReq extends express.Request {
  sessionUser?: VerifiedSessionUser;
}

const VALID_DIETS = new Set<PlannerDietOption>([
  'balanced',
  'vegetarian',
  'vegan',
  'high_protein',
  'low_carb',
  'mediterranean',
  'gluten_free',
  'dairy_free',
]);

const VALID_ALLERGENS = new Set<AllergenId>([
  'tree_nuts',
  'peanuts',
  'shellfish',
  'dairy',
  'eggs',
  'soy',
  'wheat_gluten',
  'fish',
  'sesame',
]);

const VALID_SLOTS = new Set<PlannerMealSlot>([
  'Breakfast',
  'Morning Snack',
  'Lunch',
  'Evening Snack',
  'Dinner',
]);

// Sliding-window in-memory rate limiter keyed by user ID + bucket
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(
  userId: string,
  bucket: 'generate' | 'chat',
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const key = `${bucket}:${userId}`;
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Light periodic cleanup so memory stays bounded
  if (rateBuckets.size > 2000) {
    for (const [k, list] of rateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function cleanAllergens(input: unknown): AllergenId[] {
  if (!Array.isArray(input)) return [];
  return Array.from(
    new Set(
      input
        .map((v) => String(v || '').trim().toLowerCase() as AllergenId)
        .filter((v) => VALID_ALLERGENS.has(v))
    )
  );
}

function parsePreferences(raw: unknown): { prefs?: MealPlannerPreferences; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Meal preferences object is required.' };
  }
  const obj = raw as Record<string, unknown>;

  const durationNum = Number(obj.durationDays ?? 1);
  if (durationNum !== 1 && durationNum !== 7) {
    return { error: 'Plan duration must be 1 day or 7 days.' };
  }

  const mealsNum = Number(obj.mealsPerDay ?? 3);
  if (mealsNum !== 3 && mealsNum !== 4 && mealsNum !== 5) {
    return { error: 'Meals per day must be 3, 4, or 5.' };
  }

  const rawDiet = String(obj.diet || 'balanced').trim().toLowerCase() as PlannerDietOption;
  const diet: PlannerDietOption = VALID_DIETS.has(rawDiet) ? rawDiet : 'balanced';

  let maxPrepMinutes: number | null = null;
  if (obj.maxPrepMinutes !== null && obj.maxPrepMinutes !== undefined && obj.maxPrepMinutes !== '') {
    const prep = Number(obj.maxPrepMinutes);
    if (!Number.isFinite(prep) || prep < 5 || prep > 180) {
      return { error: 'Max prep time must be between 5 and 180 minutes.' };
    }
    maxPrepMinutes = Math.round(prep);
  }

  return {
    prefs: {
      durationDays: durationNum as PlannerDurationDays,
      mealsPerDay: mealsNum as PlannerMealsPerDay,
      diet,
      cuisine: cleanText(obj.cuisine, 60) || 'Any / Mixed',
      allergies: cleanAllergens(obj.allergies),
      otherRestrictions: cleanText(obj.otherRestrictions, 180),
      preferredFoods: cleanText(obj.preferredFoods, 240),
      avoidedFoods: cleanText(obj.avoidedFoods, 240),
      availableIngredients: cleanText(obj.availableIngredients, 300),
      maxPrepMinutes,
      goalNote: cleanText(obj.goalNote, 200),
    },
  };
}

function sendAiError(res: express.Response, err: unknown, fallbackMessage: string): void {
  const msg = err instanceof Error ? err.message : fallbackMessage;
  const lower = msg.toLowerCase();

  if (lower.includes('not configured') || lower.includes('my_gemini_api_key')) {
    res.status(503).json({
      error:
        'AI Meal Planner is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || msg.includes('403')) {
    res.status(502).json({
      error:
        'The Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (msg.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    res.status(429).json({
      error: 'The AI service is temporarily rate-limited. Please wait a moment and try again.',
    });
    return;
  }
  if (lower.includes('abort') || lower.includes('timeout')) {
    res.status(504).json({
      error: 'The AI request timed out. Try a shorter prompt or a 1-day plan and retry.',
    });
    return;
  }

  res.status(502).json({ error: msg || fallbackMessage });
}

export function createMealPlannerRouter(
  requireAuth: (req: AuthReq, res: express.Response, next: express.NextFunction) => Promise<void>
): express.Router {
  const router = express.Router();

  // Status endpoint (never leaks secrets)
  router.get('/meal-planner/status', requireAuth, (_req: AuthReq, res) => {
    const cfg = getMealPlannerModelConfig();
    res.json({
      configured: cfg.configured,
      primaryModel: cfg.primaryModel,
      disclaimer: cfg.disclaimer,
    });
  });

  // Generate 1-day or 7-day structured meal plan (session-only; nothing written to DB)
  router.post('/meal-planner/generate', requireAuth, async (req: AuthReq, res) => {
    const userId = req.sessionUser!.uid;
    const rl = checkRateLimit(userId, 'generate', 6, 60_000);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `Too many meal plan requests. Please wait ${rl.retryAfterSec}s before generating again.`,
      });
      return;
    }

    const { prefs, error } = parsePreferences(req.body?.preferences ?? req.body);
    if (error || !prefs) {
      res.status(400).json({ error: error || 'Invalid meal planner preferences.' });
      return;
    }

    try {
      const plan = await generateMealPlan(prefs);
      res.json({ plan });
    } catch (err) {
      sendAiError(res, err, 'Could not generate a meal plan right now. Please try again.');
    }
  });

  // Replace one single meal slot in an active plan
  router.post('/meal-planner/replace-meal', requireAuth, async (req: AuthReq, res) => {
    const userId = req.sessionUser!.uid;
    const rl = checkRateLimit(userId, 'generate', 8, 60_000);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `Please wait ${rl.retryAfterSec}s before swapping another meal.`,
      });
      return;
    }

    const { prefs, error } = parsePreferences(req.body?.preferences);
    if (error || !prefs) {
      res.status(400).json({ error: error || 'Valid plan preferences are required.' });
      return;
    }

    const rawSlot = cleanText(req.body?.slot, 30) as PlannerMealSlot;
    if (!VALID_SLOTS.has(rawSlot)) {
      res.status(400).json({ error: 'Please provide a valid meal slot.' });
      return;
    }

    const currentMealName = cleanText(req.body?.currentMealName, 100);
    if (!currentMealName) {
      res.status(400).json({ error: 'Current meal name is required.' });
      return;
    }

    const avoidMealNames = Array.isArray(req.body?.avoidMealNames)
      ? req.body.avoidMealNames.map((n: unknown) => cleanText(n, 90)).filter(Boolean).slice(0, 30)
      : [];
    const reason = cleanText(req.body?.reason, 180) || undefined;

    try {
      const result = await replacePlannedMeal({
        prefs,
        slot: rawSlot,
        currentMealName,
        avoidMealNames,
        reason,
      });
      res.json(result);
    } catch (err) {
      sendAiError(res, err, 'Could not replace that meal right now. Please try again.');
    }
  });

  // Conversational AI meal-planning chat (shared by dedicated page & floating assistant)
  router.post('/meal-planner/chat', requireAuth, async (req: AuthReq, res) => {
    const userId = req.sessionUser!.uid;
    const rl = checkRateLimit(userId, 'chat', 12, 60_000);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `You're sending messages quickly. Please wait ${rl.retryAfterSec}s and try again.`,
      });
      return;
    }

    const message = cleanText(req.body?.message, 1000);
    if (message.length < 2) {
      res.status(400).json({ error: 'Please enter a food or meal-planning question.' });
      return;
    }

    const rawHistory: unknown[] = Array.isArray(req.body?.history) ? req.body.history : [];
    const history = rawHistory
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'assistant') &&
          typeof (m as { content?: unknown }).content === 'string'
      )
      .map((m: { role: 'user' | 'assistant'; content: string }) => ({
        role: m.role,
        content: m.content.trim().slice(0, 1200),
      }))
      .filter((m: { role: 'user' | 'assistant'; content: string }) => m.content.length > 0)
      .slice(-10);

    const activePlanSummary = cleanText(req.body?.activePlanSummary, 1800) || undefined;

    // Read-only profile allergy lookup (never writes to DB)
    let profileAllergies: AllergenId[] = [];
    try {
      const profile = getUserProfile(userId);
      if (profile && Array.isArray(profile.allergies)) {
        profileAllergies = profile.allergies;
      }
    } catch {
      profileAllergies = [];
    }

    try {
      const result = await chatWithMealAssistant({
        message,
        history,
        activePlanSummary,
        profileAllergies,
      });
      res.json(result);
    } catch (err) {
      sendAiError(res, err, 'The AI assistant could not respond right now. Please try again.');
    }
  });

  return router;
}
