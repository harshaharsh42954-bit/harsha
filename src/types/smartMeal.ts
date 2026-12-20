export type PageId =
  | 'home'
  | 'about'
  | 'freshness-analysis'
  | 'label-scanner'
  | 'diet-tracker'
  | 'contact';

export type MealCategory = 'Breakfast' | 'Lunch' | 'Evening Snacks' | 'Dinner';

export interface FoodItem {
  food_id: number;
  food_name: string;
  food_category: string;
  serving_size: number;
  serving_unit: 'grams' | 'pieces' | 'ml';
  grams_per_unit: number;
  supports_pieces: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  description: string;
  related_foods: string;
}

export interface NutritionCalculationResult {
  food: FoodItem;
  selectedQuantity: number;
  selectedUnit: 'grams' | 'pieces' | 'ml';
  effectiveRatio: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  formulaNote: string;
}

export interface ImageCharacteristics {
  width: number;
  height: number;
  format: string;
  colorSpace: string;
  fileSizeBytes: number;
  aspectRatio: string;
  meanRGB: { r: number; g: number; b: number };
  dominantHex: string;
  brightnessPercent: number;
  contrastSpread: number;
  saturationEstimate: number;
  dominantTone: string;
  sharpnessScore: number;
  lightingNote: string;
}

export interface FoodImageAnalysisResponse {
  modelAvailable: boolean;
  modelNotice: string;
  predictedFood: string | null;
  confidence: number | null;
  imageProperties: ImageCharacteristics;
  selectedFoodDetails: FoodItem | null;
  relatedFoodDetails: FoodItem[];
}

export interface FreshnessAnalysisResponse {
  freshnessModelAvailable: boolean;
  modelNotice: string;
  safetyWarning: string;
  imageProperties: ImageCharacteristics;
  observations: string[];
}

export interface LabelParsedFields {
  energy: string;
  protein: string;
  carbohydrates: string;
  totalFat: string;
  servingSize: string;
  ingredients: string;
  detectedBarcode: string;
}

export interface LabelAnalysisResponse {
  extractedText: string;
  parsedFields: LabelParsedFields;
  barcodeLookupAvailable: boolean;
  barcodeLookupNotice: string;
  ocrWarning: string;
  imageProperties: ImageCharacteristics;
}

export interface SavedLabelRecord {
  record_id: number;
  product_name: string;
  barcode: string;
  extracted_label_text: string;
  energy: string;
  protein: string;
  carbohydrates: string;
  total_fat: string;
  serving_size: string;
  ingredients: string;
  analysis_date: string;
}

export interface MealRecord {
  meal_id: number;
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
  created_at: string;
}

export interface CategorySummary {
  category: MealCategory;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  mealCount: number;
}

export interface DashboardSummary {
  date: string;
  totals: {
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
    mealCount: number;
  };
  byCategory: CategorySummary[];
  recentMeals: MealRecord[];
}
