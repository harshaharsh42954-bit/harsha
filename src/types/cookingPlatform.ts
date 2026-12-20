export type PlatformPageId =
  | 'cooking-home'
  | 'ai-scan'
  | 'ai-meal-planner'
  | 'shopping-list'
  | 'more'
  | 'notifications'
  // Preserved original SMART MEAL modules
  | 'home'
  | 'about'
  | 'freshness-analysis'
  | 'label-scanner'
  | 'diet-tracker'
  | 'contact';

export type DietaryPreference =
  | 'vegan'
  | 'vegetarian'
  | 'balanced'
  | 'meat_focused'
  | 'carnivore_keto';

export type CookingExperience =
  | 'beginner'
  | 'casual'
  | 'confident'
  | 'advanced';

export type AllergenId =
  | 'tree_nuts'
  | 'peanuts'
  | 'shellfish'
  | 'dairy'
  | 'eggs'
  | 'soy'
  | 'wheat_gluten'
  | 'fish'
  | 'sesame';

export type EquipmentId =
  | 'stovetop'
  | 'oven'
  | 'microwave'
  | 'instant_pot'
  | 'air_fryer'
  | 'blender_mixer'
  | 'slow_cooker'
  | 'grill'
  | 'smoker';

export type ShoppingCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Dairy'
  | 'Meat'
  | 'Grains'
  | 'Spices'
  | 'Other';

export type PlanMealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';

export interface NotificationPrefs {
  mealReminders: boolean;
  prepReminders: boolean;
  shoppingReminders: boolean;
  weeklyPlanReminders: boolean;
  newRecipes: boolean;
  familyUpdates: boolean;
}

export interface PrivacyPrefs {
  shareProfileWithFamily: boolean;
  saveInteractionHistory: boolean;
}

export interface UserProfileData {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  householdSize: number;
  householdLabel: string;
  cookingChallenges: string[];
  cookingExperience: CookingExperience;
  dietaryPreference: DietaryPreference;
  allergies: AllergenId[];
  equipment: EquipmentId[];
  onboardingCompleted: boolean;
  cookingStreakWeeks: number;
  notificationPrefs: NotificationPrefs;
  privacyPrefs: PrivacyPrefs;
  updatedAt: string;
}

export interface RecipeIngredient {
  id?: number;
  ingredientName: string;
  quantity: string;
  unit: string;
  category: ShoppingCategory;
  allergens: AllergenId[];
}

export interface RecipeInstruction {
  stepNumber: number;
  instruction: string;
}

export interface RecipeRecord {
  recipeId: number;
  slug: string;
  title: string;
  description: string;
  cuisine: string;
  dietaryType: DietaryPreference;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prepTimeMin: number;
  cookTimeMin: number;
  totalTimeMin: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  servings: number;
  imageUrl: string;
  equipment: EquipmentId[];
  allergens: AllergenId[];
  tags: string[];
  collection: string;
  isAiGenerated: boolean;
  isFavorite?: boolean;
  matchScore?: number;
  matchReasons?: string[];
  ingredients: RecipeIngredient[];
  instructions: RecipeInstruction[];
}

export interface PlannedMealRecord {
  plannedId: number;
  planId: number;
  recipeId: number | null;
  recipeTitle: string;
  recipeImageUrl: string | null;
  date: string;
  mealType: PlanMealType;
  servings: number;
  calories: number;
  prepTimeMin: number;
  notes: string;
  allergens: AllergenId[];
}

export interface ShoppingListItem {
  itemId: number;
  listId: number;
  ingredientName: string;
  quantity: string;
  unit: string;
  category: ShoppingCategory;
  isPurchased: boolean;
  sourceRecipeId: number | null;
  createdAt: string;
}

export interface FamilyMember {
  id: number;
  groupId: number;
  userId: string;
  displayName: string;
  dietaryPreference: DietaryPreference;
  allergies: AllergenId[];
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface FamilyGroup {
  groupId: number;
  name: string;
  inviteCode: string;
  ownerUserId: string;
  createdAt: string;
  members: FamilyMember[];
  sharedRecipes: RecipeRecord[];
  combinedAllergens: AllergenId[];
}

export interface NotificationItem {
  notificationId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SubscriptionRecord {
  userId: string;
  planId: 'free' | 'plus_monthly' | 'plus_annual';
  status: 'active' | 'cancelled';
  paymentProvider: string;
  startedAt: string;
  renewedAt: string | null;
  cancelledAt: string | null;
}

export interface AiNutritionTotals {
  calories: number;
  carbohydratesG: number;
  proteinG: number;
  fatG: number;
  fiberG: number;
  sugarG: number;
  saturatedFatG: number;
  sodiumMg: number;
  estimatedWeightG: number;
}

export interface AiScannedFoodItem {
  name: string;
  category: string;
  estimatedPortion: string;
  estimatedWeightG: number;
  calories: number;
  carbohydratesG: number;
  proteinG: number;
  fatG: number;
  fiberG: number;
  sugarG: number;
}

export interface AiMicronutrientItem {
  name: string;
  amount: string;
  benefit: string;
}

export interface AiFoodNutritionScanResult {
  aiUsed: boolean;
  isFood: boolean;
  summary: string;
  confidenceLabel: 'High' | 'Medium' | 'Low';
  totalNutrition: AiNutritionTotals;
  items: AiScannedFoodItem[];
  micronutrients: AiMicronutrientItem[];
  healthNotes: string[];
  possibleAllergens: AllergenId[];
  disclaimer: string;
}

export const ALLERGEN_OPTIONS: Array<{
  id: AllergenId;
  label: string;
  description: string;
  color: string;
}> = [
  { id: 'tree_nuts', label: 'Tree Nuts', description: 'Almonds, walnuts, cashews', color: '#a16207' },
  { id: 'peanuts', label: 'Peanuts', description: 'Peanuts, peanut butter/oil', color: '#b45309' },
  { id: 'shellfish', label: 'Shellfish', description: 'Shrimp, crab, lobster', color: '#be123c' },
  { id: 'dairy', label: 'Dairy / Milk', description: 'Milk, cheese, butter, yogurt', color: '#0369a1' },
  { id: 'eggs', label: 'Eggs', description: 'Whole eggs, egg products', color: '#ca8a04' },
  { id: 'soy', label: 'Soy', description: 'Tofu, soy sauce, edamame', color: '#4d7c0f' },
  { id: 'wheat_gluten', label: 'Wheat / Gluten', description: 'Wheat flour, bread, pasta', color: '#9a3412' },
  { id: 'fish', label: 'Fish', description: 'Salmon, tuna, cod, fish sauce', color: '#0f766e' },
  { id: 'sesame', label: 'Sesame', description: 'Sesame seeds, tahini, oil', color: '#6d28d9' },
];

export const EQUIPMENT_OPTIONS: Array<{
  id: EquipmentId;
  label: string;
  required?: boolean;
  hint: string;
}> = [
  { id: 'stovetop', label: 'Stovetop', required: true, hint: 'Essential burners' },
  { id: 'oven', label: 'Oven', hint: 'Roasting & baking' },
  { id: 'microwave', label: 'Microwave', hint: 'Quick steam & reheat' },
  { id: 'instant_pot', label: 'Instant Pot', hint: 'Pressure cooking' },
  { id: 'air_fryer', label: 'Air Fryer', hint: 'Crispy low-oil meals' },
  { id: 'blender_mixer', label: 'Blender / Mixer', hint: 'Sauces & smoothies' },
  { id: 'slow_cooker', label: 'Slow Cooker', hint: 'Hands-off simmering' },
  { id: 'grill', label: 'Grill', hint: 'Charred & smoky' },
  { id: 'smoker', label: 'Smoker', hint: 'Low & slow flavor' },
];

export const DIETARY_OPTIONS: Array<{
  id: DietaryPreference;
  label: string;
  color: string;
  description: string;
}> = [
  {
    id: 'vegan',
    label: 'Vegan',
    color: '#10b981',
    description: '100% plant-based recipes with zero meat, dairy, eggs, or animal products.',
  },
  {
    id: 'vegetarian',
    label: 'Vegetarian',
    color: '#34d399',
    description: 'Rich plant-forward meals welcoming dairy, paneer, legumes, and whole grains.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    color: '#38bdf8',
    description: 'Flexible mix of vegetables, whole grains, lean proteins, and fresh herbs.',
  },
  {
    id: 'meat_focused',
    label: 'Meat-focused',
    color: '#fb923c',
    description: 'Protein-first dinners starring poultry, seafood, and hearty savory plates.',
  },
  {
    id: 'carnivore_keto',
    label: 'Carnivore / Keto',
    color: '#f43f5e',
    description: 'Very low-carb, high-protein and healthy-fat recipes with minimal grains.',
  },
];

export const CHALLENGE_OPTIONS = [
  { id: 'no_time', label: 'Tracking Daily Macros', description: 'Quick calorie, carb, fat & protein estimates' },
  { id: 'no_ideas', label: 'Portion Estimation', description: 'Upload meal photos for serving size insights' },
  { id: 'grocery_shopping', label: 'Reading Food Labels', description: 'Parse packaged nutrition labels via OCR' },
  { id: 'weekly_planning', label: 'Checking Freshness', description: 'Visual surface cues for produce & food' },
  { id: 'wasting_food', label: 'Nutrition Awareness', description: 'Understand fruits, vegetables & daily intake' },
];

export const EXPERIENCE_OPTIONS: Array<{
  id: CookingExperience;
  label: string;
  description: string;
}> = [
  {
    id: 'beginner',
    label: 'Beginner',
    description: 'New to cooking — simple steps, clear timings, and forgiving techniques.',
  },
  {
    id: 'casual',
    label: 'Casual Cook',
    description: 'Comfortable with everyday staples like rice, eggs, stir-fries, and pasta.',
  },
  {
    id: 'confident',
    label: 'Confident Home Chef',
    description: 'Enjoy balancing spices, multi-pan meals, and trying global cuisines.',
  },
  {
    id: 'advanced',
    label: 'Culinary Enthusiast',
    description: 'Love ambitious techniques, custom marinades, and holiday showpieces.',
  },
];
