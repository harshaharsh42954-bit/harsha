import type { AllergenId } from './cookingPlatform';

export type PlannerDurationDays = 1 | 7;
export type PlannerMealsPerDay = 3 | 4 | 5;
export type PlannerMealSlot =
  | 'Breakfast'
  | 'Morning Snack'
  | 'Lunch'
  | 'Evening Snack'
  | 'Dinner';

export type PlannerDietOption =
  | 'balanced'
  | 'vegetarian'
  | 'vegan'
  | 'high_protein'
  | 'low_carb'
  | 'mediterranean'
  | 'gluten_free'
  | 'dairy_free';

export interface MealPlannerPreferences {
  durationDays: PlannerDurationDays;
  mealsPerDay: PlannerMealsPerDay;
  diet: PlannerDietOption;
  cuisine: string;
  allergies: AllergenId[];
  otherRestrictions: string;
  preferredFoods: string;
  avoidedFoods: string;
  availableIngredients: string;
  maxPrepMinutes: number | null;
  goalNote: string;
}

export interface EstimatedMealNutrition {
  calories: number;
  carbohydratesG: number;
  proteinG: number;
  fatG: number;
  isEstimate: true;
}

export interface PlannerIngredient {
  item: string;
  amount: string;
}

export interface PlannedMealItem {
  id: string;
  slot: PlannerMealSlot;
  name: string;
  description: string;
  prepTimeMin: number;
  cookTimeMin: number;
  dietTag: string;
  allergens: AllergenId[];
  ingredients: PlannerIngredient[];
  instructions: string[];
  estimatedNutrition: EstimatedMealNutrition;
}

export interface PlannerDayPlan {
  dayNumber: number;
  label: string;
  meals: PlannedMealItem[];
  approxTotals: EstimatedMealNutrition;
}

export interface GeneratedMealPlan {
  planId: string;
  title: string;
  summary: string;
  createdAt: string;
  durationDays: PlannerDurationDays;
  mealsPerDay: PlannerMealsPerDay;
  preferencesSnapshot: MealPlannerPreferences;
  days: PlannerDayPlan[];
  safetyNotes: string[];
  disclaimer: string;
  modelUsed?: string;
}

export interface PlannerChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isRefusal?: boolean;
  suggestedFollowUps?: string[];
}

export interface MealPlannerStatusResponse {
  configured: boolean;
  primaryModel: string;
  disclaimer: string;
}

export const PLANNER_DIET_OPTIONS: Array<{
  id: PlannerDietOption;
  label: string;
  hint: string;
}> = [
  { id: 'balanced', label: 'Balanced', hint: 'Whole grains, produce, and lean proteins' },
  { id: 'vegetarian', label: 'Vegetarian', hint: 'Plant-forward with dairy, eggs, or legumes' },
  { id: 'vegan', label: 'Vegan', hint: '100% plant-based meals only' },
  { id: 'high_protein', label: 'High Protein', hint: 'Protein-centered everyday meals' },
  { id: 'low_carb', label: 'Low Carb', hint: 'Reduced starches and added sugars' },
  { id: 'mediterranean', label: 'Mediterranean', hint: 'Olive oil, herbs, legumes, and produce' },
  { id: 'gluten_free', label: 'Gluten-Free', hint: 'Naturally gluten-free ingredients' },
  { id: 'dairy_free', label: 'Dairy-Free', hint: 'No milk, butter, cheese, or cream' },
];

export const PLANNER_SLOTS_BY_COUNT: Record<PlannerMealsPerDay, PlannerMealSlot[]> = {
  3: ['Breakfast', 'Lunch', 'Dinner'],
  4: ['Breakfast', 'Lunch', 'Evening Snack', 'Dinner'],
  5: ['Breakfast', 'Morning Snack', 'Lunch', 'Evening Snack', 'Dinner'],
};

export const CUISINE_SUGGESTIONS = [
  'Any / Mixed',
  'Indian',
  'Mediterranean',
  'Asian',
  'Mexican',
  'Italian',
  'Middle Eastern',
  'American Comfort',
];

export const DEFAULT_PLANNER_PREFERENCES: MealPlannerPreferences = {
  durationDays: 1,
  mealsPerDay: 3,
  diet: 'balanced',
  cuisine: 'Any / Mixed',
  allergies: [],
  otherRestrictions: '',
  preferredFoods: '',
  avoidedFoods: '',
  availableIngredients: '',
  maxPrepMinutes: 30,
  goalNote: '',
};

export const SUGGESTED_PLANNER_PROMPTS = [
  'Suggest 3 quick high-protein vegetarian breakfasts under 15 minutes.',
  'How can I swap rice for a higher-fiber side at dinner?',
  'Give me a balanced lunch idea using spinach, eggs, and tomatoes.',
  'Help me prep a simple Sunday grocery outline for this plan.',
];

export function computeDayApproxTotals(meals: PlannedMealItem[]): EstimatedMealNutrition {
  const sum = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + (meal.estimatedNutrition.calories || 0),
      carbohydratesG: acc.carbohydratesG + (meal.estimatedNutrition.carbohydratesG || 0),
      proteinG: acc.proteinG + (meal.estimatedNutrition.proteinG || 0),
      fatG: acc.fatG + (meal.estimatedNutrition.fatG || 0),
    }),
    { calories: 0, carbohydratesG: 0, proteinG: 0, fatG: 0 }
  );

  return {
    calories: Math.round(sum.calories),
    carbohydratesG: Math.round(sum.carbohydratesG * 10) / 10,
    proteinG: Math.round(sum.proteinG * 10) / 10,
    fatG: Math.round(sum.fatG * 10) / 10,
    isEstimate: true,
  };
}
