import {
  Goal,
  PlannedExercise,
  TrainingFocusMode,
  UserProfile,
  WorkoutDayPlan,
  WorkoutEquipment,
  WorkoutSplit,
} from '../types/nutrition';
import { MUSCLE_FOCUS_SPLIT, PPL_SPLIT, SplitDayBlueprint } from '../data/workouts';

/**
 * Maps user nutrition goal to training focus mode.
 */
export function resolveTrainingMode(goal: Goal): TrainingFocusMode {
  if (goal === 'fat_loss') return 'lean';
  if (goal === 'muscle_gain' || goal === 'weight_gain') return 'gain';
  return 'balanced';
}

/**
 * Calculates realistic workout calories burned using the MET equation:
 * kcal = MET * weightKg * (durationMinutes / 60)
 */
export function estimateWorkoutCalories(
  met: number,
  weightKg: number,
  durationMinutes: number
): number {
  const safeWeight = Math.max(30, Number.isFinite(weightKg) ? weightKg : 70);
  const safeDuration = Math.max(10, Number.isFinite(durationMinutes) ? durationMinutes : 45);
  return Math.round(met * safeWeight * (safeDuration / 60));
}

function buildPlannedExercise(
  ex: SplitDayBlueprint['exercises'][number],
  mode: TrainingFocusMode,
  equipment: WorkoutEquipment,
  age: number,
  isRestDay: boolean
): PlannedExercise {
  const isSenior = age >= 50;
  let name = equipment === 'home' && ex.homeName ? ex.homeName : ex.name;
  let jointAdjusted = false;

  if (isSenior && ex.seniorSafeName) {
    name = ex.seniorSafeName;
    jointAdjusted = true;
  }

  const cue = equipment === 'home' && ex.homeCue ? ex.homeCue : ex.cue;

  if (isRestDay) {
    return {
      id: ex.id,
      name,
      muscleGroup: ex.muscleGroup,
      sets: 1,
      reps: '15–30 min',
      restSec: 0,
      isCompound: false,
      cue,
      jointAdjusted,
    };
  }

  // Dynamic sets, reps, and rest tuned to goal + compound vs isolation + age recovery
  let sets = 3;
  let reps = '10–12';
  let restSec = 60;

  if (mode === 'lean') {
    sets = ex.isCompound ? 3 : 3;
    reps = ex.isCompound ? '10–12' : '12–15';
    restSec = ex.isCompound ? 60 : 45;
  } else if (mode === 'gain') {
    sets = ex.isCompound ? 4 : 3;
    reps = ex.isCompound ? '6–10' : '8–12';
    restSec = ex.isCompound ? 105 : 75;
  } else {
    sets = 3;
    reps = ex.isCompound ? '8–12' : '10–12';
    restSec = ex.isCompound ? 75 : 60;
  }

  // Gentle extra recovery rest for adults 50+
  if (isSenior && restSec > 0) {
    restSec = Math.min(135, restSec + 15);
  }

  return {
    id: ex.id,
    name,
    muscleGroup: ex.muscleGroup,
    sets,
    reps,
    restSec,
    isCompound: ex.isCompound,
    cue,
    jointAdjusted,
  };
}

/**
 * Generates the personalized Monday–Sunday workout plan for the user's goal,
 * split preference, equipment, age, and weight.
 */
export function generateWeeklyWorkoutPlan(
  profile: UserProfile,
  splitOverride?: WorkoutSplit,
  equipmentOverride?: WorkoutEquipment
): WorkoutDayPlan[] {
  const split = splitOverride ?? profile.workoutSplit ?? 'muscle_focus';
  const equipment = equipmentOverride ?? profile.workoutEquipment ?? 'gym';
  const mode = resolveTrainingMode(profile.goal);
  const blueprints = split === 'ppl' ? PPL_SPLIT : MUSCLE_FOCUS_SPLIT;

  return blueprints.map((bp) => {
    const durationMin =
      mode === 'lean'
        ? bp.baseDurationLean
        : mode === 'gain'
        ? bp.baseDurationGain
        : Math.round((bp.baseDurationLean + bp.baseDurationGain) / 2);

    const met =
      mode === 'lean' ? bp.metLean : mode === 'gain' ? bp.metGain : (bp.metLean + bp.metGain) / 2;

    const estimatedCaloriesBurned = estimateWorkoutCalories(met, profile.weightKg, durationMin);

    // Post-workout recovery protein: scaled gently to body weight (~0.35 g/kg, 20–40g range)
    const postWorkoutProteinG = bp.isRestDay
      ? Math.round(Math.max(15, Math.min(28, profile.weightKg * 0.25)))
      : Math.round(Math.max(20, Math.min(40, profile.weightKg * (mode === 'gain' ? 0.4 : 0.36))));

    const warmup =
      profile.age >= 50 && !bp.isRestDay
        ? `Extended joint warm-up: 7–8 min — ${bp.warmup}`
        : bp.warmup;

    const finisher =
      mode === 'lean'
        ? bp.finisherLean
        : mode === 'gain'
        ? bp.finisherGain
        : bp.finisherBalanced;

    const coachTip =
      mode === 'lean'
        ? bp.coachTipLean
        : mode === 'gain'
        ? bp.coachTipGain
        : bp.coachTipBalanced;

    return {
      day: bp.day,
      dayLabel: bp.dayLabel,
      shortDay: bp.shortDay,
      title: bp.title,
      muscleBadges: bp.muscleBadges,
      emoji: bp.emoji,
      accent: bp.accent,
      isRestDay: bp.isRestDay,
      trainingMode: mode,
      durationMin,
      estimatedCaloriesBurned,
      postWorkoutProteinG,
      warmup,
      finisher,
      coachTip,
      exercises: bp.exercises.map((ex) =>
        buildPlannedExercise(ex, mode, equipment, profile.age, bp.isRestDay)
      ),
    };
  });
}

export function getModeMeta(mode: TrainingFocusMode): {
  label: string;
  tagline: string;
  badgeClass: string;
} {
  if (mode === 'lean') {
    return {
      label: 'Lean / Fat Loss Mode',
      tagline: 'Higher reps (12–15), brisk 45–60s rest & conditioning finishers',
      badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    };
  }
  if (mode === 'gain') {
    return {
      label: 'Weight / Muscle Gain Mode',
      tagline: 'Progressive strength (6–10 reps), 4 compound sets & 75–105s rest',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    };
  }
  return {
    label: 'Balanced Fitness Mode',
    tagline: 'Moderate volume (8–12 reps), 60–75s rest & steady mobility',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  };
}
