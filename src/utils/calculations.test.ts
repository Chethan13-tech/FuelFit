import { describe, expect, it } from 'vitest';
import {
  buildProteinWindows,
  calculateBMI,
  calculateBMR,
  calculateNutritionTargets,
  calculateProteinRange,
  calculateTDEE,
  calculateWaterMl,
  evaluateSafety,
} from './calculations';
import { UserProfile } from '../types/nutrition';

const baseProfile: UserProfile = {
  name: 'Alex',
  age: 28,
  sex: 'male',
  heightCm: 175,
  weightKg: 75,
  activityLevel: 'moderate',
  dietType: 'vegetarian',
  allergies: [],
  goal: 'muscle_gain',
  unitSystem: 'metric',
  medicalConditions: [],
  reminderStartHour: 7,
  reminderEndHour: 21,
  browserNotificationsEnabled: false,
  workoutSplit: 'muscle_focus',
  workoutEquipment: 'gym',
  createdAt: '2026-12-27T00:00:00.000Z',
};

describe('Mifflin-St Jeor BMR calculation', () => {
  it('calculates male BMR accurately', () => {
    // 10*75 + 6.25*175 - 5*28 + 5 = 750 + 1093.75 - 140 + 5 = 1708.75
    expect(calculateBMR(75, 175, 28, 'male')).toBeCloseTo(1708.75, 2);
  });

  it('calculates female BMR accurately', () => {
    // 10*60 + 6.25*162 - 5*30 - 161 = 600 + 1012.5 - 150 - 161 = 1301.5
    expect(calculateBMR(60, 162, 30, 'female')).toBeCloseTo(1301.5, 2);
  });
});

describe('TDEE calculation', () => {
  it('applies all 5 exact activity factors', () => {
    const bmr = 1600;
    expect(calculateTDEE(bmr, 'sedentary')).toBeCloseTo(1600 * 1.2, 2);
    expect(calculateTDEE(bmr, 'light')).toBeCloseTo(1600 * 1.375, 2);
    expect(calculateTDEE(bmr, 'moderate')).toBeCloseTo(1600 * 1.55, 2);
    expect(calculateTDEE(bmr, 'very_active')).toBeCloseTo(1600 * 1.725, 2);
    expect(calculateTDEE(bmr, 'extra_active')).toBeCloseTo(1600 * 1.9, 2);
  });
});

describe('Protein range per goal', () => {
  it('gives 1.6-2.2 g/kg for muscle gain and fat loss', () => {
    const mg = calculateProteinRange(70, 'muscle_gain', 25);
    expect(mg.proteinMinG).toBe(Math.round(70 * 1.6));
    expect(mg.proteinMaxG).toBe(Math.round(70 * 2.2));
    expect(mg.proteinG).toBeGreaterThanOrEqual(mg.proteinMinG);
    expect(mg.proteinG).toBeLessThanOrEqual(mg.proteinMaxG);

    const fl = calculateProteinRange(70, 'fat_loss', 25);
    expect(fl.proteinMinG).toBe(Math.round(70 * 1.6));
    expect(fl.proteinMaxG).toBe(Math.round(70 * 2.2));
  });

  it('gives 1.2-1.6 g/kg for general fitness', () => {
    const gf = calculateProteinRange(80, 'general_fitness', 32);
    expect(gf.proteinMinG).toBe(Math.round(80 * 1.2));
    expect(gf.proteinMaxG).toBe(Math.round(80 * 1.6));
    expect(gf.proteinG).toBeGreaterThanOrEqual(gf.proteinMinG);
    expect(gf.proteinG).toBeLessThanOrEqual(gf.proteinMaxG);
  });

  it('gives 0.8-1.0 g/kg for maintenance and weight gain', () => {
    const m = calculateProteinRange(70, 'maintenance', 30);
    expect(m.proteinMinG).toBe(Math.round(70 * 0.8));
    expect(m.proteinMaxG).toBe(Math.round(70 * 1.0));
  });

  it('increases protein gently for adults 50+ while staying inside goal band', () => {
    const young = calculateProteinRange(70, 'muscle_gain', 25);
    const older = calculateProteinRange(70, 'muscle_gain', 55);
    expect(older.proteinG).toBeGreaterThan(young.proteinG);
    expect(older.proteinG).toBeLessThanOrEqual(older.proteinMaxG);
  });
});

describe('Safety & floor rules', () => {
  it('blocks underage users (<18) and generates zero targets', () => {
    const targets = calculateNutritionTargets({ ...baseProfile, age: 16 });
    expect(targets.safety.isBlocked).toBe(true);
    expect(targets.safety.reason).toBe('underage');
    expect(targets.calories).toBe(0);
    expect(targets.proteinG).toBe(0);
  });

  it('blocks users with pregnancy, kidney disease, diabetes, or eating disorders', () => {
    const conditions: UserProfile['medicalConditions'] = [
      'pregnancy',
      'kidney_disease',
      'diabetes',
      'eating_disorder',
    ];
    for (const c of conditions) {
      const safety = evaluateSafety(30, [c]);
      expect(safety.isBlocked).toBe(true);
      expect(safety.reason).toBe('medical');

      const targets = calculateNutritionTargets({ ...baseProfile, medicalConditions: [c] });
      expect(targets.calories).toBe(0);
      expect(targets.proteinG).toBe(0);
    }
  });

  it('never recommends calories below BMR on fat loss', () => {
    const sedentaryFatLoss = calculateNutritionTargets({
      ...baseProfile,
      sex: 'female',
      age: 45,
      heightCm: 155,
      weightKg: 52,
      activityLevel: 'sedentary',
      goal: 'fat_loss',
      calorieAdjustmentOverride: -500,
    });
    expect(sedentaryFatLoss.calories).toBeGreaterThanOrEqual(sedentaryFatLoss.bmr);
    expect(sedentaryFatLoss.floorApplied).toBe(true);
  });

  it('clamps calorie overrides strictly to safe goal bounds', () => {
    const extremeSurplus = calculateNutritionTargets({
      ...baseProfile,
      goal: 'muscle_gain',
      calorieAdjustmentOverride: 1500,
    });
    expect(extremeSurplus.calorieAdjustment).toBe(500);

    const extremeDeficit = calculateNutritionTargets({
      ...baseProfile,
      goal: 'fat_loss',
      calorieAdjustmentOverride: -1200,
    });
    expect(extremeDeficit.calorieAdjustment).toBeGreaterThanOrEqual(-500);
  });
});

describe('Hydration, BMI, and protein windows', () => {
  it('computes hydration safely within bounds', () => {
    expect(calculateWaterMl(70, 'moderate')).toBeGreaterThan(2400);
    expect(calculateWaterMl(30, 'sedentary')).toBe(1800);
    expect(calculateWaterMl(200, 'extra_active')).toBe(4500);
  });

  it('calculates BMI correctly', () => {
    const res = calculateBMI(75, 175);
    expect(res.bmi).toBeCloseTo(24.5, 1);
    expect(res.category).toBe('Healthy range');
  });

  it('builds 4 windows whose protein & calories sum exactly to daily target', () => {
    const windows = buildProteinWindows(142, 2450, 7, 21);
    expect(windows).toHaveLength(4);
    expect(windows.reduce((s, w) => s + w.targetProteinG, 0)).toBe(142);
    expect(windows.reduce((s, w) => s + w.targetCalories, 0)).toBe(2450);
  });

  it('generates separate dynamic insights for age, weight, height, and goal', () => {
    const targets = calculateNutritionTargets(baseProfile);
    const categories = targets.insights.map((i) => i.category);
    expect(categories).toContain('age');
    expect(categories).toContain('weight');
    expect(categories).toContain('height');
    expect(categories).toContain('goal');
  });

  it('supports explicit weight × g/kg override (e.g. 75 kg × 1.5 = 113g) with formula text', () => {
    const custom = calculateNutritionTargets({
      ...baseProfile,
      weightKg: 75,
      proteinPerKgOverride: 1.5,
    });
    expect(custom.proteinPerKg).toBe(1.5);
    expect(custom.proteinG).toBe(Math.round(75 * 1.5));
    expect(custom.proteinFormula).toContain('75 kg × 1.5 g/kg = 113 g/day');
    expect(custom.calorieFormula).toContain('TDEE');
  });

  it('clamps extreme protein multiplier overrides to safe adult bounds (0.8–2.2 g/kg)', () => {
    const tooHigh = calculateProteinRange(70, 'muscle_gain', 25, 4.0);
    expect(tooHigh.proteinPerKg).toBe(2.2);
    const tooLow = calculateProteinRange(70, 'muscle_gain', 25, 0.2);
    expect(tooLow.proteinPerKg).toBe(0.8);
  });
});
