import { describe, expect, it } from 'vitest';
import { FOOD_DATABASE } from '../data/foods';
import { filterSafeFoods, rankFoodsForGap } from './foodEngine';
import { calculateNutritionTargets } from './calculations';
import { computePacing, generateAlerts } from './alerts';
import { UserProfile } from '../types/nutrition';

const baseUser: UserProfile = {
  name: 'Priya',
  age: 29,
  sex: 'female',
  heightCm: 163,
  weightKg: 60,
  activityLevel: 'moderate',
  dietType: 'vegan',
  allergies: ['soy', 'peanuts'],
  goal: 'fat_loss',
  unitSystem: 'metric',
  medicalConditions: [],
  reminderStartHour: 7,
  reminderEndHour: 21,
  browserNotificationsEnabled: false,
  workoutSplit: 'muscle_focus',
  workoutEquipment: 'gym',
  createdAt: '2026-12-27T00:00:00.000Z',
};

describe('Diet and allergy filtering', () => {
  it('strictly excludes non-vegan foods and allergens (soy, peanuts)', () => {
    const safe = filterSafeFoods(FOOD_DATABASE, 'vegan', ['soy', 'peanuts']);
    expect(safe.length).toBeGreaterThan(5);
    for (const food of safe) {
      expect(food.dietLevels).toContain('vegan');
      expect(food.allergens).not.toContain('soy');
      expect(food.allergens).not.toContain('peanuts');
    }
  });

  it('excludes dairy and eggs when vegetarian user has dairy allergy', () => {
    const safe = filterSafeFoods(FOOD_DATABASE, 'vegetarian', ['dairy']);
    for (const food of safe) {
      expect(food.allergens).not.toContain('dairy');
      expect(food.allergens).not.toContain('eggs');
      expect(food.dietLevels).toContain('vegetarian');
    }
  });

  it('allows eggs for eggetarians but excludes chicken/fish', () => {
    const safe = filterSafeFoods(FOOD_DATABASE, 'eggetarian', []);
    expect(safe.some((f) => f.id === 'boiled-eggs-3')).toBe(true);
    expect(safe.some((f) => f.id === 'chicken-tikka')).toBe(false);
    expect(safe.some((f) => f.id === 'grilled-salmon')).toBe(false);
  });

  it('ranks safe high-protein foods first when closing a protein gap', () => {
    const ranked = rankFoodsForGap(FOOD_DATABASE, baseUser, 30, 350, 'snack');
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0].allergens).not.toContain('soy');
    expect(ranked[0].protein).toBeGreaterThanOrEqual(10);
  });
});

describe('Time-of-day pacing & protein alerts', () => {
  it('flags protein behind in the afternoon and suggests a safe food', () => {
    const targets = calculateNutritionTargets(baseUser);
    const afternoon = new Date(2026, 11, 27, 16, 0, 0);
    const pacing = computePacing(
      baseUser,
      targets,
      { calories: 700, protein: 20, carbs: 90, fats: 25 },
      afternoon
    );
    expect(pacing.isProteinBehind).toBe(true);
    const alerts = generateAlerts(
      baseUser,
      targets,
      { calories: 700, protein: 20, carbs: 90, fats: 25 },
      1000,
      FOOD_DATABASE,
      afternoon
    );
    const proteinAlert = alerts.find((a) => a.type === 'protein_behind');
    expect(proteinAlert).toBeDefined();
    expect(proteinAlert?.suggestedFood).toBeDefined();
    expect(proteinAlert?.suggestedFood?.allergens).not.toContain('soy');
  });

  it('reports on_track when protein and calories meet pace', () => {
    const targets = calculateNutritionTargets(baseUser);
    const morning = new Date(2026, 11, 27, 10, 0, 0);
    const alerts = generateAlerts(
      baseUser,
      targets,
      { calories: targets.calories * 0.35, protein: targets.proteinG * 0.35, carbs: 50, fats: 15 },
      1000,
      FOOD_DATABASE,
      morning
    );
    expect(alerts.some((a) => a.type === 'on_track')).toBe(true);
  });

  it('switches to calm rest_night summary after eating window ends', () => {
    const targets = calculateNutritionTargets(baseUser);
    const lateNight = new Date(2026, 11, 27, 23, 0, 0);
    const alerts = generateAlerts(
      baseUser,
      targets,
      { calories: 1100, protein: 40, carbs: 100, fats: 30 },
      1500,
      FOOD_DATABASE,
      lateNight
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0].type).toBe('rest_night');
  });
});
