import express from 'express';
import multer from 'multer';
import {
  analyzeFoodNutritionFromImage,
  isGeminiConfigured,
} from '../ai/geminiClient';
import {
  addMealPlanToShoppingList,
  addPlannedMeal,
  addShoppingItems,
  cancelSubscription,
  createFamilyGroup,
  createNotification,
  deletePlannedMeal,
  deleteShoppingItem,
  getFamilyAllergensForUser,
  getFamilyGroupsForUser,
  getFavorites,
  getNotifications,
  getPlannedMeals,
  getRecipeById,
  getRecommendedRecipes,
  getShoppingListItems,
  getSubscription,
  getUserProfile,
  initializeCookingPlatformDb,
  joinFamilyGroupByCode,
  markNotificationsRead,
  recordInteraction,
  saveSupportFeedback,
  saveUserProfile,
  shareRecipeWithFamily,
  toggleFavorite,
  updatePlannedMeal,
  updateShoppingItem,
} from '../db/cookingDb';
import type {
  AllergenId,
  CookingExperience,
  DietaryPreference,
  EquipmentId,
  PlanMealType,
  ShoppingCategory,
} from '../types/cookingPlatform';
import type { VerifiedSessionUser } from '../auth/tokenVerifier';

export interface AuthReq extends express.Request {
  sessionUser?: VerifiedSessionUser;
}

const VALID_DIETS = new Set<DietaryPreference>([
  'vegan',
  'vegetarian',
  'balanced',
  'meat_focused',
  'carnivore_keto',
]);

const VALID_EXPERIENCE = new Set<CookingExperience>([
  'beginner',
  'casual',
  'confident',
  'advanced',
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

const VALID_EQUIPMENT = new Set<EquipmentId>([
  'stovetop',
  'oven',
  'microwave',
  'instant_pot',
  'air_fryer',
  'blender_mixer',
  'slow_cooker',
  'grill',
  'smoker',
]);

const VALID_PLAN_MEALS = new Set<PlanMealType>(['Breakfast', 'Lunch', 'Dinner', 'Snacks']);

const VALID_SHOPPING_CATS = new Set<ShoppingCategory>([
  'Vegetables',
  'Fruits',
  'Dairy',
  'Meat',
  'Grains',
  'Spices',
  'Other',
]);

const snapUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (allowed.has(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Please upload a JPG, PNG, or WEBP image file.'));
    }
  },
});

export function createCookingRouter(
  requireAuth: (req: AuthReq, res: express.Response, next: express.NextFunction) => Promise<void>
): express.Router {
  initializeCookingPlatformDb();
  const router = express.Router();

  // Public status check (exposes no secrets)
  router.get('/platform/status', (_req, res) => {
    res.json({
      aiConfigured: isGeminiConfigured(),
      paymentConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    });
  });

  // Profile & Onboarding
  router.get('/profile', requireAuth, (req: AuthReq, res) => {
    const u = req.sessionUser!;
    const profile = getUserProfile(u.uid, u.name || 'Chef', null);
    res.json({ profile });
  });

  router.put('/profile', requireAuth, (req: AuthReq, res) => {
    const u = req.sessionUser!;
    const body = req.body ?? {};

    const cleanChallenges = Array.isArray(body.cookingChallenges)
      ? body.cookingChallenges.map((c: unknown) => String(c).slice(0, 40)).slice(0, 10)
      : undefined;

    const cleanAllergies = Array.isArray(body.allergies)
      ? (body.allergies
          .map((a: unknown) => String(a))
          .filter((a: string) => VALID_ALLERGENS.has(a as AllergenId)) as AllergenId[])
      : undefined;

    const cleanEquipment = Array.isArray(body.equipment)
      ? (body.equipment
          .map((e: unknown) => String(e))
          .filter((e: string) => VALID_EQUIPMENT.has(e as EquipmentId)) as EquipmentId[])
      : undefined;

    const profile = saveUserProfile(u.uid, {
      displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
      avatarUrl: typeof body.avatarUrl === 'string' || body.avatarUrl === null ? body.avatarUrl : undefined,
      householdSize: body.householdSize !== undefined ? Number(body.householdSize) : undefined,
      householdLabel: typeof body.householdLabel === 'string' ? body.householdLabel : undefined,
      cookingChallenges: cleanChallenges,
      cookingExperience: VALID_EXPERIENCE.has(body.cookingExperience)
        ? body.cookingExperience
        : undefined,
      dietaryPreference: VALID_DIETS.has(body.dietaryPreference)
        ? body.dietaryPreference
        : undefined,
      allergies: cleanAllergies,
      equipment: cleanEquipment,
      onboardingCompleted:
        typeof body.onboardingCompleted === 'boolean' ? body.onboardingCompleted : undefined,
      notificationPrefs:
        body.notificationPrefs && typeof body.notificationPrefs === 'object'
          ? body.notificationPrefs
          : undefined,
      privacyPrefs:
        body.privacyPrefs && typeof body.privacyPrefs === 'object' ? body.privacyPrefs : undefined,
    });

    if (body.onboardingCompleted === true) {
      createNotification(
        u.uid,
        'personalization',
        'Your Kitchen Profile Is Ready',
        `Personalized ${profile.dietaryPreference.replace('_', ' ')} recommendations are active${
          profile.allergies.length > 0 ? ` with strict exclusion of ${profile.allergies.length} allergen(s).` : '.'
        }`
      );
    }

    res.json({ profile });
  });

  // Recipes & Personalized Recommendations
  router.get('/recipes', requireAuth, (req: AuthReq, res) => {
    const u = req.sessionUser!;
    const maxTimeRaw = Number(req.query.maxTime);
    const maxCalRaw = Number(req.query.maxCalories);
    const dietOnly = VALID_DIETS.has(req.query.dietOnly as DietaryPreference)
      ? (req.query.dietOnly as DietaryPreference)
      : undefined;

    const recipes = getRecommendedRecipes(u.uid, {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      collection: typeof req.query.collection === 'string' ? req.query.collection : undefined,
      maxTime: Number.isFinite(maxTimeRaw) && maxTimeRaw > 0 ? maxTimeRaw : undefined,
      maxCalories: Number.isFinite(maxCalRaw) && maxCalRaw > 0 ? maxCalRaw : undefined,
      difficulty: typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined,
      dietOnly,
      includeFamilyAllergens: req.query.includeFamilyAllergens === 'true',
      excludeSkipped: req.query.excludeSkipped === 'true',
    });

    const profile = getUserProfile(u.uid);
    const familyAllergens = req.query.includeFamilyAllergens === 'true' ? getFamilyAllergensForUser(u.uid) : [];
    const activeAllergens = Array.from(new Set([...profile.allergies, ...familyAllergens]));

    res.json({ recipes, activeAllergens });
  });

  router.get('/recipes/:id', requireAuth, (req: AuthReq, res) => {
    const recipeId = Number(req.params.id);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Invalid recipe ID.' });
      return;
    }
    const recipe = getRecipeById(req.sessionUser!.uid, recipeId);
    if (!recipe) {
      res.status(404).json({ error: 'Recipe not found.' });
      return;
    }
    recordInteraction(req.sessionUser!.uid, recipeId, 'view');
    res.json({ recipe });
  });

  router.post('/recipes/:id/favorite', requireAuth, (req: AuthReq, res) => {
    const recipeId = Number(req.params.id);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Invalid recipe ID.' });
      return;
    }
    const rec = getRecipeById(req.sessionUser!.uid, recipeId);
    if (!rec) {
      res.status(404).json({ error: 'Recipe not found.' });
      return;
    }
    const result = toggleFavorite(req.sessionUser!.uid, recipeId);
    res.json(result);
  });

  router.post('/recipes/:id/interact', requireAuth, (req: AuthReq, res) => {
    const recipeId = Number(req.params.id);
    const action = req.body?.action;
    if (
      !Number.isInteger(recipeId) ||
      recipeId <= 0 ||
      !['view', 'like', 'skip', 'plan', 'cook'].includes(action)
    ) {
      res.status(400).json({ error: 'Invalid recipe interaction.' });
      return;
    }
    recordInteraction(req.sessionUser!.uid, recipeId, action);
    res.json({ recorded: true });
  });

  router.get('/favorites', requireAuth, (req: AuthReq, res) => {
    const favorites = getFavorites(req.sessionUser!.uid);
    res.json({ favorites });
  });

  // AI Food, Vegetable & Fruit Nutrition Scan (upload-only image analysis)
  router.post('/nutrition-scan/analyze', requireAuth, async (req: AuthReq, res) => {
    try {
      await new Promise<void>((resolve, reject) => {
        snapUpload.single('image')(req, res, (err: unknown) => (err ? reject(err) : resolve()));
      });

      if (!req.file) {
        res.status(400).json({ error: 'Please upload an image of a food, vegetable, or fruit first.' });
        return;
      }

      const result = await analyzeFoodNutritionFromImage(req.file.buffer, req.file.mimetype);
      res.json({
        aiUsed: true,
        ...result,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to analyze food nutrition from image.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message, aiConfigured: isGeminiConfigured() });
    }
  });

  // Meal Plan CRUD & Allergen-Safe Auto Generator
  router.get('/meal-plan', requireAuth, (req: AuthReq, res) => {
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    const meals = getPlannedMeals(req.sessionUser!.uid, from, to);
    res.json({ meals });
  });

  router.post('/meal-plan', requireAuth, (req: AuthReq, res) => {
    const { recipeId, customTitle, date, mealType, servings, calories, notes } = req.body ?? {};
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Valid YYYY-MM-DD date is required.' });
      return;
    }
    if (!VALID_PLAN_MEALS.has(mealType)) {
      res.status(400).json({ error: 'Meal type must be Breakfast, Lunch, Dinner, or Snacks.' });
      return;
    }
    const meal = addPlannedMeal(req.sessionUser!.uid, {
      recipeId: recipeId ? Number(recipeId) : null,
      customTitle: typeof customTitle === 'string' ? customTitle : undefined,
      date,
      mealType,
      servings: servings ? Number(servings) : undefined,
      calories: calories !== undefined ? Number(calories) : undefined,
      notes: typeof notes === 'string' ? notes : undefined,
    });
    res.status(201).json({ meal });
  });

  router.put('/meal-plan/:id', requireAuth, (req: AuthReq, res) => {
    const plannedId = Number(req.params.id);
    if (!Number.isInteger(plannedId) || plannedId <= 0) {
      res.status(400).json({ error: 'Invalid planned meal ID.' });
      return;
    }
    const updated = updatePlannedMeal(req.sessionUser!.uid, plannedId, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Planned meal not found.' });
      return;
    }
    res.json({ meal: updated });
  });

  router.delete('/meal-plan/:id', requireAuth, (req: AuthReq, res) => {
    const plannedId = Number(req.params.id);
    if (!Number.isInteger(plannedId) || plannedId <= 0) {
      res.status(400).json({ error: 'Invalid planned meal ID.' });
      return;
    }
    const ok = deletePlannedMeal(req.sessionUser!.uid, plannedId);
    if (!ok) {
      res.status(404).json({ error: 'Planned meal not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  router.post('/meal-plan/auto-generate', requireAuth, (req: AuthReq, res) => {
    const u = req.sessionUser!;
    const startDateStr =
      typeof req.body?.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.startDate)
        ? req.body.startDate
        : new Date().toISOString().slice(0, 10);
    const days = Math.max(1, Math.min(7, Number(req.body?.days) || 5));
    const includeFamilyAllergens = req.body?.includeFamilyAllergens !== false;

    const profile = getUserProfile(u.uid);
    const safePool = getRecommendedRecipes(u.uid, { includeFamilyAllergens });

    if (safePool.length === 0) {
      res.status(400).json({
        error: 'No recipes matched all current allergy and dietary restrictions. Adjust preferences or add custom meals.',
      });
      return;
    }

    const slots: PlanMealType[] = ['Breakfast', 'Lunch', 'Dinner'];
    const created = [];
    const baseDate = new Date(`${startDateStr}T00:00:00Z`);

    let idx = 0;
    for (let d = 0; d < days; d++) {
      const dateObj = new Date(baseDate.getTime() + d * 86400000);
      const dateIso = dateObj.toISOString().slice(0, 10);
      for (const mealType of slots) {
        const chosen = safePool[idx % safePool.length];
        idx++;
        created.push(
          addPlannedMeal(u.uid, {
            recipeId: chosen.recipeId,
            date: dateIso,
            mealType,
            servings: profile.householdSize,
            notes: includeFamilyAllergens ? 'Allergen-checked for your household' : 'Personalized pick',
          })
        );
      }
    }

    createNotification(
      u.uid,
      'meal_plan',
      'Weekly Meal Plan Created',
      `Scheduled ${created.length} allergen-safe meals starting ${startDateStr}.`
    );
    res.status(201).json({ meals: created });
  });

  router.post('/meal-plan/to-shopping-list', requireAuth, (req: AuthReq, res) => {
    const from = typeof req.body?.from === 'string' ? req.body.from : undefined;
    const to = typeof req.body?.to === 'string' ? req.body.to : undefined;
    const items = addMealPlanToShoppingList(req.sessionUser!.uid, from, to);
    res.json({ items });
  });

  // Smart Shopping List
  router.get('/shopping-list', requireAuth, (req: AuthReq, res) => {
    res.json({ items: getShoppingListItems(req.sessionUser!.uid) });
  });

  router.post('/shopping-list/items', requireAuth, (req: AuthReq, res) => {
    const rawItems = Array.isArray(req.body?.items)
      ? req.body.items
      : req.body?.ingredientName
      ? [req.body]
      : [];

    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Provide at least one grocery item.' });
      return;
    }

    const cleaned = rawItems
      .map((item: Record<string, unknown>) => ({
        ingredientName: String(item.ingredientName || item.name || '').trim().slice(0, 100),
        quantity: String(item.quantity || '1').slice(0, 30),
        unit: String(item.unit || '').slice(0, 30),
        category: VALID_SHOPPING_CATS.has(item.category as ShoppingCategory)
          ? (item.category as ShoppingCategory)
          : ('Other' as ShoppingCategory),
        sourceRecipeId: item.sourceRecipeId ? Number(item.sourceRecipeId) : null,
      }))
      .filter((i: { ingredientName: string }) => i.ingredientName.length > 0);

    const items = addShoppingItems(req.sessionUser!.uid, cleaned);
    res.status(201).json({ items });
  });

  router.put('/shopping-list/items/:id', requireAuth, (req: AuthReq, res) => {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(400).json({ error: 'Invalid item ID.' });
      return;
    }
    const updated = updateShoppingItem(req.sessionUser!.uid, itemId, {
      quantity: typeof req.body?.quantity === 'string' ? req.body.quantity : undefined,
      unit: typeof req.body?.unit === 'string' ? req.body.unit : undefined,
      category: VALID_SHOPPING_CATS.has(req.body?.category) ? req.body.category : undefined,
      isPurchased: typeof req.body?.isPurchased === 'boolean' ? req.body.isPurchased : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Shopping item not found.' });
      return;
    }
    res.json({ item: updated });
  });

  router.delete('/shopping-list/items/:id', requireAuth, (req: AuthReq, res) => {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(400).json({ error: 'Invalid item ID.' });
      return;
    }
    const deleted = deleteShoppingItem(req.sessionUser!.uid, itemId);
    if (!deleted) {
      res.status(404).json({ error: 'Shopping item not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Family Groups
  router.get('/family', requireAuth, (req: AuthReq, res) => {
    const groups = getFamilyGroupsForUser(req.sessionUser!.uid);
    res.json({ groups });
  });

  router.post('/family', requireAuth, (req: AuthReq, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter a family group name (at least 2 characters).' });
      return;
    }
    const group = createFamilyGroup(req.sessionUser!.uid, name);
    res.status(201).json({ group });
  });

  router.post('/family/join', requireAuth, (req: AuthReq, res) => {
    const code = typeof req.body?.inviteCode === 'string' ? req.body.inviteCode.trim() : '';
    if (code.length < 4) {
      res.status(400).json({ error: 'Enter a valid invite code.' });
      return;
    }
    const group = joinFamilyGroupByCode(req.sessionUser!.uid, code);
    if (!group) {
      res.status(404).json({ error: 'No family group found with that invite code.' });
      return;
    }
    res.json({ group });
  });

  router.post('/family/:groupId/share', requireAuth, (req: AuthReq, res) => {
    const groupId = Number(req.params.groupId);
    const recipeId = Number(req.body?.recipeId);
    if (!Number.isInteger(groupId) || !Number.isInteger(recipeId)) {
      res.status(400).json({ error: 'Valid group ID and recipe ID are required.' });
      return;
    }
    const ok = shareRecipeWithFamily(req.sessionUser!.uid, groupId, recipeId);
    if (!ok) {
      res.status(403).json({ error: 'Unable to share recipe with this group.' });
      return;
    }
    res.json({ shared: true });
  });

  // Notifications
  router.get('/notifications', requireAuth, (req: AuthReq, res) => {
    res.json({ notifications: getNotifications(req.sessionUser!.uid) });
  });

  router.post('/notifications/read', requireAuth, (req: AuthReq, res) => {
    const id = req.body?.notificationId ? Number(req.body.notificationId) : undefined;
    markNotificationsRead(req.sessionUser!.uid, id);
    res.json({ updated: true });
  });

  // Subscription Status (honest — never simulates fake payment confirmations)
  router.get('/subscription', requireAuth, (req: AuthReq, res) => {
    res.json({
      subscription: getSubscription(req.sessionUser!.uid),
      paymentConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    });
  });

  router.post('/subscription/cancel', requireAuth, (req: AuthReq, res) => {
    res.json({ subscription: cancelSubscription(req.sessionUser!.uid) });
  });

  router.post('/subscription/checkout', requireAuth, (req: AuthReq, res) => {
    if (!process.env.STRIPE_SECRET_KEY?.trim()) {
      res.status(503).json({
        error:
          'Live payment processing is not configured yet. Add STRIPE_SECRET_KEY in Settings > Secrets to enable real Premium checkout.',
        paymentConfigured: false,
      });
      return;
    }
    res.status(501).json({
      error: 'Connect your Stripe price IDs to complete live billing checkout.',
    });
  });

  // Support / Feedback / Issue Report
  router.post('/support', requireAuth, (req: AuthReq, res) => {
    const type = req.body?.type === 'issue' ? 'issue' : 'feedback';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (subject.length < 3 || message.length < 10) {
      res.status(400).json({ error: 'Please include a subject and at least 10 characters of detail.' });
      return;
    }
    const saved = saveSupportFeedback(req.sessionUser!.uid, type, subject, message);
    res.status(201).json({ saved: true, feedbackId: saved.feedbackId });
  });

  return router;
}
