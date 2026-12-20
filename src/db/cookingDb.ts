import crypto from 'crypto';
import Database from 'better-sqlite3';
import path from 'path';
import type {
  AllergenId,
  CookingExperience,
  DietaryPreference,
  EquipmentId,
  FamilyGroup,
  FamilyMember,
  NotificationItem,
  NotificationPrefs,
  PlanMealType,
  PlannedMealRecord,
  PrivacyPrefs,
  RecipeIngredient,
  RecipeRecord,
  ShoppingCategory,
  ShoppingListItem,
  SubscriptionRecord,
  UserProfileData,
} from '../types/cookingPlatform';

const DB_PATH = path.resolve(process.cwd(), 'smart_meal.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  mealReminders: true,
  prepReminders: true,
  shoppingReminders: true,
  weeklyPlanReminders: true,
  newRecipes: true,
  familyUpdates: true,
};

const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  shareProfileWithFamily: true,
  saveInteractionHistory: true,
};

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function initializeCookingPlatformDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL DEFAULT 'Chef',
      avatar_url TEXT,
      household_size INTEGER NOT NULL DEFAULT 2,
      household_label TEXT NOT NULL DEFAULT 'Couple',
      cooking_challenges TEXT NOT NULL DEFAULT '[]',
      cooking_experience TEXT NOT NULL DEFAULT 'casual',
      dietary_preference TEXT NOT NULL DEFAULT 'balanced',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      cooking_streak_weeks INTEGER NOT NULL DEFAULT 1,
      notification_prefs TEXT NOT NULL DEFAULT '{}',
      privacy_prefs TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_allergies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      allergen TEXT NOT NULL,
      UNIQUE(user_id, allergen)
    );

    CREATE TABLE IF NOT EXISTS user_equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      equipment TEXT NOT NULL,
      UNIQUE(user_id, equipment)
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      ingredient_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      allergens TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS recipes (
      recipe_id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      dietary_type TEXT NOT NULL,
      difficulty TEXT NOT NULL CHECK(difficulty IN ('Easy', 'Medium', 'Hard')),
      prep_time_min INTEGER NOT NULL,
      cook_time_min INTEGER NOT NULL,
      total_time_min INTEGER NOT NULL,
      calories INTEGER NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      fiber REAL NOT NULL DEFAULT 0,
      servings INTEGER NOT NULL DEFAULT 2,
      image_url TEXT NOT NULL,
      equipment TEXT NOT NULL DEFAULT '["stovetop"]',
      allergens TEXT NOT NULL DEFAULT '[]',
      tags TEXT NOT NULL DEFAULT '[]',
      collection TEXT NOT NULL DEFAULT 'Popular',
      created_by_user_id TEXT,
      is_ai_generated INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipe_id INTEGER NOT NULL,
      ingredient_name TEXT NOT NULL,
      quantity TEXT NOT NULL,
      unit TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Other',
      allergens TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recipe_instructions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipe_id INTEGER NOT NULL,
      step_number INTEGER NOT NULL,
      instruction TEXT NOT NULL,
      FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL,
      recipe_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, recipe_id),
      FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS meal_plans (
      plan_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      week_start TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS planned_meals (
      planned_id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      recipe_id INTEGER,
      custom_title TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      meal_type TEXT NOT NULL CHECK(meal_type IN ('Breakfast', 'Lunch', 'Dinner', 'Snacks')),
      servings INTEGER NOT NULL DEFAULT 2,
      calories INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (plan_id) REFERENCES meal_plans(plan_id) ON DELETE CASCADE,
      FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS shopping_lists (
      list_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      family_group_id INTEGER,
      name TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shopping_list_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      list_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      ingredient_name TEXT NOT NULL,
      quantity TEXT NOT NULL DEFAULT '1',
      unit TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Other',
      is_purchased INTEGER NOT NULL DEFAULT 0,
      source_recipe_id INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (list_id) REFERENCES shopping_lists(list_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS family_groups (
      group_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      invite_code TEXT UNIQUE NOT NULL,
      owner_user_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS family_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      dietary_preference TEXT NOT NULL DEFAULT 'balanced',
      allergies TEXT NOT NULL DEFAULT '[]',
      role TEXT NOT NULL DEFAULT 'member',
      joined_at TEXT NOT NULL,
      UNIQUE(group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES family_groups(group_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS family_shared_recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      recipe_id INTEGER NOT NULL,
      shared_by_user_id TEXT NOT NULL,
      shared_at TEXT NOT NULL,
      UNIQUE(group_id, recipe_id),
      FOREIGN KEY (group_id) REFERENCES family_groups(group_id) ON DELETE CASCADE,
      FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_interactions (
      interaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      recipe_id INTEGER NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('view', 'like', 'skip', 'plan', 'cook')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subscription_records (
      user_id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL DEFAULT 'free' CHECK(plan_id IN ('free', 'plus_monthly', 'plus_annual')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'cancelled')),
      payment_provider TEXT NOT NULL DEFAULT 'none',
      started_at TEXT NOT NULL,
      renewed_at TEXT,
      cancelled_at TEXT
    );

    CREATE TABLE IF NOT EXISTS support_feedback (
      feedback_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('issue', 'feedback')),
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  seedRecipesIfEmpty();
}

interface SeedRecipeInput {
  slug: string;
  title: string;
  description: string;
  cuisine: string;
  dietaryType: DietaryPreference;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prepTimeMin: number;
  cookTimeMin: number;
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
  ingredients: RecipeIngredient[];
  instructions: string[];
}

function seedRecipesIfEmpty(): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM recipes').get() as { c: number }).c;
  if (count >= 12) return;

  const catalog: SeedRecipeInput[] = [
    {
      slug: 'emerald-chickpea-quinoa-bowl',
      title: 'Emerald Chickpea & Avocado Bowl',
      description: 'Crispy spiced chickpeas over warm quinoa, roasted sweet potato, baby spinach, and bright herb dressing.',
      cuisine: 'Mediterranean',
      dietaryType: 'vegan',
      difficulty: 'Easy',
      prepTimeMin: 10,
      cookTimeMin: 15,
      calories: 480,
      protein: 16,
      carbs: 58,
      fat: 20,
      fiber: 13,
      servings: 2,
      imageUrl: '/src/assets/images/recipe_emerald_bowl_1797613947635.jpg',
      equipment: ['stovetop', 'oven'],
      allergens: [],
      tags: ['high-fiber', 'gluten-free', 'plant-based', 'meal-prep'],
      collection: 'Daily Picks',
      ingredients: [
        { ingredientName: 'Cooked Quinoa', quantity: '2', unit: 'cups', category: 'Grains', allergens: [] },
        { ingredientName: 'Chickpeas', quantity: '1', unit: 'can', category: 'Grains', allergens: [] },
        { ingredientName: 'Sweet Potato', quantity: '1', unit: 'large', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Avocado', quantity: '1', unit: 'whole', category: 'Fruits', allergens: [] },
        { ingredientName: 'Baby Spinach', quantity: '2', unit: 'cups', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Fresh Cilantro', quantity: '0.5', unit: 'cup', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Olive Oil', quantity: '2', unit: 'tbsp', category: 'Other', allergens: [] },
        { ingredientName: 'Smoked Paprika & Cumin', quantity: '1.5', unit: 'tsp', category: 'Spices', allergens: [] },
      ],
      instructions: [
        'Toss diced sweet potato and rinsed chickpeas with olive oil, cumin, paprika, and salt.',
        'Roast at 205°C (400°F) for 15 minutes until edges turn crisp and golden.',
        'Warm quinoa and layer into dark bowls alongside fresh baby spinach.',
        'Top with roasted chickpeas, sweet potato, sliced avocado, and blended lemon-cilantro herb drizzle.',
      ],
    },
    {
      slug: 'pan-seared-herb-salmon-plate',
      title: 'Pan-Seared Herb Salmon & Avocado',
      description: 'Crisp-skinned wild salmon fillet finished with fresh dill, charred asparagus, lemon, and sliced avocado.',
      cuisine: 'Nordic Fresh',
      dietaryType: 'carnivore_keto',
      difficulty: 'Easy',
      prepTimeMin: 6,
      cookTimeMin: 12,
      calories: 520,
      protein: 38,
      carbs: 9,
      fat: 36,
      fiber: 6,
      servings: 2,
      imageUrl: '/src/assets/images/recipe_herb_salmon_1797613948548.jpg',
      equipment: ['stovetop'],
      allergens: ['fish'],
      tags: ['under-20-min', 'keto', 'high-protein', 'omega-3'],
      collection: 'Quick & Easy',
      ingredients: [
        { ingredientName: 'Salmon Fillets', quantity: '2', unit: 'fillets', category: 'Meat', allergens: ['fish'] },
        { ingredientName: 'Asparagus Spears', quantity: '1', unit: 'bunch', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Avocado', quantity: '1', unit: 'whole', category: 'Fruits', allergens: [] },
        { ingredientName: 'Lemon', quantity: '1', unit: 'whole', category: 'Fruits', allergens: [] },
        { ingredientName: 'Fresh Dill', quantity: '3', unit: 'tbsp', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Olive Oil', quantity: '1.5', unit: 'tbsp', category: 'Other', allergens: [] },
        { ingredientName: 'Garlic Powder & Black Pepper', quantity: '1', unit: 'tsp', category: 'Spices', allergens: [] },
      ],
      instructions: [
        'Pat salmon fillets dry and season generously with salt, black pepper, and chopped dill.',
        'Heat olive oil in a skillet over medium-high heat and sear salmon skin-side down for 5 minutes.',
        'Add trimmed asparagus spears to the side of the pan, flip salmon, and cook 3–4 minutes more.',
        'Plate with sliced avocado, fresh lemon wedges, and flaky sea salt.',
      ],
    },
    {
      slug: 'garlic-ginger-chicken-skillet',
      title: '18-Min Garlic Ginger Chicken Stir-Fry',
      description: 'Tender chicken tossed with crisp broccoli, sweet bell peppers, ginger glaze, and toasted sesame over jasmine rice.',
      cuisine: 'Asian Fusion',
      dietaryType: 'meat_focused',
      difficulty: 'Easy',
      prepTimeMin: 8,
      cookTimeMin: 10,
      calories: 510,
      protein: 41,
      carbs: 48,
      fat: 14,
      fiber: 5,
      servings: 2,
      imageUrl: '/src/assets/images/recipe_quick_stirfry_1797613947974.jpg',
      equipment: ['stovetop'],
      allergens: ['soy', 'sesame'],
      tags: ['under-20-min', 'high-protein', 'weeknight', 'one-pan'],
      collection: 'Quick & Easy',
      ingredients: [
        { ingredientName: 'Chicken Breast', quantity: '350', unit: 'g', category: 'Meat', allergens: [] },
        { ingredientName: 'Broccoli Florets', quantity: '2', unit: 'cups', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Red Bell Pepper', quantity: '1', unit: 'large', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Cooked Jasmine Rice', quantity: '2', unit: 'cups', category: 'Grains', allergens: [] },
        { ingredientName: 'Soy Sauce (Tamari)', quantity: '2', unit: 'tbsp', category: 'Other', allergens: ['soy'] },
        { ingredientName: 'Fresh Ginger & Garlic', quantity: '2', unit: 'tbsp', category: 'Spices', allergens: [] },
        { ingredientName: 'Sesame Seeds', quantity: '1', unit: 'tbsp', category: 'Spices', allergens: ['sesame'] },
      ],
      instructions: [
        'Slice chicken thinly and sear in a hot cast-iron skillet for 4 minutes until lightly browned.',
        'Add minced ginger, garlic, broccoli florets, and sliced bell pepper; stir-fry 4 minutes.',
        'Pour in tamari sauce and a splash of water to create a glossy savory glaze.',
        'Serve immediately over steamed jasmine rice with scallions and toasted sesame seeds.',
      ],
    },
    {
      slug: 'holiday-glazed-root-platter',
      title: 'Festive Rosemary Glazed Roots Platter',
      description: 'Caramelized carrots and golden baby potatoes crowned with fresh rosemary, ruby pomegranate, and crunchy pepitas.',
      cuisine: 'Holiday Table',
      dietaryType: 'vegan',
      difficulty: 'Medium',
      prepTimeMin: 12,
      cookTimeMin: 30,
      calories: 340,
      protein: 7,
      carbs: 52,
      fat: 12,
      fiber: 9,
      servings: 4,
      imageUrl: '/src/assets/images/recipe_holiday_feast_1797613949755.jpg',
      equipment: ['oven'],
      allergens: [],
      tags: ['holiday', 'celebration', 'vegan', 'gluten-free', 'crowd-pleaser'],
      collection: 'Holiday Magic',
      ingredients: [
        { ingredientName: 'Whole Carrots', quantity: '500', unit: 'g', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Baby Gold Potatoes', quantity: '500', unit: 'g', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Fresh Rosemary', quantity: '4', unit: 'sprigs', category: 'Spices', allergens: [] },
        { ingredientName: 'Pomegranate Arils', quantity: '0.5', unit: 'cup', category: 'Fruits', allergens: [] },
        { ingredientName: 'Pumpkin Seeds (Pepitas)', quantity: '0.33', unit: 'cup', category: 'Other', allergens: [] },
        { ingredientName: 'Maple Syrup', quantity: '2', unit: 'tbsp', category: 'Other', allergens: [] },
        { ingredientName: 'Extra-Virgin Olive Oil', quantity: '3', unit: 'tbsp', category: 'Other', allergens: [] },
      ],
      instructions: [
        'Preheat oven to 210°C (410°F). Halve baby potatoes and peel whole carrots.',
        'Toss vegetables with olive oil, maple syrup, rosemary needles, salt, and pepper.',
        'Roast 28–30 minutes until deeply blistered and fork-tender.',
        'Transfer to a dark serving platter and scatter ruby pomegranate seeds and toasted pepitas.',
      ],
    },
    {
      slug: 'charred-paneer-tikka-bowl',
      title: 'Charred Paneer Tikka Masala',
      description: 'Smoky grilled paneer simmered in velvety spiced tomato gravy finished with fresh cilantro and warm flatbread.',
      cuisine: 'Indian',
      dietaryType: 'vegetarian',
      difficulty: 'Medium',
      prepTimeMin: 12,
      cookTimeMin: 18,
      calories: 560,
      protein: 24,
      carbs: 42,
      fat: 32,
      fiber: 6,
      servings: 2,
      imageUrl: '/src/assets/images/recipe_spiced_paneer_1797613948612.jpg',
      equipment: ['stovetop', 'grill'],
      allergens: ['dairy', 'wheat_gluten'],
      tags: ['comfort', 'high-protein', 'vegetarian', 'popular'],
      collection: 'Popular',
      ingredients: [
        { ingredientName: 'Fresh Paneer', quantity: '250', unit: 'g', category: 'Dairy', allergens: ['dairy'] },
        { ingredientName: 'Crushed Tomatoes', quantity: '1.5', unit: 'cups', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Whole-Wheat Flatbread', quantity: '2', unit: 'pieces', category: 'Grains', allergens: ['wheat_gluten'] },
        { ingredientName: 'Coconut Cream', quantity: '3', unit: 'tbsp', category: 'Other', allergens: [] },
        { ingredientName: 'Garam Masala & Kashmiri Chili', quantity: '2', unit: 'tsp', category: 'Spices', allergens: [] },
        { ingredientName: 'Fresh Cilantro', quantity: '0.25', unit: 'cup', category: 'Vegetables', allergens: [] },
      ],
      instructions: [
        'Cube paneer and sear on a hot skillet or grill until golden charred edges appear.',
        'Simmer crushed tomatoes with garlic, ginger, and garam masala until fragrant and thick.',
        'Fold in grilled paneer cubes and swirl coconut cream over low heat.',
        'Garnish with fresh cilantro and serve alongside blistered warm flatbread.',
      ],
    },
    {
      slug: 'classic-homestyle-indian-thali',
      title: 'Homestyle Balanced Dal & Vegetable Thali',
      description: 'Comforting yellow lentils, steamed seasonal vegetables, fluffy rice, and whole-wheat chapati on one balanced plate.',
      cuisine: 'Indian',
      dietaryType: 'vegetarian',
      difficulty: 'Easy',
      prepTimeMin: 10,
      cookTimeMin: 20,
      calories: 495,
      protein: 19,
      carbs: 78,
      fat: 11,
      fiber: 14,
      servings: 2,
      imageUrl: '/src/assets/images/sample_indian_thali_1797530137872.jpg',
      equipment: ['stovetop', 'instant_pot'],
      allergens: ['wheat_gluten', 'dairy'],
      tags: ['traditional', 'family-friendly', 'balanced', 'comfort'],
      collection: 'Popular',
      ingredients: [
        { ingredientName: 'Yellow Toor Dal', quantity: '1', unit: 'cup', category: 'Grains', allergens: [] },
        { ingredientName: 'Basmati Rice', quantity: '1', unit: 'cup', category: 'Grains', allergens: [] },
        { ingredientName: 'Whole-Wheat Chapati', quantity: '2', unit: 'pieces', category: 'Grains', allergens: ['wheat_gluten'] },
        { ingredientName: 'Seasonal Mixed Vegetables', quantity: '2', unit: 'cups', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Plain Curd / Yogurt', quantity: '0.5', unit: 'cup', category: 'Dairy', allergens: ['dairy'] },
        { ingredientName: 'Turmeric & Cumin Seeds', quantity: '1.5', unit: 'tsp', category: 'Spices', allergens: [] },
      ],
      instructions: [
        'Cook yellow lentils with turmeric and water in a stovetop pot or Instant Pot until silky.',
        'Steam rice separately and sauté seasonal mixed vegetables with cumin seeds.',
        'Warm whole-wheat chapatis briefly over open flame or skillet.',
        'Assemble dal, vegetables, rice, chapati, and cooling curd together.',
      ],
    },
    {
      slug: 'harvest-green-bowl-meal-prep',
      title: '15-Min Harvest Greens & Rice Bowl',
      description: 'Light everyday bowl with steamed rice, avocado, fresh market greens, and herb dressing ready in 15 minutes.',
      cuisine: 'Global',
      dietaryType: 'balanced',
      difficulty: 'Easy',
      prepTimeMin: 7,
      cookTimeMin: 8,
      calories: 410,
      protein: 14,
      carbs: 54,
      fat: 15,
      fiber: 10,
      servings: 2,
      imageUrl: '/src/assets/images/hero_smart_meal_1797530137509.jpg',
      equipment: ['stovetop', 'microwave'],
      allergens: [],
      tags: ['under-20-min', 'allergen-friendly', 'gluten-free', 'light'],
      collection: 'Quick & Easy',
      ingredients: [
        { ingredientName: 'Steamed Rice', quantity: '2', unit: 'cups', category: 'Grains', allergens: [] },
        { ingredientName: 'Avocado', quantity: '1', unit: 'whole', category: 'Fruits', allergens: [] },
        { ingredientName: 'Mixed Greens', quantity: '2', unit: 'cups', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Steamed Lentils', quantity: '1', unit: 'cup', category: 'Grains', allergens: [] },
        { ingredientName: 'Lemon Juice & Olive Oil', quantity: '2', unit: 'tbsp', category: 'Other', allergens: [] },
      ],
      instructions: [
        'Warm steamed rice and lentils on the stovetop or microwave.',
        'Arrange crisp mixed greens and sliced ripe avocado in serving bowls.',
        'Finish with fresh lemon juice, olive oil, cracked pepper, and flaky salt.',
      ],
    },
    {
      slug: 'garden-fresh-crunch-salad',
      title: 'Crisp Market Garden Crunch Salad',
      description: 'Freshly sliced market produce with bright citrus vinaigrette — zero cooking required for busy days.',
      cuisine: 'Mediterranean',
      dietaryType: 'vegan',
      difficulty: 'Easy',
      prepTimeMin: 10,
      cookTimeMin: 0,
      calories: 245,
      protein: 6,
      carbs: 28,
      fat: 13,
      fiber: 8,
      servings: 2,
      imageUrl: '/src/assets/images/sample_fresh_produce_1797530136886.jpg',
      equipment: ['stovetop'],
      allergens: [],
      tags: ['under-20-min', 'no-cook', 'vegan', 'allergen-friendly'],
      collection: 'Quick & Easy',
      ingredients: [
        { ingredientName: 'Ripe Tomatoes', quantity: '2', unit: 'medium', category: 'Vegetables', allergens: [] },
        { ingredientName: 'English Cucumber', quantity: '1', unit: 'whole', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Crisp Bell Peppers', quantity: '1', unit: 'large', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Fresh Herbs (Parsley & Mint)', quantity: '0.5', unit: 'cup', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Olive Oil & Lemon', quantity: '2', unit: 'tbsp', category: 'Other', allergens: [] },
      ],
      instructions: [
        'Dice tomatoes, cucumber, and bell pepper into crisp bite-sized cubes.',
        'Whisk olive oil, lemon juice, sea salt, and finely chopped fresh herbs.',
        'Toss vegetables with dressing immediately before serving.',
      ],
    },
    {
      slug: 'holiday-garlic-herb-prep-roast',
      title: 'Holiday Herb Roasted Vegetables & Chicken',
      description: 'One-pan celebration sheet dinner with juicy herb-rubbed chicken thighs, golden potatoes, and fresh thyme.',
      cuisine: 'European',
      dietaryType: 'meat_focused',
      difficulty: 'Medium',
      prepTimeMin: 15,
      cookTimeMin: 35,
      calories: 590,
      protein: 44,
      carbs: 34,
      fat: 31,
      fiber: 6,
      servings: 4,
      imageUrl: '/src/assets/images/about_kitchen_prep_1797530137597.jpg',
      equipment: ['oven', 'air_fryer'],
      allergens: [],
      tags: ['holiday', 'gluten-free', 'family-size', 'high-protein'],
      collection: 'Holiday Magic',
      ingredients: [
        { ingredientName: 'Chicken Thighs', quantity: '600', unit: 'g', category: 'Meat', allergens: [] },
        { ingredientName: 'Baby Potatoes', quantity: '450', unit: 'g', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Carrots', quantity: '3', unit: 'medium', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Fresh Thyme & Garlic', quantity: '3', unit: 'tbsp', category: 'Spices', allergens: [] },
        { ingredientName: 'Olive Oil', quantity: '2', unit: 'tbsp', category: 'Other', allergens: [] },
      ],
      instructions: [
        'Rub chicken thighs and chopped vegetables with olive oil, minced garlic, thyme, and salt.',
        'Arrange evenly on a roasting tray (or cook in batches in an air fryer).',
        'Roast at 200°C (390°F) for 35 minutes until chicken hits 74°C (165°F) and skin crisps.',
        'Rest 5 minutes before serving with pan juices.',
      ],
    },
    {
      slug: 'keto-lemon-pepper-chicken-avocado',
      title: 'Keto Lemon-Pepper Chicken & Greens',
      description: 'High-protein, low-carb seared chicken with creamy avocado, crisp herbs, and zesty black pepper.',
      cuisine: 'Californian',
      dietaryType: 'carnivore_keto',
      difficulty: 'Easy',
      prepTimeMin: 5,
      cookTimeMin: 14,
      calories: 465,
      protein: 43,
      carbs: 7,
      fat: 29,
      fiber: 5,
      servings: 2,
      imageUrl: '/src/assets/images/recipe_herb_salmon_1797613948548.jpg',
      equipment: ['stovetop', 'air_fryer'],
      allergens: [],
      tags: ['under-20-min', 'keto', 'low-carb', 'allergen-friendly'],
      collection: 'Daily Picks',
      ingredients: [
        { ingredientName: 'Chicken Breast', quantity: '350', unit: 'g', category: 'Meat', allergens: [] },
        { ingredientName: 'Avocado', quantity: '1', unit: 'whole', category: 'Fruits', allergens: [] },
        { ingredientName: 'Lemon Zest & Juice', quantity: '1', unit: 'lemon', category: 'Fruits', allergens: [] },
        { ingredientName: 'Asparagus or Green Beans', quantity: '200', unit: 'g', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Olive Oil', quantity: '2', unit: 'tbsp', category: 'Other', allergens: [] },
      ],
      instructions: [
        'Season chicken with cracked black pepper, lemon zest, and sea salt.',
        'Cook in a hot skillet or air fryer until golden and juicy inside.',
        'Sauté green vegetables lightly in olive oil and lemon juice.',
        'Serve sliced chicken over greens with ripe avocado fans.',
      ],
    },
    {
      slug: 'golden-holiday-spiced-lentil-stew',
      title: 'Festive Golden Spiced Lentil Stew',
      description: 'Slow-simmered aromatic lentil stew with sweet carrot, coconut milk, ginger, and warm festive spices.',
      cuisine: 'Holiday Table',
      dietaryType: 'vegan',
      difficulty: 'Easy',
      prepTimeMin: 10,
      cookTimeMin: 25,
      calories: 380,
      protein: 17,
      carbs: 54,
      fat: 11,
      fiber: 15,
      servings: 4,
      imageUrl: '/src/assets/images/recipe_holiday_feast_1797613949755.jpg',
      equipment: ['stovetop', 'slow_cooker', 'instant_pot'],
      allergens: [],
      tags: ['holiday', 'vegan', 'gluten-free', 'batch-cook'],
      collection: 'Holiday Magic',
      ingredients: [
        { ingredientName: 'Red Lentils', quantity: '1.5', unit: 'cups', category: 'Grains', allergens: [] },
        { ingredientName: 'Carrots', quantity: '2', unit: 'large', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Coconut Milk', quantity: '1', unit: 'can', category: 'Other', allergens: [] },
        { ingredientName: 'Vegetable Broth', quantity: '3', unit: 'cups', category: 'Other', allergens: [] },
        { ingredientName: 'Turmeric, Cinnamon & Cumin', quantity: '2', unit: 'tsp', category: 'Spices', allergens: [] },
      ],
      instructions: [
        'Sauté diced carrots and warm spices in a large pot for 2 minutes.',
        'Add rinsed red lentils, vegetable broth, and coconut milk.',
        'Simmer 20–25 minutes (or cook in Instant Pot / Slow Cooker) until thick and velvety.',
        'Top with fresh herbs and serve steaming hot.',
      ],
    },
    {
      slug: 'creamy-avocado-egg-toast-bowl',
      title: 'Protein Egg & Avocado Breakfast Bowl',
      description: '10-minute breakfast featuring soft-boiled eggs, mashed avocado, cherry tomatoes, and crunchy greens.',
      cuisine: 'Brunch',
      dietaryType: 'balanced',
      difficulty: 'Easy',
      prepTimeMin: 4,
      cookTimeMin: 6,
      calories: 390,
      protein: 18,
      carbs: 14,
      fat: 29,
      fiber: 8,
      servings: 2,
      imageUrl: '/src/assets/images/recipe_emerald_bowl_1797613947635.jpg',
      equipment: ['stovetop'],
      allergens: ['eggs'],
      tags: ['under-20-min', 'breakfast', 'keto', 'high-protein'],
      collection: 'Quick & Easy',
      ingredients: [
        { ingredientName: 'Large Eggs', quantity: '4', unit: 'eggs', category: 'Dairy', allergens: ['eggs'] },
        { ingredientName: 'Avocado', quantity: '1', unit: 'large', category: 'Fruits', allergens: [] },
        { ingredientName: 'Cherry Tomatoes', quantity: '1', unit: 'cup', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Baby Spinach', quantity: '2', unit: 'cups', category: 'Vegetables', allergens: [] },
        { ingredientName: 'Chili Flakes & Salt', quantity: '0.5', unit: 'tsp', category: 'Spices', allergens: [] },
      ],
      instructions: [
        'Boil eggs for 6.5 minutes for jammy yolks, then chill briefly in cold water.',
        'Slice ripe avocado and halve cherry tomatoes.',
        'Arrange over crisp baby spinach with peeled halved eggs, flaky salt, and chili flakes.',
      ],
    },
  ];

  const insertRecipe = db.prepare(`
    INSERT OR IGNORE INTO recipes (
      slug, title, description, cuisine, dietary_type, difficulty,
      prep_time_min, cook_time_min, total_time_min, calories, protein, carbs, fat, fiber,
      servings, image_url, equipment, allergens, tags, collection, is_ai_generated, created_at
    ) VALUES (
      @slug, @title, @description, @cuisine, @dietary_type, @difficulty,
      @prep_time_min, @cook_time_min, @total_time_min, @calories, @protein, @carbs, @fat, @fiber,
      @servings, @image_url, @equipment, @allergens, @tags, @collection, 0, @created_at
    )
  `);

  const insertIng = db.prepare(`
    INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, category, allergens)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertStep = db.prepare(`
    INSERT INTO recipe_instructions (recipe_id, step_number, instruction)
    VALUES (?, ?, ?)
  `);

  const insertIngredientMaster = db.prepare(`
    INSERT OR IGNORE INTO ingredients (name, category, allergens) VALUES (?, ?, ?)
  `);

  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    for (const r of catalog) {
      const existing = db.prepare('SELECT recipe_id FROM recipes WHERE slug = ?').get(r.slug);
      if (existing) continue;

      const info = insertRecipe.run({
        slug: r.slug,
        title: r.title,
        description: r.description,
        cuisine: r.cuisine,
        dietary_type: r.dietaryType,
        difficulty: r.difficulty,
        prep_time_min: r.prepTimeMin,
        cook_time_min: r.cookTimeMin,
        total_time_min: r.prepTimeMin + r.cookTimeMin,
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fat: r.fat,
        fiber: r.fiber,
        servings: r.servings,
        image_url: r.imageUrl,
        equipment: JSON.stringify(r.equipment),
        allergens: JSON.stringify(r.allergens),
        tags: JSON.stringify(r.tags),
        collection: r.collection,
        created_at: now,
      });

      const recipeId = Number(info.lastInsertRowid);
      for (const ing of r.ingredients) {
        insertIng.run(
          recipeId,
          ing.ingredientName,
          ing.quantity,
          ing.unit,
          ing.category,
          JSON.stringify(ing.allergens)
        );
        insertIngredientMaster.run(ing.ingredientName, ing.category, JSON.stringify(ing.allergens));
      }
      r.instructions.forEach((step, idx) => {
        insertStep.run(recipeId, idx + 1, step);
      });
    }
  });

  tx();
}

// ==========================================
// User Profiles & Onboarding Persistence
// ==========================================
export function getUserProfile(userId: string, fallbackName = 'Chef', avatarUrl: string | null = null): UserProfileData {
  let row = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId) as
    | Record<string, unknown>
    | undefined;

  if (!row) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO user_profiles (
        user_id, display_name, avatar_url, household_size, household_label,
        cooking_challenges, cooking_experience, dietary_preference,
        onboarding_completed, cooking_streak_weeks, notification_prefs, privacy_prefs, updated_at
      ) VALUES (?, ?, ?, 2, 'Couple', '[]', 'casual', 'balanced', 0, 1, ?, ?, ?)
    `).run(
      userId,
      fallbackName.slice(0, 80),
      avatarUrl,
      JSON.stringify(DEFAULT_NOTIF_PREFS),
      JSON.stringify(DEFAULT_PRIVACY_PREFS),
      now
    );

    db.prepare('INSERT OR IGNORE INTO user_equipment (user_id, equipment) VALUES (?, ?)').run(
      userId,
      'stovetop'
    );

    db.prepare(`
      INSERT OR IGNORE INTO subscription_records (user_id, plan_id, status, payment_provider, started_at)
      VALUES (?, 'free', 'active', 'none', ?)
    `).run(userId, now);

    // Seed welcome notification
    createNotification(
      userId,
      'welcome',
      'Welcome to Smart Meal Kitchen',
      'Complete your quick taste & allergy profile so every recommendation is tailored safely for your kitchen.'
    );

    row = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId) as Record<string, unknown>;
  }

  const allergies = (
    db.prepare('SELECT allergen FROM user_allergies WHERE user_id = ? ORDER BY allergen ASC').all(userId) as Array<{
      allergen: AllergenId;
    }>
  ).map((a) => a.allergen);

  const equipment = (
    db.prepare('SELECT equipment FROM user_equipment WHERE user_id = ? ORDER BY equipment ASC').all(userId) as Array<{
      equipment: EquipmentId;
    }>
  ).map((e) => e.equipment);

  return {
    userId: String(row.user_id),
    displayName: String(row.display_name || fallbackName),
    avatarUrl: (row.avatar_url as string | null) ?? avatarUrl,
    householdSize: Number(row.household_size || 2),
    householdLabel: String(row.household_label || 'Couple'),
    cookingChallenges: safeJsonParse<string[]>(String(row.cooking_challenges), []),
    cookingExperience: (row.cooking_experience as CookingExperience) || 'casual',
    dietaryPreference: (row.dietary_preference as DietaryPreference) || 'balanced',
    allergies,
    equipment: equipment.length > 0 ? equipment : ['stovetop'],
    onboardingCompleted: Boolean(row.onboarding_completed),
    cookingStreakWeeks: Number(row.cooking_streak_weeks || 1),
    notificationPrefs: {
      ...DEFAULT_NOTIF_PREFS,
      ...safeJsonParse<Partial<NotificationPrefs>>(String(row.notification_prefs), {}),
    },
    privacyPrefs: {
      ...DEFAULT_PRIVACY_PREFS,
      ...safeJsonParse<Partial<PrivacyPrefs>>(String(row.privacy_prefs), {}),
    },
    updatedAt: String(row.updated_at),
  };
}

export function saveUserProfile(
  userId: string,
  input: Partial<{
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
    notificationPrefs: NotificationPrefs;
    privacyPrefs: PrivacyPrefs;
  }>
): UserProfileData {
  const existing = getUserProfile(userId);
  const now = new Date().toISOString();

  const mergedName =
    typeof input.displayName === 'string' && input.displayName.trim()
      ? input.displayName.trim().slice(0, 80)
      : existing.displayName;
  const householdSize =
    typeof input.householdSize === 'number' && Number.isFinite(input.householdSize)
      ? Math.max(1, Math.min(20, Math.round(input.householdSize)))
      : existing.householdSize;
  const householdLabel =
    typeof input.householdLabel === 'string' && input.householdLabel.trim()
      ? input.householdLabel.trim().slice(0, 60)
      : householdSize === 1
      ? 'Single'
      : householdSize === 2
      ? 'Couple'
      : householdSize <= 4
      ? 'Small family'
      : householdSize <= 6
      ? 'Larger family'
      : `Household of ${householdSize}`;

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE user_profiles
      SET display_name = ?,
          avatar_url = ?,
          household_size = ?,
          household_label = ?,
          cooking_challenges = ?,
          cooking_experience = ?,
          dietary_preference = ?,
          onboarding_completed = ?,
          notification_prefs = ?,
          privacy_prefs = ?,
          updated_at = ?
      WHERE user_id = ?
    `).run(
      mergedName,
      input.avatarUrl !== undefined ? input.avatarUrl : existing.avatarUrl,
      householdSize,
      householdLabel,
      JSON.stringify(input.cookingChallenges ?? existing.cookingChallenges),
      input.cookingExperience ?? existing.cookingExperience,
      input.dietaryPreference ?? existing.dietaryPreference,
      input.onboardingCompleted !== undefined
        ? input.onboardingCompleted
          ? 1
          : 0
        : existing.onboardingCompleted
        ? 1
        : 0,
      JSON.stringify(input.notificationPrefs ?? existing.notificationPrefs),
      JSON.stringify(input.privacyPrefs ?? existing.privacyPrefs),
      now,
      userId
    );

    if (Array.isArray(input.allergies)) {
      db.prepare('DELETE FROM user_allergies WHERE user_id = ?').run(userId);
      const ins = db.prepare('INSERT OR IGNORE INTO user_allergies (user_id, allergen) VALUES (?, ?)');
      for (const a of input.allergies) {
        ins.run(userId, a);
      }
      // Also synchronize member allergies inside any family groups
      db.prepare('UPDATE family_members SET allergies = ?, dietary_preference = ? WHERE user_id = ?').run(
        JSON.stringify(input.allergies),
        input.dietaryPreference ?? existing.dietaryPreference,
        userId
      );
    }

    if (Array.isArray(input.equipment)) {
      const equipSet = new Set<EquipmentId>(['stovetop', ...input.equipment]);
      db.prepare('DELETE FROM user_equipment WHERE user_id = ?').run(userId);
      const ins = db.prepare('INSERT OR IGNORE INTO user_equipment (user_id, equipment) VALUES (?, ?)');
      for (const eq of equipSet) {
        ins.run(userId, eq);
      }
    }
  });

  tx();
  return getUserProfile(userId);
}

// ==========================================
// Recipes & Hydrated Recommendation Engine
// ==========================================
function hydrateRecipe(row: Record<string, unknown>, favoriteSet: Set<number>): RecipeRecord {
  const recipeId = Number(row.recipe_id);
  const ingRows = db
    .prepare('SELECT id, ingredient_name, quantity, unit, category, allergens FROM recipe_ingredients WHERE recipe_id = ? ORDER BY id ASC')
    .all(recipeId) as Array<Record<string, unknown>>;
  const stepRows = db
    .prepare('SELECT step_number, instruction FROM recipe_instructions WHERE recipe_id = ? ORDER BY step_number ASC')
    .all(recipeId) as Array<{ step_number: number; instruction: string }>;

  return {
    recipeId,
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description),
    cuisine: String(row.cuisine),
    dietaryType: row.dietary_type as DietaryPreference,
    difficulty: row.difficulty as 'Easy' | 'Medium' | 'Hard',
    prepTimeMin: Number(row.prep_time_min),
    cookTimeMin: Number(row.cook_time_min),
    totalTimeMin: Number(row.total_time_min),
    calories: Number(row.calories),
    protein: Number(row.protein),
    carbs: Number(row.carbs),
    fat: Number(row.fat),
    fiber: Number(row.fiber),
    servings: Number(row.servings),
    imageUrl: String(row.image_url),
    equipment: safeJsonParse<EquipmentId[]>(String(row.equipment), ['stovetop']),
    allergens: safeJsonParse<AllergenId[]>(String(row.allergens), []),
    tags: safeJsonParse<string[]>(String(row.tags), []),
    collection: String(row.collection),
    isAiGenerated: Boolean(row.is_ai_generated),
    isFavorite: favoriteSet.has(recipeId),
    ingredients: ingRows.map((i) => ({
      id: Number(i.id),
      ingredientName: String(i.ingredient_name),
      quantity: String(i.quantity),
      unit: String(i.unit),
      category: (i.category as ShoppingCategory) || 'Other',
      allergens: safeJsonParse<AllergenId[]>(String(i.allergens), []),
    })),
    instructions: stepRows.map((s) => ({
      stepNumber: s.step_number,
      instruction: s.instruction,
    })),
  };
}

export function getUserFavoriteSet(userId: string): Set<number> {
  const rows = db.prepare('SELECT recipe_id FROM favorites WHERE user_id = ?').all(userId) as Array<{
    recipe_id: number;
  }>;
  return new Set(rows.map((r) => r.recipe_id));
}

export function getFamilyAllergensForUser(userId: string): AllergenId[] {
  const groups = db
    .prepare('SELECT group_id FROM family_members WHERE user_id = ?')
    .all(userId) as Array<{ group_id: number }>;
  const allergenSet = new Set<AllergenId>();
  for (const g of groups) {
    const members = db
      .prepare('SELECT allergies FROM family_members WHERE group_id = ?')
      .all(g.group_id) as Array<{ allergies: string }>;
    for (const m of members) {
      for (const a of safeJsonParse<AllergenId[]>(m.allergies, [])) {
        allergenSet.add(a);
      }
    }
  }
  return Array.from(allergenSet);
}

export function recipeContainsAllergen(recipe: RecipeRecord, restrictedAllergens: Set<AllergenId>): boolean {
  if (restrictedAllergens.size === 0) return false;
  for (const a of recipe.allergens) {
    if (restrictedAllergens.has(a)) return true;
  }
  for (const ing of recipe.ingredients) {
    for (const a of ing.allergens) {
      if (restrictedAllergens.has(a)) return true;
    }
  }
  return false;
}

const DIET_COMPATIBILITY: Record<DietaryPreference, DietaryPreference[]> = {
  vegan: ['vegan'],
  vegetarian: ['vegan', 'vegetarian'],
  balanced: ['vegan', 'vegetarian', 'balanced', 'meat_focused', 'carnivore_keto'],
  meat_focused: ['balanced', 'meat_focused', 'carnivore_keto'],
  carnivore_keto: ['carnivore_keto', 'meat_focused'],
};

export function getRecommendedRecipes(
  userId: string,
  options?: {
    search?: string;
    collection?: string;
    maxTime?: number;
    maxCalories?: number;
    difficulty?: string;
    dietOnly?: DietaryPreference;
    includeFamilyAllergens?: boolean;
    excludeSkipped?: boolean;
  }
): RecipeRecord[] {
  const profile = getUserProfile(userId);
  const favSet = getUserFavoriteSet(userId);
  const restricted = new Set<AllergenId>(profile.allergies);
  if (options?.includeFamilyAllergens) {
    for (const a of getFamilyAllergensForUser(userId)) restricted.add(a);
  }

  const interactions = db
    .prepare('SELECT recipe_id, action FROM user_interactions WHERE user_id = ? ORDER BY interaction_id DESC LIMIT 100')
    .all(userId) as Array<{ recipe_id: number; action: string }>;

  const likedIds = new Set<number>();
  const skippedIds = new Set<number>();
  for (const inter of interactions) {
    if (inter.action === 'like') likedIds.add(inter.recipe_id);
    if (inter.action === 'skip') skippedIds.add(inter.recipe_id);
  }

  const rows = db
    .prepare('SELECT * FROM recipes WHERE created_by_user_id IS NULL OR created_by_user_id = ? ORDER BY recipe_id ASC')
    .all(userId) as Array<Record<string, unknown>>;

  const userEquip = new Set<EquipmentId>(profile.equipment);
  const compatibleDiets = new Set(DIET_COMPATIBILITY[profile.dietaryPreference] || ['balanced']);
  const wantsQuick = profile.cookingChallenges.includes('no_time');
  const searchLower = (options?.search || '').trim().toLowerCase();

  const results: RecipeRecord[] = [];
  for (const row of rows) {
    const recipe = hydrateRecipe(row, favSet);

    // STRICT SAFETY EXCLUSION: NEVER return recipes containing known allergens
    if (recipeContainsAllergen(recipe, restricted)) continue;

    if (options?.excludeSkipped && skippedIds.has(recipe.recipeId)) continue;
    if (options?.collection && options.collection !== 'All') {
      if (options.collection === 'Quick & Easy') {
        if (recipe.totalTimeMin > 20) continue;
      } else if (recipe.collection.toLowerCase() !== options.collection.toLowerCase()) {
        continue;
      }
    }
    if (options?.maxTime && recipe.totalTimeMin > options.maxTime) continue;
    if (options?.maxCalories && recipe.calories > options.maxCalories) continue;
    if (options?.difficulty && options.difficulty !== 'All' && recipe.difficulty !== options.difficulty) continue;
    if (options?.dietOnly && !DIET_COMPATIBILITY[options.dietOnly].includes(recipe.dietaryType)) continue;

    if (searchLower) {
      const hay = [
        recipe.title,
        recipe.description,
        recipe.cuisine,
        recipe.dietaryType,
        ...recipe.tags,
        ...recipe.ingredients.map((i) => i.ingredientName),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(searchLower)) continue;
    }

    // Score personalization cleanly
    let score = 50;
    const reasons: string[] = [];

    if (recipe.dietaryType === profile.dietaryPreference) {
      score += 24;
      reasons.push(`Matches ${profile.dietaryPreference.replace('_', ' ')} preference`);
    } else if (compatibleDiets.has(recipe.dietaryType)) {
      score += 12;
    } else {
      score -= 18;
    }

    if (recipe.equipment.every((eq) => userEquip.has(eq))) {
      score += 12;
      reasons.push('Fits your kitchen equipment');
    } else if (recipe.equipment.some((eq) => userEquip.has(eq))) {
      score += 4;
    }

    if (wantsQuick && recipe.totalTimeMin <= 20) {
      score += 14;
      reasons.push('Ready in 20 min or less');
    }

    if (profile.cookingExperience === 'beginner' && recipe.difficulty === 'Easy') {
      score += 8;
      reasons.push('Beginner friendly');
    }

    if (likedIds.has(recipe.recipeId) || favSet.has(recipe.recipeId)) {
      score += 8;
    }

    if (profile.householdSize >= 4 && recipe.servings >= 4) {
      score += 6;
      reasons.push('Great for larger household');
    }

    recipe.matchScore = Math.max(0, Math.min(100, score));
    recipe.matchReasons = reasons.slice(0, 2);
    results.push(recipe);
  }

  return results.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
}

export function getRecipeById(userId: string, recipeId: number): RecipeRecord | null {
  const row = db
    .prepare('SELECT * FROM recipes WHERE recipe_id = ? AND (created_by_user_id IS NULL OR created_by_user_id = ?)')
    .get(recipeId, userId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateRecipe(row, getUserFavoriteSet(userId));
}

export function saveAiRecipe(
  userId: string,
  recipe: {
    title: string;
    description: string;
    cuisine: string;
    dietaryType: DietaryPreference;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    prepTimeMin: number;
    cookTimeMin: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    servings: number;
    imageUrl: string;
    allergens: AllergenId[];
    ingredients: RecipeIngredient[];
    instructions: string[];
  }
): RecipeRecord {
  const slug = `ai-${userId.slice(0, 8)}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO recipes (
        slug, title, description, cuisine, dietary_type, difficulty,
        prep_time_min, cook_time_min, total_time_min, calories, protein, carbs, fat, fiber,
        servings, image_url, equipment, allergens, tags, collection, created_by_user_id, is_ai_generated, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 'Snap & Cook', ?, 1, ?)
    `).run(
      slug,
      recipe.title.slice(0, 120),
      recipe.description.slice(0, 400),
      recipe.cuisine.slice(0, 60),
      recipe.dietaryType,
      recipe.difficulty,
      recipe.prepTimeMin,
      recipe.cookTimeMin,
      recipe.prepTimeMin + recipe.cookTimeMin,
      recipe.calories,
      recipe.protein,
      recipe.carbs,
      recipe.fat,
      recipe.servings,
      recipe.imageUrl,
      JSON.stringify(['stovetop']),
      JSON.stringify(recipe.allergens),
      JSON.stringify(['snap-cook', 'ai-generated']),
      userId,
      now
    );

    const recipeId = Number(info.lastInsertRowid);
    const insIng = db.prepare(`
      INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, category, allergens)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const ing of recipe.ingredients) {
      insIng.run(recipeId, ing.ingredientName, ing.quantity, ing.unit, ing.category, JSON.stringify(ing.allergens));
    }

    const insStep = db.prepare(`
      INSERT INTO recipe_instructions (recipe_id, step_number, instruction) VALUES (?, ?, ?)
    `);
    recipe.instructions.forEach((step, idx) => insStep.run(recipeId, idx + 1, step));
    return recipeId;
  });

  const newId = tx();
  return getRecipeById(userId, newId)!;
}

// ==========================================
// Favorites & Interactions
// ==========================================
export function toggleFavorite(userId: string, recipeId: number): { isFavorite: boolean } {
  const exists = db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND recipe_id = ?').get(userId, recipeId);
  if (exists) {
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?').run(userId, recipeId);
    return { isFavorite: false };
  }
  db.prepare('INSERT INTO favorites (user_id, recipe_id, created_at) VALUES (?, ?, ?)').run(
    userId,
    recipeId,
    new Date().toISOString()
  );
  recordInteraction(userId, recipeId, 'like');
  return { isFavorite: true };
}

export function getFavorites(userId: string): RecipeRecord[] {
  const favSet = getUserFavoriteSet(userId);
  const rows = db
    .prepare(`
      SELECT r.* FROM recipes r
      JOIN favorites f ON f.recipe_id = r.recipe_id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `)
    .all(userId) as Array<Record<string, unknown>>;
  return rows.map((row) => hydrateRecipe(row, favSet));
}

export function recordInteraction(
  userId: string,
  recipeId: number,
  action: 'view' | 'like' | 'skip' | 'plan' | 'cook'
): void {
  const exists = db.prepare('SELECT 1 FROM recipes WHERE recipe_id = ?').get(recipeId);
  if (!exists) return;
  db.prepare(
    'INSERT INTO user_interactions (user_id, recipe_id, action, created_at) VALUES (?, ?, ?, ?)'
  ).run(userId, recipeId, action, new Date().toISOString());
}

// ==========================================
// Meal Planning
// ==========================================
function ensureActiveMealPlan(userId: string, weekStart?: string): number {
  const ws = weekStart && /^\d{4}-\d{2}-\d{2}$/.test(weekStart) ? weekStart : new Date().toISOString().slice(0, 10);
  const row = db
    .prepare('SELECT plan_id FROM meal_plans WHERE user_id = ? ORDER BY plan_id DESC LIMIT 1')
    .get(userId) as { plan_id: number } | undefined;
  if (row) return row.plan_id;
  const info = db
    .prepare('INSERT INTO meal_plans (user_id, title, week_start, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, 'Weekly Smart Meal Plan', ws, new Date().toISOString());
  return Number(info.lastInsertRowid);
}

export function getPlannedMeals(userId: string, fromDate?: string, toDate?: string): PlannedMealRecord[] {
  let query = `
    SELECT pm.*, r.title AS recipe_title, r.image_url AS recipe_image_url, r.total_time_min, r.allergens
    FROM planned_meals pm
    LEFT JOIN recipes r ON r.recipe_id = pm.recipe_id
    WHERE pm.user_id = ?
  `;
  const params: Array<string | number> = [userId];
  if (fromDate && /^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
    query += ' AND pm.date >= ?';
    params.push(fromDate);
  }
  if (toDate && /^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
    query += ' AND pm.date <= ?';
    params.push(toDate);
  }
  query += ' ORDER BY pm.date ASC, pm.meal_type ASC, pm.planned_id ASC';

  const rows = db.prepare(query).all(...params) as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    plannedId: Number(row.planned_id),
    planId: Number(row.plan_id),
    recipeId: row.recipe_id ? Number(row.recipe_id) : null,
    recipeTitle: String(row.recipe_title || row.custom_title || 'Planned Meal'),
    recipeImageUrl: row.recipe_image_url ? String(row.recipe_image_url) : null,
    date: String(row.date),
    mealType: row.meal_type as PlanMealType,
    servings: Number(row.servings || 2),
    calories: Number(row.calories || 0),
    prepTimeMin: Number(row.total_time_min || 20),
    notes: String(row.notes || ''),
    allergens: safeJsonParse<AllergenId[]>(String(row.allergens || '[]'), []),
  }));
}

export function addPlannedMeal(
  userId: string,
  input: {
    recipeId?: number | null;
    customTitle?: string;
    date: string;
    mealType: PlanMealType;
    servings?: number;
    calories?: number;
    notes?: string;
  }
): PlannedMealRecord {
  const planId = ensureActiveMealPlan(userId, input.date);
  let title = (input.customTitle || '').trim().slice(0, 120);
  let calories = Math.max(0, Math.round(Number(input.calories || 0)));

  if (input.recipeId) {
    const rec = getRecipeById(userId, input.recipeId);
    if (rec) {
      title = rec.title;
      calories = rec.calories;
      recordInteraction(userId, rec.recipeId, 'plan');
    }
  }

  const info = db
    .prepare(`
      INSERT INTO planned_meals (plan_id, user_id, recipe_id, custom_title, date, meal_type, servings, calories, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      planId,
      userId,
      input.recipeId ?? null,
      title || 'Planned Meal',
      input.date,
      input.mealType,
      Math.max(1, Math.min(20, Math.round(input.servings || 2))),
      calories,
      (input.notes || '').slice(0, 300),
      new Date().toISOString()
    );

  const list = getPlannedMeals(userId);
  return list.find((m) => m.plannedId === Number(info.lastInsertRowid))!;
}

export function updatePlannedMeal(
  userId: string,
  plannedId: number,
  input: Partial<{ recipeId: number | null; customTitle: string; date: string; mealType: PlanMealType; servings: number; calories: number; notes: string }>
): PlannedMealRecord | null {
  const existing = db
    .prepare('SELECT * FROM planned_meals WHERE planned_id = ? AND user_id = ?')
    .get(plannedId, userId) as Record<string, unknown> | undefined;
  if (!existing) return null;

  let recipeId = input.recipeId !== undefined ? input.recipeId : (existing.recipe_id as number | null);
  let customTitle = input.customTitle !== undefined ? input.customTitle : String(existing.custom_title);
  let calories = input.calories !== undefined ? Math.max(0, Math.round(input.calories)) : Number(existing.calories);

  if (input.recipeId) {
    const rec = getRecipeById(userId, input.recipeId);
    if (rec) {
      recipeId = rec.recipeId;
      customTitle = rec.title;
      calories = rec.calories;
    }
  }

  db.prepare(`
    UPDATE planned_meals
    SET recipe_id = ?, custom_title = ?, date = ?, meal_type = ?, servings = ?, calories = ?, notes = ?
    WHERE planned_id = ? AND user_id = ?
  `).run(
    recipeId,
    customTitle.slice(0, 120),
    input.date || String(existing.date),
    input.mealType || String(existing.meal_type),
    Math.max(1, Math.min(20, Math.round(input.servings ?? Number(existing.servings)))),
    calories,
    (input.notes ?? String(existing.notes)).slice(0, 300),
    plannedId,
    userId
  );

  return getPlannedMeals(userId).find((m) => m.plannedId === plannedId) || null;
}

export function deletePlannedMeal(userId: string, plannedId: number): boolean {
  const info = db
    .prepare('DELETE FROM planned_meals WHERE planned_id = ? AND user_id = ?')
    .run(plannedId, userId);
  return info.changes > 0;
}

// ==========================================
// Smart Shopping List
// ==========================================
function ensureShoppingList(userId: string): number {
  const row = db
    .prepare('SELECT list_id FROM shopping_lists WHERE user_id = ? AND family_group_id IS NULL ORDER BY list_id ASC LIMIT 1')
    .get(userId) as { list_id: number } | undefined;
  if (row) return row.list_id;
  const info = db
    .prepare('INSERT INTO shopping_lists (user_id, family_group_id, name, updated_at) VALUES (?, NULL, ?, ?)')
    .run(userId, 'My Smart Shopping List', new Date().toISOString());
  return Number(info.lastInsertRowid);
}

export function getShoppingListItems(userId: string): ShoppingListItem[] {
  const listId = ensureShoppingList(userId);
  const rows = db
    .prepare('SELECT * FROM shopping_list_items WHERE list_id = ? AND user_id = ? ORDER BY is_purchased ASC, category ASC, item_id DESC')
    .all(listId, userId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    itemId: Number(r.item_id),
    listId: Number(r.list_id),
    ingredientName: String(r.ingredient_name),
    quantity: String(r.quantity),
    unit: String(r.unit),
    category: (r.category as ShoppingCategory) || 'Other',
    isPurchased: Boolean(r.is_purchased),
    sourceRecipeId: r.source_recipe_id ? Number(r.source_recipe_id) : null,
    createdAt: String(r.created_at),
  }));
}

export function addShoppingItems(
  userId: string,
  items: Array<{
    ingredientName: string;
    quantity?: string;
    unit?: string;
    category?: ShoppingCategory;
    sourceRecipeId?: number | null;
  }>
): ShoppingListItem[] {
  const listId = ensureShoppingList(userId);
  const now = new Date().toISOString();

  const existingStmt = db.prepare(
    'SELECT item_id FROM shopping_list_items WHERE list_id = ? AND LOWER(ingredient_name) = LOWER(?) AND is_purchased = 0'
  );
  const insertStmt = db.prepare(`
    INSERT INTO shopping_list_items (list_id, user_id, ingredient_name, quantity, unit, category, is_purchased, source_recipe_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const item of items) {
      const name = item.ingredientName.trim().slice(0, 100);
      if (!name) continue;
      const found = existingStmt.get(listId, name);
      if (found) continue;
      insertStmt.run(
        listId,
        userId,
        name,
        (item.quantity || '1').slice(0, 30),
        (item.unit || '').slice(0, 30),
        item.category || 'Other',
        item.sourceRecipeId ?? null,
        now
      );
    }
    db.prepare('UPDATE shopping_lists SET updated_at = ? WHERE list_id = ?').run(now, listId);
  });

  tx();
  return getShoppingListItems(userId);
}

export function updateShoppingItem(
  userId: string,
  itemId: number,
  updates: Partial<{ quantity: string; unit: string; category: ShoppingCategory; isPurchased: boolean }>
): ShoppingListItem | null {
  const existing = db
    .prepare('SELECT * FROM shopping_list_items WHERE item_id = ? AND user_id = ?')
    .get(itemId, userId) as Record<string, unknown> | undefined;
  if (!existing) return null;

  db.prepare(`
    UPDATE shopping_list_items
    SET quantity = ?, unit = ?, category = ?, is_purchased = ?
    WHERE item_id = ? AND user_id = ?
  `).run(
    (updates.quantity ?? String(existing.quantity)).slice(0, 30),
    (updates.unit ?? String(existing.unit)).slice(0, 30),
    updates.category ?? String(existing.category),
    updates.isPurchased !== undefined ? (updates.isPurchased ? 1 : 0) : Number(existing.is_purchased),
    itemId,
    userId
  );

  return getShoppingListItems(userId).find((i) => i.itemId === itemId) || null;
}

export function deleteShoppingItem(userId: string, itemId: number): boolean {
  const info = db
    .prepare('DELETE FROM shopping_list_items WHERE item_id = ? AND user_id = ?')
    .run(itemId, userId);
  return info.changes > 0;
}

export function addMealPlanToShoppingList(userId: string, fromDate?: string, toDate?: string): ShoppingListItem[] {
  const planned = getPlannedMeals(userId, fromDate, toDate);
  const items: Array<{ ingredientName: string; quantity: string; unit: string; category: ShoppingCategory; sourceRecipeId: number }> = [];
  for (const meal of planned) {
    if (!meal.recipeId) continue;
    const rec = getRecipeById(userId, meal.recipeId);
    if (!rec) continue;
    for (const ing of rec.ingredients) {
      items.push({
        ingredientName: ing.ingredientName,
        quantity: ing.quantity,
        unit: ing.unit,
        category: ing.category,
        sourceRecipeId: rec.recipeId,
      });
    }
  }
  return addShoppingItems(userId, items);
}

// ==========================================
// Family Groups
// ==========================================
function generateInviteCode(): string {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function getFamilyGroupsForUser(userId: string): FamilyGroup[] {
  const favSet = getUserFavoriteSet(userId);
  const groupRows = db
    .prepare(`
      SELECT g.* FROM family_groups g
      JOIN family_members m ON m.group_id = g.group_id
      WHERE m.user_id = ?
      ORDER BY g.group_id DESC
    `)
    .all(userId) as Array<Record<string, unknown>>;

  return groupRows.map((g) => {
    const groupId = Number(g.group_id);
    const memberRows = db
      .prepare('SELECT * FROM family_members WHERE group_id = ? ORDER BY role DESC, id ASC')
      .all(groupId) as Array<Record<string, unknown>>;

    const combined = new Set<AllergenId>();
    const members: FamilyMember[] = memberRows.map((m) => {
      const allergies = safeJsonParse<AllergenId[]>(String(m.allergies), []);
      for (const a of allergies) combined.add(a);
      return {
        id: Number(m.id),
        groupId,
        userId: String(m.user_id),
        displayName: String(m.display_name),
        dietaryPreference: (m.dietary_preference as DietaryPreference) || 'balanced',
        allergies,
        role: m.role === 'owner' ? 'owner' : 'member',
        joinedAt: String(m.joined_at),
      };
    });

    const sharedRows = db
      .prepare(`
        SELECT r.* FROM recipes r
        JOIN family_shared_recipes s ON s.recipe_id = r.recipe_id
        WHERE s.group_id = ?
        ORDER BY s.shared_at DESC
      `)
      .all(groupId) as Array<Record<string, unknown>>;

    return {
      groupId,
      name: String(g.name),
      inviteCode: String(g.invite_code),
      ownerUserId: String(g.owner_user_id),
      createdAt: String(g.created_at),
      members,
      sharedRecipes: sharedRows.map((r) => hydrateRecipe(r, favSet)),
      combinedAllergens: Array.from(combined),
    };
  });
}

export function createFamilyGroup(userId: string, name: string): FamilyGroup {
  const profile = getUserProfile(userId);
  const now = new Date().toISOString();
  const inviteCode = generateInviteCode();

  const tx = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO family_groups (name, invite_code, owner_user_id, created_at) VALUES (?, ?, ?, ?)')
      .run(name.trim().slice(0, 80), inviteCode, userId, now);
    const groupId = Number(info.lastInsertRowid);
    db.prepare(`
      INSERT INTO family_members (group_id, user_id, display_name, dietary_preference, allergies, role, joined_at)
      VALUES (?, ?, ?, ?, ?, 'owner', ?)
    `).run(groupId, userId, profile.displayName, profile.dietaryPreference, JSON.stringify(profile.allergies), now);
    return groupId;
  });

  const groupId = tx();
  createNotification(userId, 'family', 'Family Group Created', `Share invite code ${inviteCode} to add household members.`);
  return getFamilyGroupsForUser(userId).find((g) => g.groupId === groupId)!;
}

export function joinFamilyGroupByCode(userId: string, inviteCode: string): FamilyGroup | null {
  const code = inviteCode.trim().toUpperCase();
  const group = db
    .prepare('SELECT group_id, name FROM family_groups WHERE UPPER(invite_code) = ?')
    .get(code) as { group_id: number; name: string } | undefined;
  if (!group) return null;

  const profile = getUserProfile(userId);
  db.prepare(`
    INSERT OR IGNORE INTO family_members (group_id, user_id, display_name, dietary_preference, allergies, role, joined_at)
    VALUES (?, ?, ?, ?, ?, 'member', ?)
  `).run(group.group_id, userId, profile.displayName, profile.dietaryPreference, JSON.stringify(profile.allergies), new Date().toISOString());

  createNotification(userId, 'family', 'Joined Family Group', `You joined "${group.name}". Shared recommendations now protect every member's allergies.`);
  return getFamilyGroupsForUser(userId).find((g) => g.groupId === group.group_id) || null;
}

export function shareRecipeWithFamily(userId: string, groupId: number, recipeId: number): boolean {
  const isMember = db.prepare('SELECT 1 FROM family_members WHERE group_id = ? AND user_id = ?').get(groupId, userId);
  if (!isMember) return false;
  const recipe = getRecipeById(userId, recipeId);
  if (!recipe) return false;

  db.prepare(`
    INSERT OR IGNORE INTO family_shared_recipes (group_id, recipe_id, shared_by_user_id, shared_at)
    VALUES (?, ?, ?, ?)
  `).run(groupId, recipeId, userId, new Date().toISOString());

  const members = db.prepare('SELECT user_id FROM family_members WHERE group_id = ?').all(groupId) as Array<{ user_id: string }>;
  for (const m of members) {
    if (m.user_id !== userId) {
      createNotification(m.user_id, 'family', 'Recipe Shared', `"${recipe.title}" was shared with your family group.`);
    }
  }
  return true;
}

// ==========================================
// Notifications, Subscriptions & Support
// ==========================================
export function createNotification(userId: string, type: string, title: string, message: string): void {
  db.prepare('INSERT INTO notifications (user_id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(
    userId,
    type,
    title.slice(0, 120),
    message.slice(0, 400),
    new Date().toISOString()
  );
}

export function getNotifications(userId: string): NotificationItem[] {
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY notification_id DESC LIMIT 40')
    .all(userId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    notificationId: Number(r.notification_id),
    type: String(r.type),
    title: String(r.title),
    message: String(r.message),
    isRead: Boolean(r.is_read),
    createdAt: String(r.created_at),
  }));
}

export function markNotificationsRead(userId: string, notificationId?: number): void {
  if (notificationId) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?').run(notificationId, userId);
  } else {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId);
  }
}

export function getSubscription(userId: string): SubscriptionRecord {
  const row = db
    .prepare('SELECT * FROM subscription_records WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) {
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO subscription_records (user_id, plan_id, status, payment_provider, started_at) VALUES (?, 'free', 'active', 'none', ?)"
    ).run(userId, now);
    return {
      userId,
      planId: 'free',
      status: 'active',
      paymentProvider: 'none',
      startedAt: now,
      renewedAt: null,
      cancelledAt: null,
    };
  }
  return {
    userId: String(row.user_id),
    planId: row.plan_id as SubscriptionRecord['planId'],
    status: row.status as SubscriptionRecord['status'],
    paymentProvider: String(row.payment_provider),
    startedAt: String(row.started_at),
    renewedAt: row.renewed_at ? String(row.renewed_at) : null,
    cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null,
  };
}

export function cancelSubscription(userId: string): SubscriptionRecord {
  const now = new Date().toISOString();
  db.prepare(
    "UPDATE subscription_records SET status = 'cancelled', cancelled_at = ? WHERE user_id = ?"
  ).run(now, userId);
  return getSubscription(userId);
}

export function saveSupportFeedback(
  userId: string,
  type: 'issue' | 'feedback',
  subject: string,
  message: string
): { feedbackId: number } {
  const info = db
    .prepare('INSERT INTO support_feedback (user_id, type, subject, message, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(userId, type, subject.trim().slice(0, 140), message.trim().slice(0, 2000), new Date().toISOString());
  return { feedbackId: Number(info.lastInsertRowid) };
}
