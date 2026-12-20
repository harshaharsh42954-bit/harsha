import { GoogleGenAI } from '@google/genai';
import type {
  AiFoodNutritionScanResult,
  AllergenId,
} from '../types/cookingPlatform';

const FALLBACK_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 22000,
    },
  });
}

async function createInteractionWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['interactions']['create']>[0], 'model' | 'stream'>
): Promise<{ output_text?: string | null }> {
  let lastError: unknown;
  for (const model of FALLBACK_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 22000);
      try {
        const res = await ai.interactions.create(
          { ...params, model, stream: false } as Parameters<GoogleGenAI['interactions']['create']>[0],
          { signal: controller.signal, timeout: 22000, maxRetries: 0 } as Parameters<
            GoogleGenAI['interactions']['create']
          >[1]
        );
        return res as { output_text?: string | null };
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.toLowerCase().includes('high demand') ||
        msg.toLowerCase().includes('overloaded') ||
        msg.toLowerCase().includes('timeout') ||
        msg.toLowerCase().includes('aborted');
      if (!retryable) throw err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('AI service temporarily unavailable.');
}

export function isGeminiConfigured(): boolean {
  return getGeminiClient() !== null;
}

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

function normalizeAllergens(input: unknown): AllergenId[] {
  if (!Array.isArray(input)) return [];
  return Array.from(
    new Set(
      input
        .map((v) => String(v).trim().toLowerCase() as AllergenId)
        .filter((v) => VALID_ALLERGENS.has(v))
    )
  );
}

function round1(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 10) / 10;
}

function roundInt(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n);
}

export async function analyzeFoodNutritionFromImage(
  imageBuffer: Buffer,
  mimeType: string
): Promise<Omit<AiFoodNutritionScanResult, 'aiUsed'>> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to enable live AI food nutrition analysis.'
    );
  }

  const normalizedMime =
    mimeType === 'image/png'
      ? 'image/png'
      : mimeType === 'image/webp'
      ? 'image/webp'
      : 'image/jpeg';

  const base64Data = imageBuffer.toString('base64');

  const interaction = await createInteractionWithFallback(ai, {
    system_instruction: `You are an expert registered nutritionist and computer-vision food analyst for SMART MEAL ANALYZER.
Analyze any uploaded image containing foods, fruits, vegetables, beverages, snacks, or complete meals.
STRICT RULES:
1. If the image does NOT clearly show edible food, vegetables, fruits, or beverages, set isFood=false, items=[], micronutrients=[], and set all numeric nutrition totals to 0.
2. Estimate realistic USDA-aligned nutrition values based ONLY on clearly visible items and reasonable portion sizes.
3. Never suggest cooking recipes or step-by-step instructions. Focus exclusively on food identification, calories, carbohydrates, protein, fat, fiber, sugar, saturated fat, sodium, vitamins/minerals, and concise nutritional insights.
4. Return ONLY qualitative confidence ("High", "Medium", or "Low") — never fabricate numeric confidence percentages.
5. Flag any likely major allergens strictly from: tree_nuts, peanuts, shellfish, dairy, eggs, soy, wheat_gluten, fish, sesame.
6. Ensure totalNutrition values approximately equal the sum of all items.`,
    input: [
      {
        type: 'image',
        mime_type: normalizedMime,
        data: base64Data,
      },
      {
        type: 'text',
        text: 'Identify every visible food, vegetable, fruit, snack, or drink in this image. Estimate realistic portion weight (grams), calories (kcal), carbohydrates (g), protein (g), fat (g), fiber (g), sugar (g), saturated fat (g), sodium (mg), notable vitamins & minerals, brief nutrition facts/insights, possible allergens, and an honest disclaimer. Do not include any cooking recipes.',
      },
    ],
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          isFood: { type: 'boolean' },
          summary: { type: 'string' },
          confidenceLabel: { type: 'string' },
          totalNutrition: {
            type: 'object',
            properties: {
              calories: { type: 'number' },
              carbohydratesG: { type: 'number' },
              proteinG: { type: 'number' },
              fatG: { type: 'number' },
              fiberG: { type: 'number' },
              sugarG: { type: 'number' },
              saturatedFatG: { type: 'number' },
              sodiumMg: { type: 'number' },
              estimatedWeightG: { type: 'number' },
            },
            required: [
              'calories',
              'carbohydratesG',
              'proteinG',
              'fatG',
              'fiberG',
              'sugarG',
              'saturatedFatG',
              'sodiumMg',
              'estimatedWeightG',
            ],
          },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                category: { type: 'string' },
                estimatedPortion: { type: 'string' },
                estimatedWeightG: { type: 'number' },
                calories: { type: 'number' },
                carbohydratesG: { type: 'number' },
                proteinG: { type: 'number' },
                fatG: { type: 'number' },
                fiberG: { type: 'number' },
                sugarG: { type: 'number' },
              },
              required: [
                'name',
                'category',
                'estimatedPortion',
                'estimatedWeightG',
                'calories',
                'carbohydratesG',
                'proteinG',
                'fatG',
                'fiberG',
                'sugarG',
              ],
            },
          },
          micronutrients: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                amount: { type: 'string' },
                benefit: { type: 'string' },
              },
              required: ['name', 'amount', 'benefit'],
            },
          },
          healthNotes: { type: 'array', items: { type: 'string' } },
          possibleAllergens: { type: 'array', items: { type: 'string' } },
          disclaimer: { type: 'string' },
        },
        required: [
          'isFood',
          'summary',
          'confidenceLabel',
          'totalNutrition',
          'items',
          'micronutrients',
          'healthNotes',
          'possibleAllergens',
          'disclaimer',
        ],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('The AI vision service returned an empty response. Please try another clear image.');
  }

  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  const isFood = Boolean(parsed.isFood);
  const confRaw = String(parsed.confidenceLabel || 'Medium').trim();
  const confidenceLabel: 'High' | 'Medium' | 'Low' =
    confRaw === 'High' || confRaw === 'Low' ? confRaw : 'Medium';

  const rawTotals = (parsed.totalNutrition || {}) as Record<string, unknown>;
  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  const rawMicros = Array.isArray(parsed.micronutrients) ? parsed.micronutrients : [];
  const rawNotes = Array.isArray(parsed.healthNotes) ? parsed.healthNotes : [];

  return {
    isFood,
    summary: String(
      parsed.summary ||
        (isFood
          ? 'Estimated nutrition breakdown for visible food items.'
          : 'No clear food, vegetable, fruit, or beverage detected in this image.')
    ).slice(0, 320),
    confidenceLabel,
    totalNutrition: isFood
      ? {
          calories: roundInt(rawTotals.calories),
          carbohydratesG: round1(rawTotals.carbohydratesG),
          proteinG: round1(rawTotals.proteinG),
          fatG: round1(rawTotals.fatG),
          fiberG: round1(rawTotals.fiberG),
          sugarG: round1(rawTotals.sugarG),
          saturatedFatG: round1(rawTotals.saturatedFatG),
          sodiumMg: roundInt(rawTotals.sodiumMg),
          estimatedWeightG: roundInt(rawTotals.estimatedWeightG),
        }
      : {
          calories: 0,
          carbohydratesG: 0,
          proteinG: 0,
          fatG: 0,
          fiberG: 0,
          sugarG: 0,
          saturatedFatG: 0,
          sodiumMg: 0,
          estimatedWeightG: 0,
        },
    items: isFood
      ? rawItems
          .map((item: Record<string, unknown>) => ({
            name: String(item.name || '').trim().slice(0, 80),
            category: String(item.category || 'Food').trim().slice(0, 40),
            estimatedPortion: String(item.estimatedPortion || '1 serving').trim().slice(0, 80),
            estimatedWeightG: roundInt(item.estimatedWeightG),
            calories: roundInt(item.calories),
            carbohydratesG: round1(item.carbohydratesG),
            proteinG: round1(item.proteinG),
            fatG: round1(item.fatG),
            fiberG: round1(item.fiberG),
            sugarG: round1(item.sugarG),
          }))
          .filter((i) => i.name.length > 0)
          .slice(0, 16)
      : [],
    micronutrients: isFood
      ? rawMicros
          .map((m: Record<string, unknown>) => ({
            name: String(m.name || '').trim().slice(0, 60),
            amount: String(m.amount || '').trim().slice(0, 40),
            benefit: String(m.benefit || '').trim().slice(0, 140),
          }))
          .filter((m) => m.name.length > 0)
          .slice(0, 10)
      : [],
    healthNotes: rawNotes
      .map((n) => String(n).trim().slice(0, 220))
      .filter(Boolean)
      .slice(0, 6),
    possibleAllergens: isFood ? normalizeAllergens(parsed.possibleAllergens) : [],
    disclaimer: String(
      parsed.disclaimer ||
        'Nutrition values are AI-based visual estimates derived from apparent portion sizes. Hidden oils, sauces, exact weights, and preparation methods can significantly change real totals.'
    ).slice(0, 320),
  };
}
