import {
  ActivityLevel,
  DynamicInsight,
  Goal,
  MedicalCondition,
  NutritionTargets,
  ProteinWindow,
  SafetyStatus,
  Sex,
  UserProfile,
} from '../types/nutrition';
import { formatHeight, formatWeight, formatWeightDelta } from './units';

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
};

export const ACTIVITY_META: Record<
  ActivityLevel,
  { label: string; shortLabel: string; description: string; hydrationBonusMl: number }
> = {
  sedentary: {
    label: 'Sedentary',
    shortLabel: 'Little exercise',
    description: 'Desk job, mostly sitting, minimal structured workouts',
    hydrationBonusMl: 0,
  },
  light: {
    label: 'Lightly Active',
    shortLabel: '1–3 days/wk',
    description: 'Light walks, yoga, or casual workouts 1–3 days a week',
    hydrationBonusMl: 250,
  },
  moderate: {
    label: 'Moderately Active',
    shortLabel: '3–5 days/wk',
    description: 'Steady gym, running, sports, or home workouts 3–5 days/wk',
    hydrationBonusMl: 450,
  },
  very_active: {
    label: 'Very Active',
    shortLabel: '6–7 days/wk',
    description: 'Intense training or physically demanding daily work',
    hydrationBonusMl: 650,
  },
  extra_active: {
    label: 'Extra Active',
    shortLabel: 'Athlete / 2x/day',
    description: 'Heavy athletic training, labor job, or double sessions',
    hydrationBonusMl: 850,
  },
};

export const GOAL_META: Record<
  Goal,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultCalorieDelta: number;
    minCalorieDelta: number;
    maxCalorieDelta: number;
    proteinRange: [number, number];
    defaultProteinPerKg: number;
    proteinRangeLabel: string;
  }
> = {
  weight_gain: {
    label: 'Weight Gain',
    shortLabel: 'Gain',
    description: 'Steady, healthy surplus (+250 to +500 kcal/day)',
    defaultCalorieDelta: 350,
    minCalorieDelta: 250,
    maxCalorieDelta: 500,
    proteinRange: [0.8, 1.0],
    defaultProteinPerKg: 1.0,
    proteinRangeLabel: '0.8–1.0 g/kg',
  },
  muscle_gain: {
    label: 'Muscle Gain',
    shortLabel: 'Build Muscle',
    description: 'Lean surplus (+250 to +500 kcal) with high protein',
    defaultCalorieDelta: 300,
    minCalorieDelta: 250,
    maxCalorieDelta: 500,
    proteinRange: [1.6, 2.2],
    defaultProteinPerKg: 1.9,
    proteinRangeLabel: '1.6–2.2 g/kg',
  },
  fat_loss: {
    label: 'Fat Loss',
    shortLabel: 'Fat Loss',
    description: 'Gentle deficit (−300 to −500 kcal), never below BMR',
    defaultCalorieDelta: -400,
    minCalorieDelta: -500,
    maxCalorieDelta: -300,
    proteinRange: [1.6, 2.2],
    defaultProteinPerKg: 1.9,
    proteinRangeLabel: '1.6–2.2 g/kg',
  },
  maintenance: {
    label: 'Maintenance',
    shortLabel: 'Maintain',
    description: 'Fuel at your TDEE to keep steady weight & energy',
    defaultCalorieDelta: 0,
    minCalorieDelta: 0,
    maxCalorieDelta: 0,
    proteinRange: [0.8, 1.0],
    defaultProteinPerKg: 0.9,
    proteinRangeLabel: '0.8–1.0 g/kg',
  },
  general_fitness: {
    label: 'General Fitness',
    shortLabel: 'Fitness',
    description: 'Balanced TDEE calories with ~1.5 g/kg fitness protein',
    defaultCalorieDelta: 0,
    minCalorieDelta: 0,
    maxCalorieDelta: 0,
    proteinRange: [1.2, 1.6],
    defaultProteinPerKg: 1.5,
    proteinRangeLabel: '1.2–1.6 g/kg',
  },
};

export const MEDICAL_CONDITION_LABELS: Record<MedicalCondition, string> = {
  pregnancy: 'Pregnancy or breastfeeding',
  kidney_disease: 'Kidney disease',
  diabetes: 'Diabetes',
  eating_disorder: 'Eating disorder (current or history)',
};

function finiteOr(val: number, fallback: number): number {
  return Number.isFinite(val) ? val : fallback;
}

/**
 * Mifflin-St Jeor Equation for Basal Metabolic Rate (BMR).
 * Male:   10W + 6.25H - 5A + 5
 * Female: 10W + 6.25H - 5A - 161
 */
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: Sex
): number {
  const w = Math.max(20, finiteOr(weightKg, 70));
  const h = Math.max(100, finiteOr(heightCm, 170));
  const a = Math.max(10, finiteOr(age, 25));
  const base = 10 * w + 6.25 * h - 5 * a;
  return sex === 'male' ? base + 5 : base - 161;
}

/**
 * Total Daily Energy Expenditure (TDEE).
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return finiteOr(bmr, 0) * ACTIVITY_FACTORS[activityLevel];
}

/**
 * Body Mass Index & friendly category label.
 */
export function calculateBMI(
  weightKg: number,
  heightCm: number
): { bmi: number; category: string } {
  const w = finiteOr(weightKg, 0);
  const h = finiteOr(heightCm, 0);
  const heightM = h / 100;
  if (heightM <= 0 || w <= 0) return { bmi: 0, category: 'Unknown' };
  const bmi = w / (heightM * heightM);
  let category = 'Healthy range';
  if (bmi < 18.5) category = 'Below typical range';
  else if (bmi < 25) category = 'Healthy range';
  else if (bmi < 30) category = 'Above typical range';
  else category = 'Elevated range';
  return { bmi: Math.round(bmi * 10) / 10, category };
}

/**
 * Safety evaluation for underage users (<18) and flagged medical conditions.
 */
export function evaluateSafety(
  age: number,
  medicalConditions: MedicalCondition[]
): SafetyStatus {
  const safeAge = finiteOr(age, 0);
  if (safeAge < 18) {
    return {
      isBlocked: true,
      reason: 'underage',
      conditions: medicalConditions,
      headline: 'Adults-Only Calculator (18+)',
      message:
        'FuelFit uses adult equations (Mifflin-St Jeor) that are not safe for growing teens or children. Please do not restrict calories or chase adult macro targets without guidance.',
      recommendations: [
        'Talk with a parent, guardian, or pediatrician about healthy growth nutrition.',
        'Focus on regular balanced meals, colorful fruits & vegetables, and staying hydrated.',
        'Enjoy movement and sleep — growing bodies need extra energy every day.',
      ],
    };
  }

  if (medicalConditions.length > 0) {
    const names = medicalConditions.map((c) => MEDICAL_CONDITION_LABELS[c]).join(', ');
    return {
      isBlocked: true,
      reason: 'medical',
      conditions: medicalConditions,
      headline: 'Please Consult a Doctor First',
      message: `Because you selected ${names}, FuelFit cannot safely generate personalized calorie or protein targets. Automated formulas cannot account for clinical protein limits, blood-sugar timing, pregnancy needs, or recovery care.`,
      recommendations: [
        'Consult a licensed physician or registered dietitian for a plan tailored to your health.',
        'Avoid unmonitored deficits, rigid macro tracking, or high-protein supplements until cleared.',
        'If you need immediate eating-disorder support, reach out to a local helpline or trusted professional.',
      ],
    };
  }

  return {
    isBlocked: false,
    reason: null,
    conditions: [],
    headline: 'Safe to personalize',
    message: '',
    recommendations: [],
  };
}

/**
 * Clamp user-requested calorie adjustment within safe goal bounds.
 */
export function resolveCalorieAdjustment(goal: Goal, override?: number): number {
  const meta = GOAL_META[goal];
  if (meta.minCalorieDelta === 0 && meta.maxCalorieDelta === 0) return 0;
  if (override === undefined || !Number.isFinite(override)) {
    return meta.defaultCalorieDelta;
  }
  return Math.max(meta.minCalorieDelta, Math.min(meta.maxCalorieDelta, Math.round(override)));
}

/**
 * Calculates protein grams per kg using each individual's body weight, goal, age,
 * and optional custom multiplier clamped strictly inside safe adult bounds (0.8–2.2 g/kg).
 */
export function calculateProteinRange(
  weightKg: number,
  goal: Goal,
  age: number,
  overridePerKg?: number
): {
  proteinG: number;
  proteinMinG: number;
  proteinMaxG: number;
  proteinPerKg: number;
  proteinRangeLabel: string;
} {
  const safeWeight = Math.max(30, finiteOr(weightKg, 70));
  const safeAge = finiteOr(age, 25);
  const meta = GOAL_META[goal];
  const [minFactor, maxFactor] = meta.proteinRange;
  let factor = meta.defaultProteinPerKg;

  if (typeof overridePerKg === 'number' && Number.isFinite(overridePerKg)) {
    // Allow user-selected multiplier within safe global adult range (0.8–2.2 g/kg)
    factor = Math.max(0.8, Math.min(2.2, Math.round(overridePerKg * 100) / 100));
  } else {
    // Gentle age-aware tuning inside the goal's recommended range
    if (safeAge >= 50) {
      factor = Math.min(maxFactor, factor + 0.15);
    } else if (safeAge >= 40) {
      factor = Math.min(maxFactor, factor + 0.08);
    }
  }

  const proteinMinG = Math.round(safeWeight * minFactor);
  const proteinMaxG = Math.round(safeWeight * maxFactor);
  const proteinG = Math.round(safeWeight * factor);

  return {
    proteinG,
    proteinMinG,
    proteinMaxG,
    proteinPerKg: Math.round(factor * 100) / 100,
    proteinRangeLabel: meta.proteinRangeLabel,
  };
}

/**
 * Daily water intake in ml (approx 35 ml/kg + activity hydration bonus), capped safely.
 */
export function calculateWaterMl(weightKg: number, activityLevel: ActivityLevel): number {
  const safeWeight = Math.max(30, finiteOr(weightKg, 70));
  const base = safeWeight * 35;
  const bonus = ACTIVITY_META[activityLevel].hydrationBonusMl;
  const raw = Math.round((base + bonus) / 50) * 50;
  return Math.max(1800, Math.min(4500, raw));
}

/**
 * Build 4 personalized protein meal windows based on user schedule and targets.
 */
export function buildProteinWindows(
  proteinG: number,
  calories: number,
  startHour = 7,
  endHour = 21
): ProteinWindow[] {
  const safeStart = Math.max(5, Math.min(11, Math.round(finiteOr(startHour, 7))));
  const safeEnd = Math.max(safeStart + 9, Math.min(23, Math.round(finiteOr(endHour, 21))));
  const span = safeEnd - safeStart;

  const bStart = safeStart;
  const bEnd = Math.min(safeEnd - 6, bStart + 2.5);
  const lStart = Math.max(bEnd + 1, safeStart + span * 0.32);
  const lEnd = Math.min(safeEnd - 3.5, lStart + 2.5);
  const sStart = Math.max(lEnd + 1, safeStart + span * 0.62);
  const sEnd = Math.min(safeEnd - 1.5, sStart + 2);
  const dStart = Math.max(sEnd + 0.5, safeEnd - 2.5);
  const dEnd = safeEnd;

  const r = (n: number) => Math.round(n * 2) / 2;

  const shares = [0.25, 0.3, 0.15, 0.3];
  const p = shares.map((s) => Math.round(proteinG * s));
  p[3] = Math.max(0, proteinG - (p[0] + p[1] + p[2]));

  const c = shares.map((s) => Math.round(calories * s));
  c[3] = Math.max(0, calories - (c[0] + c[1] + c[2]));

  return [
    {
      id: 'breakfast',
      label: 'Morning Fuel',
      startHour: r(bStart),
      endHour: r(bEnd),
      sharePercent: 25,
      targetProteinG: p[0],
      targetCalories: c[0],
      tip: 'Start with protein early to steady energy and reduce afternoon cravings.',
    },
    {
      id: 'lunch',
      label: 'Midday Power',
      startHour: r(lStart),
      endHour: r(lEnd),
      sharePercent: 30,
      targetProteinG: p[1],
      targetCalories: c[1],
      tip: 'Pair a lean protein anchor with fiber-rich carbs for afternoon focus.',
    },
    {
      id: 'snack',
      label: 'Protein Bridge',
      startHour: r(sStart),
      endHour: r(sEnd),
      sharePercent: 15,
      targetProteinG: p[2],
      targetCalories: c[2],
      tip: 'A quick protein snack bridges the gap so dinner does not have to do all the work.',
    },
    {
      id: 'dinner',
      label: 'Evening Recovery',
      startHour: r(dStart),
      endHour: r(dEnd),
      sharePercent: 30,
      targetProteinG: p[3],
      targetCalories: c[3],
      tip: 'Close the day with easily digested protein to support overnight repair.',
    },
  ];
}

/**
 * Generates dynamic, separate suggestions tailored to the user's age, height, weight, and goal.
 */
export function generateDynamicInsights(
  profile: UserProfile,
  targets: Omit<NutritionTargets, 'insights'>
): DynamicInsight[] {
  const { age, weightKg, heightCm, goal, unitSystem } = profile;
  const insights: DynamicInsight[] = [];

  if (age < 30) {
    insights.push({
      id: 'age-insight',
      category: 'age',
      badge: `Age ${age} • Prime Recovery`,
      title: 'Fast recovery & habit building',
      summary: `At ${age}, your body adapts quickly to training. Hitting ${targets.proteinWindows[0].targetProteinG}g protein at breakfast builds a reliable rhythm that pays off for decades.`,
      accent: 'green',
    });
  } else if (age < 50) {
    insights.push({
      id: 'age-insight',
      category: 'age',
      badge: `Age ${age} • Lean Mass Guard`,
      title: 'Spread protein evenly every 4–5 hours',
      summary: `In your ${Math.floor(age / 10) * 10}s, metabolism gradually shifts. FuelFit tuned your target to ${targets.proteinPerKg} g/kg (${targets.proteinG}g/day) across 4 spaced windows to protect muscle.`,
      accent: 'violet',
    });
  } else {
    insights.push({
      id: 'age-insight',
      category: 'age',
      badge: `Age ${age} • Strength & Vitality`,
      title: 'Prioritize ~30g+ protein anchors',
      summary: `At ${age}, muscles respond best to stronger protein doses per meal. Aim for leucine-rich choices (paneer, Greek yogurt, eggs, dal+soy, fish) plus ${Math.round(targets.waterMl / 250)} glasses of water.`,
      accent: 'amber',
    });
  }

  const perMealAvg = Math.round(targets.proteinG / 4);
  const weightStr = formatWeight(weightKg, unitSystem);
  insights.push({
    id: 'weight-insight',
    category: 'weight',
    badge: `${weightStr} • Protein Pace`,
    title: `Aim for ~${perMealAvg}g protein per meal`,
    summary: `Based on your weight of ${weightStr}, your optimal window is ${targets.proteinMinG}–${targets.proteinMaxG}g/day (${targets.proteinRangeLabel}). Splitting it into 4 meals makes it far easier to digest and absorb.`,
    accent: 'green',
  });

  const heightStr = formatHeight(heightCm, unitSystem);
  const bmiLabel = `BMI ${targets.bmi} (${targets.bmiCategory})`;
  if (heightCm >= 178) {
    insights.push({
      id: 'height-insight',
      category: 'height',
      badge: `${heightStr} • ${bmiLabel}`,
      title: 'Taller frame, higher baseline burn',
      summary: `At ${heightStr}, your resting burn (BMR) is naturally higher at ${targets.bmr.toLocaleString()} kcal/day. Make sure you do not skip midday carbs and electrolytes on active days.`,
      accent: 'orange',
    });
  } else if (heightCm <= 162) {
    insights.push({
      id: 'height-insight',
      category: 'height',
      badge: `${heightStr} • ${bmiLabel}`,
      title: 'Focus on high protein density',
      summary: `At ${heightStr}, your daily budget of ${targets.calories.toLocaleString()} kcal benefits from lean, protein-dense foods (soya chunks, egg whites, whey, curd, dals) that fill you up without crowding out nutrients.`,
      accent: 'orange',
    });
  } else {
    insights.push({
      id: 'height-insight',
      category: 'height',
      badge: `${heightStr} • ${bmiLabel}`,
      title: 'Balanced energy-to-protein ratio',
      summary: `With a ${heightStr} frame and ${targets.bmr.toLocaleString()} kcal BMR, roughly ${Math.round(((targets.proteinG * 4) / targets.calories) * 100)}% of your calories come from protein—right in the sweet spot for ${GOAL_META[goal].shortLabel.toLowerCase()}.`,
      accent: 'orange',
    });
  }

  const weeklyDeltaStr = formatWeightDelta(targets.expectedWeeklyWeightChangeKg, unitSystem);
  if (goal === 'fat_loss') {
    insights.push({
      id: 'goal-insight',
      category: 'goal',
      badge: `Fat Loss • ${weeklyDeltaStr}/wk est.`,
      title: targets.floorApplied ? 'BMR safety floor active' : 'Protect muscle while leaning out',
      summary: targets.floorApplied
        ? `We kept your target at ${targets.calories.toLocaleString()} kcal (your BMR floor) so your deficit stays safe and sustainable. High protein keeps hunger calm.`
        : `A steady ${Math.abs(targets.calorieAdjustment)} kcal deficit paired with ${targets.proteinG}g protein targets fat loss without energy crashes or extreme restriction.`,
      accent: 'blue',
    });
  } else if (goal === 'muscle_gain' || goal === 'weight_gain') {
    insights.push({
      id: 'goal-insight',
      category: 'goal',
      badge: `${GOAL_META[goal].label} • ${weeklyDeltaStr}/wk est.`,
      title: 'Consistent surplus beats big binges',
      summary: `Adding +${targets.calorieAdjustment} kcal/day above your ${targets.tdee.toLocaleString()} kcal TDEE supports gradual progress. Pairing your Mon–Sat split with a post-workout shake makes hitting targets effortless.`,
      accent: 'blue',
    });
  } else {
    insights.push({
      id: 'goal-insight',
      category: 'goal',
      badge: `${GOAL_META[goal].label} • TDEE Match`,
      title: 'Fuel energy, consistency & strength',
      summary: `Matching your ${targets.tdee.toLocaleString()} kcal TDEE with ${targets.carbsG}g carbs and ${targets.fatsG}g healthy fats keeps mood, workouts, and sleep steady every week.`,
      accent: 'blue',
    });
  }

  return insights;
}

/**
 * Full master calculation pipeline with macro reconciliation and strict safety gates.
 */
export function calculateNutritionTargets(profile: UserProfile): NutritionTargets {
  const safeWeightKg = Math.max(30, finiteOr(profile.weightKg, 70));
  const safeHeightCm = Math.max(120, finiteOr(profile.heightCm, 170));
  const safeAge = finiteOr(profile.age, 25);

  const safety = evaluateSafety(safeAge, profile.medicalConditions);
  const { bmi, category: bmiCategory } = calculateBMI(safeWeightKg, safeHeightCm);
  const activityFactor = ACTIVITY_FACTORS[profile.activityLevel];

  if (safety.isBlocked) {
    return {
      bmr: 0,
      tdee: 0,
      activityFactor,
      calories: 0,
      calorieAdjustment: 0,
      floorApplied: false,
      proteinG: 0,
      proteinMinG: 0,
      proteinMaxG: 0,
      proteinPerKg: 0,
      proteinRangeLabel: GOAL_META[profile.goal].proteinRangeLabel,
      proteinFormula: '',
      calorieFormula: '',
      monthlyWeightChangeKg: 0,
      carbsG: 0,
      fatsG: 0,
      waterMl: 0,
      waterGlasses: 0,
      bmi,
      bmiCategory,
      expectedWeeklyWeightChangeKg: 0,
      proteinWindows: [],
      insights: [],
      safety,
    };
  }

  const rawBmr = calculateBMR(safeWeightKg, safeHeightCm, safeAge, profile.sex);
  const bmr = Math.round(rawBmr);
  const tdee = Math.round(calculateTDEE(rawBmr, profile.activityLevel));

  const requestedAdjustment = resolveCalorieAdjustment(
    profile.goal,
    profile.calorieAdjustmentOverride
  );
  let targetCalories = tdee + requestedAdjustment;
  let floorApplied = false;
  let floorNote: string | undefined;

  if (targetCalories < bmr) {
    targetCalories = bmr;
    floorApplied = true;
    floorNote = `Target raised to your BMR (${bmr.toLocaleString()} kcal) so you never eat below your body's resting minimum.`;
  }

  const actualAdjustment = targetCalories - tdee;
  if (actualAdjustment < -500) {
    targetCalories = tdee - 500;
    floorApplied = true;
    floorNote = 'Deficit capped at 500 kcal/day below TDEE for safe, sustainable progress.';
  }

  const finalAdjustment = targetCalories - tdee;

  const {
    proteinG,
    proteinMinG,
    proteinMaxG,
    proteinPerKg,
    proteinRangeLabel,
  } = calculateProteinRange(
    safeWeightKg,
    profile.goal,
    safeAge,
    profile.proteinPerKgOverride
  );

  // Fats: ~26% of daily calories with minimum 0.6g/kg for hormone health
  const minFatG = Math.round(safeWeightKg * 0.6);
  const targetFatFromPct = Math.round((targetCalories * 0.26) / 9);
  let fatsG = Math.max(minFatG, targetFatFromPct);

  // Carbs: remaining calories (4 kcal/g), reconciling fats if budget gets tight
  let remainingCalories = targetCalories - proteinG * 4 - fatsG * 9;
  let macroNote: string | undefined;

  if (remainingCalories < 200 && fatsG > minFatG) {
    // Rebalance fat slightly toward minFatG to protect minimum carbs (50g = 200 kcal)
    const maxFatsForMinCarbs = Math.floor((targetCalories - proteinG * 4 - 200) / 9);
    fatsG = Math.max(minFatG, maxFatsForMinCarbs);
    remainingCalories = targetCalories - proteinG * 4 - fatsG * 9;
  }

  const carbsG = Math.max(50, Math.round(remainingCalories / 4));
  const reconciledCalories = proteinG * 4 + fatsG * 9 + carbsG * 4;
  if (reconciledCalories > targetCalories + 40) {
    macroNote =
      'Minimum carb & essential-fat floors were applied to keep your macro split balanced.';
  }

  const waterMl = calculateWaterMl(safeWeightKg, profile.activityLevel);
  const waterGlasses = Math.round(waterMl / 250);

  const expectedWeeklyWeightChangeKg =
    Math.round(((finalAdjustment * 7) / 7700) * 100) / 100;
  const monthlyWeightChangeKg =
    Math.round(((finalAdjustment * 30) / 7700) * 100) / 100;

  const weightRounded = Math.round(safeWeightKg * 10) / 10;
  const proteinFormula = `${weightRounded} kg × ${proteinPerKg} g/kg = ${proteinG} g/day`;
  const adjLabel =
    finalAdjustment > 0
      ? ` + ${finalAdjustment}`
      : finalAdjustment < 0
      ? ` − ${Math.abs(finalAdjustment)}`
      : '';
  const calorieFormula = `${tdee.toLocaleString()} TDEE${adjLabel} = ${targetCalories.toLocaleString()} kcal/day`;

  const proteinWindows = buildProteinWindows(
    proteinG,
    targetCalories,
    profile.reminderStartHour,
    profile.reminderEndHour
  );

  const normalizedProfile: UserProfile = {
    ...profile,
    age: safeAge,
    weightKg: safeWeightKg,
    heightCm: safeHeightCm,
  };

  const partialTargets: Omit<NutritionTargets, 'insights'> = {
    bmr,
    tdee,
    activityFactor,
    calories: targetCalories,
    calorieAdjustment: finalAdjustment,
    floorApplied,
    floorNote,
    macroNote,
    proteinG,
    proteinMinG,
    proteinMaxG,
    proteinPerKg,
    proteinRangeLabel,
    proteinFormula,
    calorieFormula,
    monthlyWeightChangeKg,
    carbsG,
    fatsG,
    waterMl,
    waterGlasses,
    bmi,
    bmiCategory,
    expectedWeeklyWeightChangeKg,
    proteinWindows,
    safety,
  };

  return {
    ...partialTargets,
    insights: generateDynamicInsights(normalizedProfile, partialTargets),
  };
}
