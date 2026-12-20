import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import sharp from 'sharp';
import Tesseract from 'tesseract.js';
import { createServer as createViteServer } from 'vite';
import {
  createSignedGuestToken,
  verifyFirebaseIdToken,
  verifySignedGuestToken,
  type VerifiedSessionUser,
} from './src/auth/tokenVerifier';
import { createCookingRouter } from './src/routes/cookingRoutes';
import { createMealPlannerRouter } from './src/routes/mealPlannerRoutes';
import {
  calculateFoodNutrition,
  deleteMeal,
  deleteSavedLabel,
  getAllFoods,
  getFoodByName,
  getMeals,
  getSavedLabels,
  initializeDatabase,
  insertMeal,
  saveContactMessage,
  saveLabelRecord,
  updateMeal,
} from './src/db/database';
import type {
  CategorySummary,
  DashboardSummary,
  ImageCharacteristics,
  LabelParsedFields,
  MealCategory,
} from './src/types/smartMeal';

const PORT = 3000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB limit
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const VALID_CATEGORIES = new Set<MealCategory>(['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner']);
const GUEST_COOKIE_NAME = 'smart_meal_guest';

initializeDatabase();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

interface AuthenticatedRequest extends express.Request {
  sessionUser?: VerifiedSessionUser;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function hasValidCsrfOrigin(req: express.Request): boolean {
  if (req.headers['x-requested-with']) return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function resolveSessionUser(req: express.Request): Promise<VerifiedSessionUser | null> {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    const firebaseUser = await verifyFirebaseIdToken(bearer);
    if (firebaseUser) return firebaseUser;
    const guestUser = verifySignedGuestToken(bearer);
    if (guestUser) return guestUser;
  }

  const cookies = parseCookies(req.headers.cookie);
  const guestCookie = cookies[GUEST_COOKIE_NAME];
  if (guestCookie) {
    const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
    if (isMutation && !hasValidCsrfOrigin(req)) {
      return null;
    }
    return verifySignedGuestToken(guestCookie);
  }

  return null;
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const user = await resolveSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in or continue as guest.' });
    return;
  }
  req.sessionUser = user;
  next();
}

app.use('/api', createCookingRouter(requireAuth));
app.use('/api', createMealPlannerRouter(requireAuth));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPG, JPEG, and PNG images are supported.'));
    }
  },
});

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function classifyColorTone(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const spread = max - min;
  if (spread < 18) {
    return r > 190 ? 'Light Neutral / Cream' : r < 70 ? 'Dark Neutral' : 'Balanced Neutral';
  }
  if (g >= r && g >= b && g - r > 8) return 'Fresh Green-Dominant';
  if (r > g && g > b && r - b > 35) return 'Warm Golden / Amber';
  if (r > g + 25 && r > b + 25) return 'Warm Red-Orange';
  if (b > r && b > g) return 'Cool Blue-Tinted';
  return 'Mixed Natural Tones';
}

async function analyzeImageBuffer(buffer: Buffer, fileSizeBytes: number): Promise<ImageCharacteristics> {
  const image = sharp(buffer);
  const metadata = await image.metadata();
  const allowedFormats = new Set(['jpeg', 'jpg', 'png']);
  const format = (metadata.format || '').toLowerCase();

  if (!allowedFormats.has(format) || !metadata.width || !metadata.height) {
    throw new Error('Uploaded file could not be decoded as a valid JPG or PNG image.');
  }

  const stats = await image.stats();
  const rMean = stats.channels[0]?.mean ?? 128;
  const gMean = stats.channels[1]?.mean ?? rMean;
  const bMean = stats.channels[2]?.mean ?? rMean;

  const rStd = stats.channels[0]?.stdev ?? 0;
  const gStd = stats.channels[1]?.stdev ?? rStd;
  const bStd = stats.channels[2]?.stdev ?? rStd;

  const perceivedBrightness = 0.299 * rMean + 0.587 * gMean + 0.114 * bMean;
  const brightnessPercent = Math.round((perceivedBrightness / 255) * 100);
  const contrastSpread = Math.round(((rStd + gStd + bStd) / 3) * 10) / 10;

  const maxChannel = Math.max(rMean, gMean, bMean);
  const minChannel = Math.min(rMean, gMean, bMean);
  const saturationEstimate =
    maxChannel > 0 ? Math.round(((maxChannel - minChannel) / maxChannel) * 100) : 0;

  // Lightweight edge-variance sharpness metric on a 128x128 grayscale sample
  const { data: grayPixels, info } = await sharp(buffer)
    .resize(128, 128, { fit: 'inside' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let edgeSum = 0;
  let edgeCount = 0;
  for (let y = 1; y < info.height - 1; y++) {
    for (let x = 1; x < info.width - 1; x++) {
      const idx = y * info.width + x;
      const gx = Math.abs(grayPixels[idx + 1] - grayPixels[idx - 1]);
      const gy = Math.abs(grayPixels[idx + info.width] - grayPixels[idx - info.width]);
      edgeSum += gx + gy;
      edgeCount++;
    }
  }
  const sharpnessScore = edgeCount > 0 ? Math.round((edgeSum / edgeCount) * 10) / 10 : 0;

  const divisor = gcd(metadata.width, metadata.height);
  const aspectRatio = `${Math.round(metadata.width / divisor)}:${Math.round(metadata.height / divisor)}`;

  let lightingNote = 'Balanced ambient lighting detected.';
  if (brightnessPercent < 32) {
    lightingNote = 'Low ambient brightness detected; shadows may affect visible color accuracy.';
  } else if (brightnessPercent > 84) {
    lightingNote = 'High exposure / bright surface detected; highlights may reduce surface detail.';
  }

  return {
    width: metadata.width,
    height: metadata.height,
    format: format.toUpperCase(),
    colorSpace: (metadata.space || 'srgb').toUpperCase(),
    fileSizeBytes,
    aspectRatio,
    meanRGB: {
      r: Math.round(rMean),
      g: Math.round(gMean),
      b: Math.round(bMean),
    },
    dominantHex: rgbToHex(rMean, gMean, bMean),
    brightnessPercent,
    contrastSpread,
    saturationEstimate,
    dominantTone: classifyColorTone(rMean, gMean, bMean),
    sharpnessScore,
    lightingNote,
  };
}

function parseNutritionLabelText(text: string): LabelParsedFields {
  const clean = text.replace(/\r/g, '\n');

  const matchOne = (patterns: RegExp[]): string => {
    for (const re of patterns) {
      const m = clean.match(re);
      if (m && m[1]) {
        return m[1].trim();
      }
    }
    return '';
  };

  const energy = matchOne([
    /(?:calories|energy)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:kcal|kj|cal)?)/i,
    /([0-9]+(?:\.[0-9]+)?\s*(?:kcal|kj))/i,
  ]);

  const protein = matchOne([
    /protein\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*g)/i,
    /protein\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const carbohydrates = matchOne([
    /(?:total\s+carbohydrate(?:s)?|carbohydrate(?:s)?|carbs)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*g)/i,
    /(?:total\s+carbohydrate(?:s)?|carbohydrate(?:s)?)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const totalFat = matchOne([
    /(?:total\s+fat|fat)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*g)/i,
    /(?:total\s+fat|fat)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const servingSize = matchOne([
    /serving\s*size\s*[:\-]?\s*([^\n]{2,30})/i,
    /per\s*serve\s*[:\-]?\s*([^\n]{2,25})/i,
  ]);

  const ingredientsMatch = clean.match(/ingredients\s*[:\-]?\s*([\s\S]{5,240}?)(?:\n\n|nutrition|$)/i);
  const ingredients = ingredientsMatch ? ingredientsMatch[1].replace(/\n+/g, ' ').trim() : '';

  const barcodeMatch = clean.match(/\b([0-9]{8,14})\b/);
  const detectedBarcode = barcodeMatch ? barcodeMatch[1] : '';

  return {
    energy,
    protein,
    carbohydrates,
    totalFat,
    servingSize,
    ingredients,
    detectedBarcode,
  };
}

function resolveSampleImageBuffer(sampleName: string): { buffer: Buffer; size: number } {
  const safeBase = path.basename(sampleName);
  const fullPath = path.resolve(process.cwd(), 'src/assets/images', safeBase);
  if (!fullPath.startsWith(path.resolve(process.cwd(), 'src/assets/images')) || !fs.existsSync(fullPath)) {
    throw new Error('Selected sample image was not found.');
  }
  const buffer = fs.readFileSync(fullPath);
  return { buffer, size: buffer.length };
}

function handleSingleUpload(req: express.Request, res: express.Response): Promise<void> {
  return new Promise((resolve, reject) => {
    upload.single('image')(req, res, (err: unknown) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', application: 'SMART MEAL' });
});

// Get all reference foods
app.get('/api/foods', (_req, res) => {
  try {
    const foods = getAllFoods();
    res.json({ foods });
  } catch {
    res.status(500).json({ error: 'Unable to load food reference database.' });
  }
});

// Guest / Anonymous session endpoints (used when Firebase Anonymous Auth is disabled or unavailable)
app.post('/api/auth/guest', (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const existing = cookies[GUEST_COOKIE_NAME]
    ? verifySignedGuestToken(cookies[GUEST_COOKIE_NAME])
    : null;
  const { token, uid } = createSignedGuestToken(existing?.uid);

  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieAttrs = [
    `${GUEST_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=604800',
    isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax',
  ].join('; ');

  res.setHeader('Set-Cookie', cookieAttrs);
  res.json({
    uid,
    isGuest: true,
    displayName: 'Guest User',
    token,
  });
});

app.get('/api/auth/guest/session', async (req, res) => {
  const user = await resolveSessionUser(req);
  if (!user || user.provider !== 'guest') {
    res.json({ authenticated: false });
    return;
  }
  const { token } = createSignedGuestToken(user.uid);
  res.json({
    authenticated: true,
    uid: user.uid,
    isGuest: true,
    displayName: 'Guest User',
    token,
  });
});

app.post('/api/auth/logout', (req, res) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const clearAttrs = [
    `${GUEST_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax',
  ].join('; ');
  res.setHeader('Set-Cookie', clearAttrs);
  res.json({ loggedOut: true });
});

// Module 1: Food Image Upload & Analysis (Honest: no fake AI predictions)
app.post('/api/foods/analyze', async (req, res) => {
  try {
    await handleSingleUpload(req, res);

    let buffer: Buffer;
    let fileSize: number;

    if (req.file) {
      buffer = req.file.buffer;
      fileSize = req.file.size;
    } else if (typeof req.body?.sampleImage === 'string' && req.body.sampleImage.trim()) {
      const sample = resolveSampleImageBuffer(req.body.sampleImage.trim());
      buffer = sample.buffer;
      fileSize = sample.size;
    } else {
      res.status(400).json({ error: 'Please upload a valid JPG, JPEG, or PNG food image.' });
      return;
    }

    const imageProperties = await analyzeImageBuffer(buffer, fileSize);
    const selectedFoodName =
      typeof req.body?.selectedFood === 'string' ? req.body.selectedFood.trim() : '';

    const selectedFoodDetails = selectedFoodName ? getFoodByName(selectedFoodName) || null : null;
    const allFoods = getAllFoods();

    let relatedFoodDetails: ReturnType<typeof getAllFoods> = [];
    if (selectedFoodDetails) {
      const relatedNames = selectedFoodDetails.related_foods
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      relatedFoodDetails = allFoods.filter((f) => relatedNames.includes(f.food_name.toLowerCase()));
    }

    res.json({
      modelAvailable: false,
      modelNotice:
        'No trained TensorFlow/Keras food recognition model is active in this environment. Select the matching food item below to inspect verified nutrition and food details instead of simulated AI guesses.',
      predictedFood: null,
      confidence: null,
      imageProperties,
      selectedFoodDetails,
      relatedFoodDetails,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to process uploaded food image.';
    res.status(400).json({ error: message });
  }
});

// Module 2: Nutrition Calculation
app.post('/api/nutrition/calculate', (req, res) => {
  const { foodName, quantity, unit } = req.body ?? {};
  if (typeof foodName !== 'string' || !foodName.trim()) {
    res.status(400).json({ error: 'Please select a valid food item.' });
    return;
  }

  const parsedQty = Number(quantity);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedQty > 50000) {
    res.status(400).json({ error: 'Quantity must be a positive number up to 50,000.' });
    return;
  }

  const food = getFoodByName(foodName);
  if (!food) {
    res.status(404).json({ error: 'Selected food item was not found in the reference database.' });
    return;
  }

  const requestedUnit = unit === 'grams' || unit === 'pieces' || unit === 'ml' ? unit : food.serving_unit;
  if (requestedUnit === 'pieces' && !food.supports_pieces) {
    res.status(400).json({
      error: `${food.food_name} is measured in ${food.serving_unit} and does not support piece-based units.`,
    });
    return;
  }
  if (food.serving_unit === 'ml' && requestedUnit !== 'ml') {
    res.status(400).json({ error: `${food.food_name} is measured in milliliters (ml).` });
    return;
  }

  const calc = calculateFoodNutrition(food, parsedQty, requestedUnit);
  res.json({
    food,
    selectedQuantity: parsedQty,
    ...calc,
  });
});

// Module 3: Freshness & Food Appearance Observations (No fake safety certification)
app.post('/api/freshness/analyze', async (req, res) => {
  try {
    await handleSingleUpload(req, res);

    let buffer: Buffer;
    let fileSize: number;

    if (req.file) {
      buffer = req.file.buffer;
      fileSize = req.file.size;
    } else if (typeof req.body?.sampleImage === 'string' && req.body.sampleImage.trim()) {
      const sample = resolveSampleImageBuffer(req.body.sampleImage.trim());
      buffer = sample.buffer;
      fileSize = sample.size;
    } else {
      res.status(400).json({ error: 'Please upload a valid JPG, JPEG, or PNG image to inspect.' });
      return;
    }

    const imageProperties = await analyzeImageBuffer(buffer, fileSize);
    const observations: string[] = [
      `Measured image resolution is ${imageProperties.width} × ${imageProperties.height} px (${imageProperties.format}, ${imageProperties.colorSpace}).`,
      `Mean RGB channel distribution is R:${imageProperties.meanRGB.r}, G:${imageProperties.meanRGB.g}, B:${imageProperties.meanRGB.b} (${imageProperties.dominantTone}).`,
      `Perceived frame brightness is ${imageProperties.brightnessPercent}% with ${imageProperties.contrastSpread} channel contrast spread and ${imageProperties.saturationEstimate}% color saturation.`,
      imageProperties.lightingNote,
      imageProperties.sharpnessScore >= 18
        ? `Edge detail score (${imageProperties.sharpnessScore}) indicates crisp surface texture visibility.`
        : `Edge detail score (${imageProperties.sharpnessScore}) indicates softer surface focus or smooth textures.`,
    ];

    res.json({
      freshnessModelAvailable: false,
      modelNotice:
        'No validated freshness classification model is integrated. Displaying direct pixel-level appearance observations instead of simulated freshness predictions.',
      safetyWarning:
        'Image-based freshness observations are not a food-safety test. Lighting, camera quality, packaging and food variety can affect the results. Always follow proper food-storage practices and do not rely on this analysis alone to decide whether food is safe.',
      imageProperties,
      observations,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to analyze food appearance.';
    res.status(400).json({ error: message });
  }
});

// Module 4: Packaged Food Label OCR & Barcode Analysis
app.post('/api/labels/analyze', async (req, res) => {
  try {
    await handleSingleUpload(req, res);

    let buffer: Buffer;
    let fileSize: number;

    if (req.file) {
      buffer = req.file.buffer;
      fileSize = req.file.size;
    } else if (typeof req.body?.sampleImage === 'string' && req.body.sampleImage.trim()) {
      const sample = resolveSampleImageBuffer(req.body.sampleImage.trim());
      buffer = sample.buffer;
      fileSize = sample.size;
    } else {
      res.status(400).json({ error: 'Please upload a valid JPG, JPEG, or PNG packaged label image.' });
      return;
    }

    const imageProperties = await analyzeImageBuffer(buffer, fileSize);

    // Preprocess label image for clearer OCR contrast
    const ocrBuffer = await sharp(buffer)
      .resize({ width: 1400, withoutEnlargement: false })
      .grayscale()
      .normalize()
      .png()
      .toBuffer();

    const ocrResult = await Tesseract.recognize(ocrBuffer, 'eng');
    const extractedText = (ocrResult.data.text || '').trim();
    const parsedFields = parseNutritionLabelText(extractedText);

    const manualBarcode =
      typeof req.body?.manualBarcode === 'string' ? req.body.manualBarcode.trim() : '';
    if (manualBarcode && !parsedFields.detectedBarcode) {
      parsedFields.detectedBarcode = manualBarcode;
    }

    res.json({
      extractedText:
        extractedText ||
        'No readable text detected by OCR. Try a brighter, closer photo or enter/correct the fields manually below.',
      parsedFields,
      barcodeLookupAvailable: false,
      barcodeLookupNotice:
        'A live external barcode product database is not connected in this prototype. You can manually enter or edit a barcode number to record it with your verified label extraction.',
      ocrWarning:
        'OCR results may contain errors. Always verify extracted information against the original product packaging.',
      imageProperties,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to extract label text.';
    res.status(400).json({ error: message });
  }
});

app.get('/api/labels', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    res.json({ records: getSavedLabels(req.sessionUser!.uid) });
  } catch {
    res.status(500).json({ error: 'Unable to fetch saved label records.' });
  }
});

app.post('/api/labels/save', requireAuth, (req: AuthenticatedRequest, res) => {
  const {
    productName,
    barcode,
    extractedText,
    energy,
    protein,
    carbohydrates,
    totalFat,
    servingSize,
    ingredients,
  } = req.body ?? {};

  if (typeof productName !== 'string' || !productName.trim()) {
    res.status(400).json({ error: 'Product name is required to save label analysis.' });
    return;
  }

  const cleanBarcode = typeof barcode === 'string' ? barcode.trim() : '';
  if (cleanBarcode && !/^[0-9A-Za-z\- ]{4,32}$/.test(cleanBarcode)) {
    res.status(400).json({ error: 'Barcode must be 4–32 alphanumeric characters or digits.' });
    return;
  }

  const saved = saveLabelRecord(req.sessionUser!.uid, {
    product_name: productName.trim().slice(0, 120),
    barcode: cleanBarcode,
    extracted_label_text: typeof extractedText === 'string' ? extractedText.trim().slice(0, 5000) : '',
    energy: typeof energy === 'string' ? energy.trim().slice(0, 60) : '',
    protein: typeof protein === 'string' ? protein.trim().slice(0, 60) : '',
    carbohydrates: typeof carbohydrates === 'string' ? carbohydrates.trim().slice(0, 60) : '',
    total_fat: typeof totalFat === 'string' ? totalFat.trim().slice(0, 60) : '',
    serving_size: typeof servingSize === 'string' ? servingSize.trim().slice(0, 80) : '',
    ingredients: typeof ingredients === 'string' ? ingredients.trim().slice(0, 1000) : '',
  });

  res.status(201).json({ record: saved });
});

app.delete('/api/labels/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid label record ID.' });
    return;
  }
  const deleted = deleteSavedLabel(req.sessionUser!.uid, id);
  if (!deleted) {
    res.status(404).json({ error: 'Label record not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Module 5: Diet Tracker CRUD
app.get('/api/meals', requireAuth, (req: AuthenticatedRequest, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ error: 'Date must use YYYY-MM-DD format.' });
    return;
  }
  const meals = getMeals(req.sessionUser!.uid, date);
  res.json({ meals });
});

app.post('/api/meals', requireAuth, (req: AuthenticatedRequest, res) => {
  const { foodName, mealCategory, quantity, unit, date, time } = req.body ?? {};

  if (typeof foodName !== 'string' || !foodName.trim()) {
    res.status(400).json({ error: 'Food name is required.' });
    return;
  }
  if (!VALID_CATEGORIES.has(mealCategory)) {
    res.status(400).json({
      error: 'Meal category must be Breakfast, Lunch, Evening Snacks, or Dinner.',
    });
    return;
  }

  const parsedQty = Number(quantity);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedQty > 50000) {
    res.status(400).json({ error: 'Serving quantity must be a positive number up to 50,000.' });
    return;
  }

  const mealDate =
    typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : new Date().toISOString().slice(0, 10);
  const mealTime =
    typeof time === 'string' && /^\d{2}:\d{2}$/.test(time)
      ? time
      : new Date().toTimeString().slice(0, 5);

  const food = getFoodByName(foodName);
  let calories = Number(req.body?.calories);
  let protein = Number(req.body?.protein);
  let carbohydrates = Number(req.body?.carbohydrates);
  let fat = Number(req.body?.fat);
  let chosenUnit = unit === 'grams' || unit === 'pieces' || unit === 'ml' ? unit : 'grams';

  if (food) {
    const safeUnit =
      chosenUnit === 'pieces' && !food.supports_pieces
        ? food.serving_unit
        : food.serving_unit === 'ml'
        ? 'ml'
        : chosenUnit;
    const calc = calculateFoodNutrition(food, parsedQty, safeUnit);
    calories = calc.calories;
    protein = calc.protein;
    carbohydrates = calc.carbohydrates;
    fat = calc.fat;
    chosenUnit = calc.selectedUnit;
  } else {
    if (
      !Number.isFinite(calories) ||
      calories < 0 ||
      !Number.isFinite(protein) ||
      protein < 0 ||
      !Number.isFinite(carbohydrates) ||
      carbohydrates < 0 ||
      !Number.isFinite(fat) ||
      fat < 0
    ) {
      res.status(400).json({
        error: 'Custom foods require valid non-negative calories, protein, carbohydrates, and fat.',
      });
      return;
    }
  }

  const created = insertMeal(req.sessionUser!.uid, {
    food_name: food ? food.food_name : foodName.trim().slice(0, 80),
    meal_category: mealCategory,
    quantity: parsedQty,
    unit: chosenUnit,
    calories: Math.round(calories * 10) / 10,
    protein: Math.round(protein * 10) / 10,
    carbohydrates: Math.round(carbohydrates * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    date: mealDate,
    time: mealTime,
  });

  res.status(201).json({ meal: created });
});

app.put('/api/meals/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const mealId = Number(req.params.id);
  if (!Number.isInteger(mealId) || mealId <= 0) {
    res.status(400).json({ error: 'Invalid meal ID.' });
    return;
  }

  const { foodName, mealCategory, quantity, unit, date, time } = req.body ?? {};
  if (typeof foodName !== 'string' || !foodName.trim()) {
    res.status(400).json({ error: 'Food name is required.' });
    return;
  }
  if (!VALID_CATEGORIES.has(mealCategory)) {
    res.status(400).json({
      error: 'Meal category must be Breakfast, Lunch, Evening Snacks, or Dinner.',
    });
    return;
  }
  const parsedQty = Number(quantity);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedQty > 50000) {
    res.status(400).json({ error: 'Serving quantity must be a positive number up to 50,000.' });
    return;
  }
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ error: 'Valid YYYY-MM-DD date is required.' });
    return;
  }
  if (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) {
    res.status(400).json({ error: 'Valid HH:MM time is required.' });
    return;
  }

  const food = getFoodByName(foodName);
  let calories = Number(req.body?.calories);
  let protein = Number(req.body?.protein);
  let carbohydrates = Number(req.body?.carbohydrates);
  let fat = Number(req.body?.fat);
  let chosenUnit = unit === 'grams' || unit === 'pieces' || unit === 'ml' ? unit : 'grams';

  if (food) {
    const safeUnit =
      chosenUnit === 'pieces' && !food.supports_pieces
        ? food.serving_unit
        : food.serving_unit === 'ml'
        ? 'ml'
        : chosenUnit;
    const calc = calculateFoodNutrition(food, parsedQty, safeUnit);
    calories = calc.calories;
    protein = calc.protein;
    carbohydrates = calc.carbohydrates;
    fat = calc.fat;
    chosenUnit = calc.selectedUnit;
  } else if (
    !Number.isFinite(calories) ||
    calories < 0 ||
    !Number.isFinite(protein) ||
    protein < 0 ||
    !Number.isFinite(carbohydrates) ||
    carbohydrates < 0 ||
    !Number.isFinite(fat) ||
    fat < 0
  ) {
    res.status(400).json({ error: 'Nutrition values must be valid non-negative numbers.' });
    return;
  }

  const updated = updateMeal(req.sessionUser!.uid, mealId, {
    food_name: food ? food.food_name : foodName.trim().slice(0, 80),
    meal_category: mealCategory,
    quantity: parsedQty,
    unit: chosenUnit,
    calories: Math.round(calories * 10) / 10,
    protein: Math.round(protein * 10) / 10,
    carbohydrates: Math.round(carbohydrates * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    date,
    time,
  });

  if (!updated) {
    res.status(404).json({ error: 'Meal entry not found.' });
    return;
  }

  res.json({ meal: updated });
});

app.delete('/api/meals/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const mealId = Number(req.params.id);
  if (!Number.isInteger(mealId) || mealId <= 0) {
    res.status(400).json({ error: 'Invalid meal ID.' });
    return;
  }
  const deleted = deleteMeal(req.sessionUser!.uid, mealId);
  if (!deleted) {
    res.status(404).json({ error: 'Meal entry not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Dashboard Aggregation (calculated directly from saved SQLite meal_records)
app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const requestedDate =
    typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : new Date().toISOString().slice(0, 10);

  const dayMeals = getMeals(req.sessionUser!.uid, requestedDate);
  const allRecentMeals = getMeals(req.sessionUser!.uid).slice(0, 8);

  const categories: MealCategory[] = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];
  const summaryMap = new Map<MealCategory, CategorySummary>();
  for (const cat of categories) {
    summaryMap.set(cat, {
      category: cat,
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      mealCount: 0,
    });
  }

  const round1 = (n: number) => Math.round(n * 10) / 10;

  let totalCal = 0;
  let totalPro = 0;
  let totalCarb = 0;
  let totalFat = 0;

  for (const meal of dayMeals) {
    totalCal += meal.calories;
    totalPro += meal.protein;
    totalCarb += meal.carbohydrates;
    totalFat += meal.fat;

    const entry = summaryMap.get(meal.meal_category);
    if (entry) {
      entry.calories = round1(entry.calories + meal.calories);
      entry.protein = round1(entry.protein + meal.protein);
      entry.carbohydrates = round1(entry.carbohydrates + meal.carbohydrates);
      entry.fat = round1(entry.fat + meal.fat);
      entry.mealCount += 1;
    }
  }

  const payload: DashboardSummary = {
    date: requestedDate,
    totals: {
      calories: round1(totalCal),
      protein: round1(totalPro),
      carbohydrates: round1(totalCarb),
      fat: round1(totalFat),
      mealCount: dayMeals.length,
    },
    byCategory: categories.map((cat) => summaryMap.get(cat)!),
    recentMeals: allRecentMeals,
  };

  res.json(payload);
});

// Contact form endpoint
app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body ?? {};
  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    return;
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (typeof subject !== 'string' || subject.trim().length < 3) {
    res.status(400).json({ error: 'Please enter a subject.' });
    return;
  }
  if (typeof message !== 'string' || message.trim().length < 10) {
    res.status(400).json({ error: 'Please write a message of at least 10 characters.' });
    return;
  }

  const saved = saveContactMessage({
    name: name.trim().slice(0, 100),
    email: email.trim().slice(0, 150),
    subject: subject.trim().slice(0, 150),
    message: message.trim().slice(0, 2000),
  });

  res.status(201).json({
    success: true,
    messageId: saved.message_id,
    notice: 'Your inquiry has been recorded in the SMART MEAL SQLite database.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART MEAL server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
