import {
  DailyTotals,
  FoodItem,
  FuelFitAlert,
  NutritionTargets,
  PacingSnapshot,
  ProteinWindow,
  UserProfile,
  WorkoutDayPlan,
  WorkoutLog,
} from '../types/nutrition';
import { pickBestAlertFood } from './foodEngine';

/**
 * Formats fractional hour like 13.5 -> "1:30 PM"
 */
export function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.round((normalized - h) * 60);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12}:00 ${period}` : `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Computes expected daily progress (0..1) given the user's current hour and eating schedule.
 */
export function calculateExpectedProgress(
  currentHour: number,
  startHour: number,
  endHour: number
): number {
  if (currentHour <= startHour) return 0;
  if (currentHour >= endHour) return 1;
  const span = Math.max(1, endHour - startHour);
  return Math.min(1, Math.max(0, (currentHour - startHour) / span));
}

/**
 * Computes live time-of-day pacing for calories and protein, including late-night detection.
 */
export function computePacing(
  profile: UserProfile,
  targets: NutritionTargets,
  totals: DailyTotals,
  now: Date = new Date()
): PacingSnapshot {
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const expectedProgress = calculateExpectedProgress(
    currentHour,
    profile.reminderStartHour,
    profile.reminderEndHour
  );

  const isLateNight = currentHour >= profile.reminderEndHour + 0.5 || currentHour < 5;

  const smoothedExpected = Math.max(0, expectedProgress - 0.04);
  const expectedProteinG = Math.round(targets.proteinG * smoothedExpected);
  const expectedCalories = Math.round(targets.calories * smoothedExpected);

  const proteinGapG = Math.max(0, expectedProteinG - totals.protein);
  const calorieGap = Math.max(0, expectedCalories - totals.calories);

  const activeWindow: ProteinWindow | null =
    targets.proteinWindows.find(
      (w) => currentHour >= w.startHour && currentHour <= w.endHour
    ) ?? null;

  const nextWindow: ProteinWindow | null =
    targets.proteinWindows.find((w) => w.startHour > currentHour) ?? null;

  // Do not fire nagging urgent alerts late at night after the user's eating window
  const isProteinBehind =
    !isLateNight &&
    targets.proteinG > 0 &&
    currentHour >= profile.reminderStartHour + 1 &&
    totals.protein < targets.proteinG &&
    proteinGapG >= Math.max(12, Math.round(targets.proteinG * 0.12));

  const isCaloriesBehind =
    !isLateNight &&
    targets.calories > 0 &&
    currentHour >= profile.reminderStartHour + 1.5 &&
    totals.calories < targets.calories &&
    calorieGap >= Math.max(220, Math.round(targets.calories * 0.15));

  return {
    currentHour,
    expectedProgress,
    expectedProteinG,
    expectedCalories,
    actualProteinG: totals.protein,
    actualCalories: totals.calories,
    proteinGapG,
    calorieGap,
    activeWindow,
    nextWindow,
    isProteinBehind,
    isCaloriesBehind,
    isLateNight,
  };
}

/**
 * Generates contextual, actionable alerts including post-workout protein refuel
 * and gentle late-night recovery messages.
 */
export function generateAlerts(
  profile: UserProfile,
  targets: NutritionTargets,
  totals: DailyTotals,
  waterMl: number,
  foods: FoodItem[],
  now: Date = new Date(),
  todayWorkoutPlan?: WorkoutDayPlan | null,
  todayWorkoutLog?: WorkoutLog | null
): FuelFitAlert[] {
  if (targets.safety.isBlocked) return [];

  const alerts: FuelFitAlert[] = [];
  const pacing = computePacing(profile, targets, totals, now);
  const remainingProteinG = Math.max(0, targets.proteinG - totals.protein);
  const remainingCalories = Math.max(0, targets.calories - totals.calories);
  const suggestedMeal = pacing.activeWindow?.id ?? pacing.nextWindow?.id ?? 'snack';

  // 1. Late-night calm wrap-up (avoid nagging users to binge right before sleep)
  if (pacing.isLateNight) {
    alerts.push({
      id: 'rest-night-summary',
      severity: totals.protein >= targets.proteinG * 0.85 ? 'success' : 'info',
      type: 'rest_night',
      title: 'Rest & Recovery Window',
      message: `Your eating window wrapped up at ${formatHour(
        profile.reminderEndHour
      )}. Today you hit ${Math.round(totals.protein)}g / ${targets.proteinG}g protein and ${Math.round(
        totals.calories
      )} kcal. Sleep well — we’ll reset cleanly tomorrow morning!`,
    });
    return alerts;
  }

  // 2. Post-Workout Protein Refuel Alert (if user finished today's workout!)
  if (
    todayWorkoutLog?.isCompleted &&
    todayWorkoutPlan &&
    !todayWorkoutPlan.isRestDay &&
    remainingProteinG >= 10
  ) {
    const pick = pickBestAlertFood(
      foods,
      profile,
      todayWorkoutPlan.postWorkoutProteinG,
      Math.max(250, remainingCalories),
      'snack'
    );
    alerts.push({
      id: `post-workout-${todayWorkoutLog.day}`,
      severity: 'gentle',
      type: 'post_workout',
      title: `Nice ${todayWorkoutPlan.title}! Refuel with ~${todayWorkoutPlan.postWorkoutProteinG}g protein`,
      message: pick
        ? `You burned ~${todayWorkoutLog.estimatedCaloriesBurned} kcal. Pair water with ${pick.name} (+${pick.protein}g protein) to speed up muscle repair.`
        : `You burned ~${todayWorkoutLog.estimatedCaloriesBurned} kcal. Have a quick high-protein meal or shake within the next 2 hours.`,
      suggestedFood: pick,
      windowLabel: 'Post-Workout',
      actionMeal: 'snack',
    });
  }

  // 3. Protein Behind Alert (Highest priority during day)
  if (pacing.isProteinBehind) {
    const pick = pickBestAlertFood(
      foods,
      profile,
      pacing.proteinGapG,
      remainingCalories,
      suggestedMeal
    );
    alerts.push({
      id: `protein-behind-${Math.floor(pacing.currentHour)}`,
      severity: pacing.proteinGapG >= targets.proteinG * 0.25 ? 'urgent' : 'gentle',
      type: 'protein_behind',
      title: `Time for protein — you're ${Math.round(pacing.proteinGapG)}g behind pace`,
      message: pick
        ? `By ${formatHour(pacing.currentHour)}, aim for ~${pacing.expectedProteinG}g protein (you're at ${Math.round(
            totals.protein
          )}g). Try ${pick.name} (+${pick.protein}g protein, ${pick.calories} kcal) right now!`
        : `By ${formatHour(pacing.currentHour)}, aim for ~${pacing.expectedProteinG}g protein (currently ${Math.round(
            totals.protein
          )}g). Add a lean protein anchor soon.`,
      deficitProteinG: Math.round(pacing.proteinGapG),
      suggestedFood: pick,
      windowLabel: pacing.activeWindow?.label ?? 'Right now',
      actionMeal: suggestedMeal,
    });
  }

  // 4. Active Window Check-In
  if (pacing.activeWindow && !pacing.isProteinBehind && remainingProteinG >= 10) {
    const pick = pickBestAlertFood(
      foods,
      profile,
      pacing.activeWindow.targetProteinG,
      remainingCalories,
      pacing.activeWindow.id
    );
    alerts.push({
      id: `window-${pacing.activeWindow.id}`,
      severity: 'info',
      type: 'window_active',
      title: `${pacing.activeWindow.label} window is open`,
      message: `Target ~${pacing.activeWindow.targetProteinG}g protein between ${formatHour(
        pacing.activeWindow.startHour
      )} and ${formatHour(pacing.activeWindow.endHour)}.${
        pick ? ` Great fit: ${pick.name} (${pick.protein}g protein).` : ''
      }`,
      suggestedFood: pick,
      windowLabel: `${formatHour(pacing.activeWindow.startHour)}–${formatHour(
        pacing.activeWindow.endHour
      )}`,
      actionMeal: pacing.activeWindow.id,
    });
  }

  // 5. Calories Behind Alert
  if (pacing.isCaloriesBehind) {
    const pick = pickBestAlertFood(
      foods,
      profile,
      remainingProteinG,
      pacing.calorieGap,
      suggestedMeal
    );
    alerts.push({
      id: `cal-behind-${Math.floor(pacing.currentHour)}`,
      severity: 'gentle',
      type: 'calories_behind',
      title: `Energy check: ${Math.round(pacing.calorieGap)} kcal behind schedule`,
      message: `You've logged ${Math.round(totals.calories)} of ~${pacing.expectedCalories} expected kcal by now. Under-fueling can drain focus and workout power — add a balanced meal or snack.`,
      deficitCalories: Math.round(pacing.calorieGap),
      suggestedFood: pick,
      actionMeal: suggestedMeal,
    });
  }

  // 6. Hydration Check
  const expectedWater = Math.round(targets.waterMl * Math.max(0, pacing.expectedProgress - 0.1));
  if (pacing.expectedProgress > 0.25 && waterMl < expectedWater - 400) {
    const behindMl = expectedWater - waterMl;
    alerts.push({
      id: 'hydration-nudge',
      severity: 'info',
      type: 'hydration',
      title: `Hydration reminder (~${Math.round(behindMl / 250)} glasses behind)`,
      message: `Drinking water alongside protein helps digestion and joint recovery. You're at ${(
        waterMl / 1000
      ).toFixed(1)}L of ${(targets.waterMl / 1000).toFixed(1)}L today.`,
    });
  }

  // 7. All On Track celebration
  if (!pacing.isProteinBehind && !pacing.isCaloriesBehind) {
    const hitProtein = totals.protein >= targets.proteinG * 0.95;
    alerts.push({
      id: 'on-track',
      severity: 'success',
      type: 'on_track',
      title: hitProtein ? 'Daily protein goal smashed!' : 'Great pacing today — keep it going',
      message: hitProtein
        ? `You've reached ${Math.round(totals.protein)}g of your ${targets.proteinG}g protein target. Nice consistency!`
        : `You're right on schedule with ${Math.round(totals.protein)}g protein and ${Math.round(
            totals.calories
          )} kcal.${
            pacing.nextWindow
              ? ` Next protein window: ${pacing.nextWindow.label} at ${formatHour(
                  pacing.nextWindow.startHour
                )}.`
              : ''
          }`,
    });
  }

  return alerts;
}

export function canUseBrowserNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (!canUseBrowserNotifications()) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      tag: 'fuelfit-reminder',
    });
    return true;
  } catch {
    return false;
  }
}
