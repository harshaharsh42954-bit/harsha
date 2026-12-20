import Database from 'better-sqlite3';
import path from 'path';
import type { FoodItem, MealCategory, MealRecord, SavedLabelRecord } from '../types/smartMeal';

const DB_PATH = path.resolve(process.cwd(), 'smart_meal.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS foods (
      food_id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_name TEXT UNIQUE NOT NULL,
      food_category TEXT NOT NULL,
      serving_size REAL NOT NULL,
      serving_unit TEXT NOT NULL,
      grams_per_unit REAL NOT NULL,
      supports_pieces INTEGER NOT NULL DEFAULT 0,
      calories REAL NOT NULL,
      protein REAL NOT NULL,
      carbohydrates REAL NOT NULL,
      fat REAL NOT NULL,
      description TEXT NOT NULL,
      related_foods TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meal_records (
      meal_id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_name TEXT NOT NULL,
      meal_category TEXT NOT NULL CHECK(meal_category IN ('Breakfast', 'Lunch', 'Evening Snacks', 'Dinner')),
      quantity REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'grams',
      calories REAL NOT NULL,
      protein REAL NOT NULL,
      carbohydrates REAL NOT NULL,
      fat REAL NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS label_analysis (
      record_id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_name TEXT NOT NULL,
      barcode TEXT NOT NULL DEFAULT '',
      extracted_label_text TEXT NOT NULL,
      energy TEXT NOT NULL DEFAULT '',
      protein TEXT NOT NULL DEFAULT '',
      carbohydrates TEXT NOT NULL DEFAULT '',
      total_fat TEXT NOT NULL DEFAULT '',
      serving_size TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '',
      analysis_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_seeds (
      user_id TEXT PRIMARY KEY,
      seeded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      message_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const mealCols = db.prepare('PRAGMA table_info(meal_records)').all() as Array<{ name: string }>;
  if (!mealCols.some((c) => c.name === 'user_id')) {
    db.exec("ALTER TABLE meal_records ADD COLUMN user_id TEXT NOT NULL DEFAULT 'legacy_user'");
  }

  const labelCols = db.prepare('PRAGMA table_info(label_analysis)').all() as Array<{ name: string }>;
  if (!labelCols.some((c) => c.name === 'user_id')) {
    db.exec("ALTER TABLE label_analysis ADD COLUMN user_id TEXT NOT NULL DEFAULT 'legacy_user'");
  }

  seedFoodsIfEmpty();
}

function seedFoodsIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM foods').get() as { count: number };
  if (row.count > 0) return;

  const initialFoods: Array<Omit<FoodItem, 'food_id'>> = [
    {
      food_name: 'Rice',
      food_category: 'Grains & Staples',
      serving_size: 100,
      serving_unit: 'grams',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 130,
      protein: 2.7,
      carbohydrates: 28.2,
      fat: 0.3,
      description: 'Cooked white rice; a primary carbohydrate energy staple across daily Indian meals.',
      related_foods: 'Dal, Sambar, Curd, Vegetables',
    },
    {
      food_name: 'Idli',
      food_category: 'South Indian Breakfast',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 40,
      supports_pieces: 1,
      calories: 58,
      protein: 2.0,
      carbohydrates: 11.6,
      fat: 0.2,
      description: 'Steamed fermented rice and black gram cake; light, low-fat, and easy to digest.',
      related_foods: 'Sambar, Dosa, Curd',
    },
    {
      food_name: 'Dosa',
      food_category: 'South Indian Breakfast',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 95,
      supports_pieces: 1,
      calories: 168,
      protein: 3.9,
      carbohydrates: 29.0,
      fat: 3.7,
      description: 'Crisp fermented rice and lentil crepe typically served with sambar or chutney.',
      related_foods: 'Idli, Sambar, Curd',
    },
    {
      food_name: 'Chapati',
      food_category: 'Whole Wheat Flatbread',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 40,
      supports_pieces: 1,
      calories: 104,
      protein: 3.1,
      carbohydrates: 20.5,
      fat: 1.2,
      description: 'Unleavened whole-wheat flatbread providing complex carbohydrates and dietary fiber.',
      related_foods: 'Dal, Vegetables, Curd',
    },
    {
      food_name: 'Dal',
      food_category: 'Lentils & Protein',
      serving_size: 100,
      serving_unit: 'grams',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 116,
      protein: 7.6,
      carbohydrates: 19.6,
      fat: 0.8,
      description: 'Simmered yellow lentils rich in plant-based protein, folate, and dietary fiber.',
      related_foods: 'Rice, Chapati, Vegetables',
    },
    {
      food_name: 'Sambar',
      food_category: 'Lentils & Vegetable Stew',
      serving_size: 100,
      serving_unit: 'grams',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 65,
      protein: 2.8,
      carbohydrates: 10.4,
      fat: 1.4,
      description: 'Tamarind-based lentil and mixed-vegetable stew pairing well with idli, dosa, and rice.',
      related_foods: 'Idli, Dosa, Rice',
    },
    {
      food_name: 'Banana',
      food_category: 'Fresh Fruits',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 118,
      supports_pieces: 1,
      calories: 105,
      protein: 1.3,
      carbohydrates: 27.0,
      fat: 0.4,
      description: 'Medium ripe banana rich in potassium, vitamin B6, and quick natural carbohydrates.',
      related_foods: 'Apple, Oats, Milk',
    },
    {
      food_name: 'Apple',
      food_category: 'Fresh Fruits',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 182,
      supports_pieces: 1,
      calories: 95,
      protein: 0.5,
      carbohydrates: 25.1,
      fat: 0.3,
      description: 'Crisp medium fresh apple containing soluble pectin fiber and vitamin C.',
      related_foods: 'Banana, Oats, Curd',
    },
    {
      food_name: 'Milk',
      food_category: 'Dairy & Beverages',
      serving_size: 100,
      serving_unit: 'ml',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 60,
      protein: 3.1,
      carbohydrates: 4.8,
      fat: 3.0,
      description: 'Toned dairy milk providing bioavailable calcium, protein, and vitamin B12.',
      related_foods: 'Oats, Banana, Curd',
    },
    {
      food_name: 'Eggs',
      food_category: 'High-Protein Staples',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 50,
      supports_pieces: 1,
      calories: 78,
      protein: 6.3,
      carbohydrates: 0.6,
      fat: 5.3,
      description: 'Whole boiled egg offering complete amino acids, choline, and healthy fats.',
      related_foods: 'Bread, Milk, Vegetables',
    },
    {
      food_name: 'Vegetables',
      food_category: 'Mixed Produce',
      serving_size: 100,
      serving_unit: 'grams',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 48,
      protein: 2.2,
      carbohydrates: 9.6,
      fat: 0.4,
      description: 'Steamed seasonal mixed vegetables providing micronutrients, antioxidants, and fiber.',
      related_foods: 'Chapati, Dal, Rice',
    },
    {
      food_name: 'Oats',
      food_category: 'Whole Grains',
      serving_size: 100,
      serving_unit: 'grams',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 389,
      protein: 16.9,
      carbohydrates: 66.3,
      fat: 6.9,
      description: 'Dry rolled oats high in beta-glucan soluble fiber, complex carbs, and plant protein.',
      related_foods: 'Milk, Banana, Apple',
    },
    {
      food_name: 'Bread',
      food_category: 'Bakery & Grains',
      serving_size: 1,
      serving_unit: 'pieces',
      grams_per_unit: 30,
      supports_pieces: 1,
      calories: 79,
      protein: 3.6,
      carbohydrates: 13.8,
      fat: 1.1,
      description: 'Single whole-wheat bread slice supplying quick breakfast energy and grain fiber.',
      related_foods: 'Eggs, Milk, Banana',
    },
    {
      food_name: 'Curd',
      food_category: 'Dairy & Probiotics',
      serving_size: 100,
      serving_unit: 'grams',
      grams_per_unit: 100,
      supports_pieces: 0,
      calories: 61,
      protein: 3.5,
      carbohydrates: 4.7,
      fat: 3.3,
      description: 'Plain fermented yogurt supporting gut health with live cultures, protein, and calcium.',
      related_foods: 'Rice, Chapati, Sambar',
    },
  ];

  const insert = db.prepare(`
    INSERT INTO foods (
      food_name, food_category, serving_size, serving_unit, grams_per_unit,
      supports_pieces, calories, protein, carbohydrates, fat, description, related_foods
    ) VALUES (
      @food_name, @food_category, @serving_size, @serving_unit, @grams_per_unit,
      @supports_pieces, @calories, @protein, @carbohydrates, @fat, @description, @related_foods
    )
  `);

  const insertMany = db.transaction((items: Array<Omit<FoodItem, 'food_id'>>) => {
    for (const item of items) {
      insert.run(item);
    }
  });

  insertMany(initialFoods);
}

export function ensureUserSeeded(userId: string): void {
  const already = db
    .prepare('SELECT 1 FROM user_seeds WHERE user_id = ?')
    .get(userId);
  if (already) return;

  const existingMeals = db
    .prepare('SELECT COUNT(*) as count FROM meal_records WHERE user_id = ?')
    .get(userId) as { count: number };
  if (existingMeals.count > 0) {
    db.prepare('INSERT OR IGNORE INTO user_seeds (user_id, seeded_at) VALUES (?, ?)').run(
      userId,
      new Date().toISOString()
    );
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();

  const starterMeals: Array<Omit<MealRecord, 'meal_id'> & { user_id: string }> = [
    {
      user_id: userId,
      food_name: 'Idli',
      meal_category: 'Breakfast',
      quantity: 3,
      unit: 'pieces',
      calories: 174,
      protein: 6.0,
      carbohydrates: 34.8,
      fat: 0.6,
      date: today,
      time: '08:15',
      created_at: nowIso,
    },
    {
      user_id: userId,
      food_name: 'Sambar',
      meal_category: 'Breakfast',
      quantity: 150,
      unit: 'grams',
      calories: 97.5,
      protein: 4.2,
      carbohydrates: 15.6,
      fat: 2.1,
      date: today,
      time: '08:15',
      created_at: nowIso,
    },
    {
      user_id: userId,
      food_name: 'Rice',
      meal_category: 'Lunch',
      quantity: 200,
      unit: 'grams',
      calories: 260,
      protein: 5.4,
      carbohydrates: 56.4,
      fat: 0.6,
      date: today,
      time: '13:10',
      created_at: nowIso,
    },
    {
      user_id: userId,
      food_name: 'Dal',
      meal_category: 'Lunch',
      quantity: 150,
      unit: 'grams',
      calories: 174,
      protein: 11.4,
      carbohydrates: 29.4,
      fat: 1.2,
      date: today,
      time: '13:10',
      created_at: nowIso,
    },
    {
      user_id: userId,
      food_name: 'Apple',
      meal_category: 'Evening Snacks',
      quantity: 1,
      unit: 'pieces',
      calories: 95,
      protein: 0.5,
      carbohydrates: 25.1,
      fat: 0.3,
      date: today,
      time: '17:00',
      created_at: nowIso,
    },
    {
      user_id: userId,
      food_name: 'Chapati',
      meal_category: 'Dinner',
      quantity: 2,
      unit: 'pieces',
      calories: 208,
      protein: 6.2,
      carbohydrates: 41.0,
      fat: 2.4,
      date: today,
      time: '20:05',
      created_at: nowIso,
    },
    {
      user_id: userId,
      food_name: 'Vegetables',
      meal_category: 'Dinner',
      quantity: 150,
      unit: 'grams',
      calories: 72,
      protein: 3.3,
      carbohydrates: 14.4,
      fat: 0.6,
      date: today,
      time: '20:05',
      created_at: nowIso,
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO meal_records (
      user_id, food_name, meal_category, quantity, unit, calories, protein, carbohydrates, fat, date, time, created_at
    ) VALUES (
      @user_id, @food_name, @meal_category, @quantity, @unit, @calories, @protein, @carbohydrates, @fat, @date, @time, @created_at
    )
  `);

  const insertAll = db.transaction(
    (items: Array<Omit<MealRecord, 'meal_id'> & { user_id: string }>) => {
      for (const item of items) {
        stmt.run(item);
      }
      db.prepare('INSERT OR IGNORE INTO user_seeds (user_id, seeded_at) VALUES (?, ?)').run(
        userId,
        nowIso
      );
    }
  );

  insertAll(starterMeals);
}

export function getAllFoods(): FoodItem[] {
  return db.prepare('SELECT * FROM foods ORDER BY food_name ASC').all() as FoodItem[];
}

export function getFoodByName(foodName: string): FoodItem | undefined {
  return db.prepare('SELECT * FROM foods WHERE LOWER(food_name) = LOWER(?)').get(foodName.trim()) as
    | FoodItem
    | undefined;
}

export function calculateFoodNutrition(
  food: FoodItem,
  quantity: number,
  unit?: 'grams' | 'pieces' | 'ml'
): {
  selectedUnit: 'grams' | 'pieces' | 'ml';
  effectiveRatio: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  formulaNote: string;
} {
  const chosenUnit = unit || food.serving_unit;
  let ratio = quantity / food.serving_size;
  let formulaNote = `Reference: ${food.serving_size} ${food.serving_unit} → Selected: ${quantity} ${chosenUnit}`;

  if (food.serving_unit === 'pieces' && chosenUnit === 'grams') {
    const referenceGrams = food.serving_size * food.grams_per_unit;
    ratio = quantity / referenceGrams;
    formulaNote = `Reference: ${referenceGrams} grams (${food.serving_size} ${food.serving_unit}) → Selected: ${quantity} grams`;
  } else if (food.serving_unit === 'grams' && chosenUnit === 'pieces') {
    const referenceGrams = food.serving_size;
    const selectedGrams = quantity * food.grams_per_unit;
    ratio = selectedGrams / referenceGrams;
    formulaNote = `Reference: ${referenceGrams} grams → Selected: ${quantity} pieces (${selectedGrams}g)`;
  }

  const round1 = (val: number) => Math.round(val * 10) / 10;

  return {
    selectedUnit: chosenUnit,
    effectiveRatio: Math.round(ratio * 1000) / 1000,
    calories: round1(food.calories * ratio),
    protein: round1(food.protein * ratio),
    carbohydrates: round1(food.carbohydrates * ratio),
    fat: round1(food.fat * ratio),
    formulaNote,
  };
}

export function getMeals(userId: string, date?: string): MealRecord[] {
  ensureUserSeeded(userId);
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return db
      .prepare(
        'SELECT * FROM meal_records WHERE user_id = ? AND date = ? ORDER BY date DESC, time DESC, meal_id DESC'
      )
      .all(userId, date) as MealRecord[];
  }
  return db
    .prepare(
      'SELECT * FROM meal_records WHERE user_id = ? ORDER BY date DESC, time DESC, meal_id DESC'
    )
    .all(userId) as MealRecord[];
}

export function insertMeal(
  userId: string,
  input: {
    food_name: string;
    meal_category: MealCategory;
    quantity: number;
    unit: string;
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
    date: string;
    time: string;
  }
): MealRecord {
  ensureUserSeeded(userId);
  const created_at = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO meal_records (
        user_id, food_name, meal_category, quantity, unit, calories, protein, carbohydrates, fat, date, time, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      input.food_name,
      input.meal_category,
      input.quantity,
      input.unit,
      input.calories,
      input.protein,
      input.carbohydrates,
      input.fat,
      input.date,
      input.time,
      created_at
    );

  return db
    .prepare('SELECT * FROM meal_records WHERE meal_id = ? AND user_id = ?')
    .get(result.lastInsertRowid, userId) as MealRecord;
}

export function updateMeal(
  userId: string,
  mealId: number,
  input: {
    food_name: string;
    meal_category: MealCategory;
    quantity: number;
    unit: string;
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
    date: string;
    time: string;
  }
): MealRecord | undefined {
  const existing = db
    .prepare('SELECT * FROM meal_records WHERE meal_id = ? AND user_id = ?')
    .get(mealId, userId);
  if (!existing) return undefined;

  db.prepare(
    `UPDATE meal_records
     SET food_name = ?, meal_category = ?, quantity = ?, unit = ?,
         calories = ?, protein = ?, carbohydrates = ?, fat = ?, date = ?, time = ?
     WHERE meal_id = ? AND user_id = ?`
  ).run(
    input.food_name,
    input.meal_category,
    input.quantity,
    input.unit,
    input.calories,
    input.protein,
    input.carbohydrates,
    input.fat,
    input.date,
    input.time,
    mealId,
    userId
  );

  return db
    .prepare('SELECT * FROM meal_records WHERE meal_id = ? AND user_id = ?')
    .get(mealId, userId) as MealRecord;
}

export function deleteMeal(userId: string, mealId: number): boolean {
  const info = db
    .prepare('DELETE FROM meal_records WHERE meal_id = ? AND user_id = ?')
    .run(mealId, userId);
  return info.changes > 0;
}

export function saveLabelRecord(
  userId: string,
  input: {
    product_name: string;
    barcode: string;
    extracted_label_text: string;
    energy: string;
    protein: string;
    carbohydrates: string;
    total_fat: string;
    serving_size: string;
    ingredients: string;
  }
): SavedLabelRecord {
  const analysis_date = new Date().toISOString().slice(0, 10);
  const result = db
    .prepare(
      `INSERT INTO label_analysis (
        user_id, product_name, barcode, extracted_label_text, energy, protein, carbohydrates,
        total_fat, serving_size, ingredients, analysis_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      input.product_name,
      input.barcode,
      input.extracted_label_text,
      input.energy,
      input.protein,
      input.carbohydrates,
      input.total_fat,
      input.serving_size,
      input.ingredients,
      analysis_date
    );

  return db
    .prepare('SELECT * FROM label_analysis WHERE record_id = ? AND user_id = ?')
    .get(result.lastInsertRowid, userId) as SavedLabelRecord;
}

export function getSavedLabels(userId: string): SavedLabelRecord[] {
  return db
    .prepare('SELECT * FROM label_analysis WHERE user_id = ? ORDER BY record_id DESC LIMIT 20')
    .all(userId) as SavedLabelRecord[];
}

export function deleteSavedLabel(userId: string, recordId: number): boolean {
  const info = db
    .prepare('DELETE FROM label_analysis WHERE record_id = ? AND user_id = ?')
    .run(recordId, userId);
  return info.changes > 0;
}

export function saveContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): { message_id: number } {
  const created_at = new Date().toISOString();
  const info = db
    .prepare(
      'INSERT INTO contact_messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(input.name, input.email, input.subject, input.message, created_at);
  return { message_id: Number(info.lastInsertRowid) };
}
