import {
  Allergy,
  CuisineTag,
  DietType,
  FoodItem,
  MealSlot,
  UserProfile,
} from '../types/nutrition';

/**
 * Checks whether a food item is safe for the user's diet type and allergy profile.
 */
export function isFoodSafeForUser(
  food: FoodItem,
  dietType: DietType,
  allergies: Allergy[]
): boolean {
  if (!food.dietLevels.includes(dietType)) return false;
  if (allergies.length > 0 && food.allergens.some((a) => allergies.includes(a))) {
    return false;
  }
  return true;
}

/**
 * Filter a list of foods by user's diet & allergies strictly.
 */
export function filterSafeFoods(
  foods: FoodItem[],
  dietType: DietType,
  allergies: Allergy[]
): FoodItem[] {
  return foods.filter((f) => isFoodSafeForUser(f, dietType, allergies));
}

export interface SuggestionFilters {
  meal?: MealSlot | 'all';
  cuisine?: CuisineTag | 'all';
  quickOnly?: boolean;
  highProteinOnly?: boolean;
  under250Cal?: boolean;
  search?: string;
}

/**
 * Protein-to-calorie density score (grams of protein per 100 kcal).
 */
export function getProteinDensity(food: FoodItem): number {
  if (food.calories <= 0) return 0;
  return Math.round((food.protein / food.calories) * 1000) / 10;
}

/**
 * Ranks diet- and allergy-safe foods to help close the user's remaining protein & calorie gap.
 */
export function rankFoodsForGap(
  foods: FoodItem[],
  profile: UserProfile,
  remainingProteinG: number,
  remainingCalories: number,
  activeMeal: MealSlot | null = null,
  filters: SuggestionFilters = {}
): FoodItem[] {
  const safe = filterSafeFoods(foods, profile.dietType, profile.allergies);

  const filtered = safe.filter((food) => {
    if (filters.meal && filters.meal !== 'all' && !food.idealMeals.includes(filters.meal)) {
      return false;
    }
    if (filters.cuisine && filters.cuisine !== 'all' && food.cuisine !== filters.cuisine) {
      return false;
    }
    if (filters.quickOnly && !food.quickPrep) return false;
    if (filters.highProteinOnly && food.protein < 15) return false;
    if (filters.under250Cal && food.calories > 250) return false;
    if (filters.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      const hay = `${food.name} ${food.subtitle} ${food.tags.join(' ')} ${food.cuisine}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const needHighProtein = remainingProteinG >= 18;
  const lowCalBudget = remainingCalories > 0 && remainingCalories < 380;

  return [...filtered].sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;

    // 1. Meal window relevance
    if (activeMeal) {
      if (a.idealMeals.includes(activeMeal)) scoreA += 22;
      if (b.idealMeals.includes(activeMeal)) scoreB += 22;
    }

    // 2. Protein density (especially valuable for fat loss or low remaining calories)
    const densityA = getProteinDensity(a);
    const densityB = getProteinDensity(b);
    if (profile.goal === 'fat_loss' || lowCalBudget) {
      scoreA += densityA * 4.2;
      scoreB += densityB * 4.2;
    } else if (profile.goal === 'muscle_gain' || needHighProtein) {
      scoreA += a.protein * 1.4 + densityA * 1.8;
      scoreB += b.protein * 1.4 + densityB * 1.8;
    } else if (profile.goal === 'weight_gain') {
      scoreA += a.calories * 0.08 + a.protein * 0.9;
      scoreB += b.calories * 0.08 + b.protein * 0.9;
    } else {
      scoreA += a.protein * 1.1 + densityA * 1.2;
      scoreB += b.protein * 1.1 + densityB * 1.2;
    }

    // 3. Fit remaining calorie budget gently
    if (remainingCalories > 0) {
      if (a.calories <= remainingCalories + 60) scoreA += 12;
      if (b.calories <= remainingCalories + 60) scoreB += 12;
    }

    // 4. Bonus for quick prep when snacking
    if (activeMeal === 'snack') {
      if (a.quickPrep) scoreA += 10;
      if (b.quickPrep) scoreB += 10;
    }

    // 5. Bonus for older adults (50+) favoring higher per-serving protein anchors
    if (profile.age >= 50) {
      if (a.protein >= 20) scoreA += 8;
      if (b.protein >= 20) scoreB += 8;
    }

    return scoreB - scoreA;
  });
}

/**
 * Suggests the best single food pick right now for a protein reminder alert.
 */
export function pickBestAlertFood(
  foods: FoodItem[],
  profile: UserProfile,
  neededProteinG: number,
  remainingCalories: number,
  meal: MealSlot
): FoodItem | undefined {
  const ranked = rankFoodsForGap(foods, profile, neededProteinG, remainingCalories, meal, {
    quickOnly: meal === 'snack',
  });
  if (ranked.length > 0) return ranked[0];
  return rankFoodsForGap(foods, profile, neededProteinG, remainingCalories, null)[0];
}
