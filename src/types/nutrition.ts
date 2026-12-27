export type Sex = 'male' | 'female';
export type UnitSystem = 'metric' | 'imperial';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'very_active'
  | 'extra_active';

export type DietType =
  | 'vegetarian'
  | 'vegan'
  | 'eggetarian'
  | 'non_vegetarian';

export type Allergy =
  | 'dairy'
  | 'eggs'
  | 'peanuts'
  | 'tree_nuts'
  | 'soy'
  | 'gluten'
  | 'fish'
  | 'shellfish';

export type Goal =
  | 'weight_gain'
  | 'muscle_gain'
  | 'fat_loss'
  | 'maintenance'
  | 'general_fitness';

export type MedicalCondition =
  | 'pregnancy'
  | 'kidney_disease'
  | 'diabetes'
  | 'eating_disorder';

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type CuisineTag = 'indian' | 'international';

export type TabId = 'home' | 'workouts' | 'log' | 'foods' | 'alerts' | 'history';

export type WorkoutSplit = 'muscle_focus' | 'ppl';
export type WorkoutEquipment = 'gym' | 'home';
export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type TrainingFocusMode = 'lean' | 'gain' | 'balanced';

export interface UserProfile {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  dietType: DietType;
  allergies: Allergy[];
  goal: Goal;
  calorieAdjustmentOverride?: number;
  proteinPerKgOverride?: number;
  unitSystem: UnitSystem;
  medicalConditions: MedicalCondition[];
  reminderStartHour: number;
  reminderEndHour: number;
  browserNotificationsEnabled: boolean;
  workoutSplit: WorkoutSplit;
  workoutEquipment: WorkoutEquipment;
  createdAt: string;
}

export interface ProteinWindow {
  id: MealSlot;
  label: string;
  startHour: number;
  endHour: number;
  sharePercent: number;
  targetProteinG: number;
  targetCalories: number;
  tip: string;
}

export interface DynamicInsight {
  id: string;
  category: 'age' | 'height' | 'weight' | 'goal' | 'hydration';
  title: string;
  summary: string;
  badge: string;
  accent: 'green' | 'orange' | 'blue' | 'violet' | 'amber';
}

export interface SafetyStatus {
  isBlocked: boolean;
  reason: 'underage' | 'medical' | null;
  conditions: MedicalCondition[];
  headline: string;
  message: string;
  recommendations: string[];
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  activityFactor: number;
  calories: number;
  calorieAdjustment: number;
  floorApplied: boolean;
  floorNote?: string;
  macroNote?: string;
  proteinG: number;
  proteinMinG: number;
  proteinMaxG: number;
  proteinPerKg: number;
  proteinRangeLabel: string;
  proteinFormula: string;
  calorieFormula: string;
  monthlyWeightChangeKg: number;
  carbsG: number;
  fatsG: number;
  waterMl: number;
  waterGlasses: number;
  bmi: number;
  bmiCategory: string;
  expectedWeeklyWeightChangeKg: number;
  proteinWindows: ProteinWindow[];
  insights: DynamicInsight[];
  safety: SafetyStatus;
}

export interface FoodItem {
  id: string;
  name: string;
  subtitle: string;
  cuisine: CuisineTag;
  dietLevels: DietType[];
  allergens: Allergy[];
  servingLabel: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber?: number;
  idealMeals: MealSlot[];
  quickPrep: boolean;
  tags: string[];
  emoji: string;
  isCustom?: boolean;
}

export interface LogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealSlot;
  foodId: string;
  foodName: string;
  emoji: string;
  servings: number;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  loggedAt: string; // ISO string
}

export interface DailyWaterLog {
  [date: string]: number; // milliliters
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  homeName?: string;
  seniorSafeName?: string;
  muscleGroup: string;
  isCompound: boolean;
  highImpact?: boolean;
  cue: string;
  homeCue?: string;
}

export interface PlannedExercise {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  restSec: number;
  isCompound: boolean;
  cue: string;
  jointAdjusted: boolean;
}

export interface WorkoutDayPlan {
  day: DayOfWeek;
  dayLabel: string;
  shortDay: string;
  title: string;
  muscleBadges: string[];
  emoji: string;
  accent: 'green' | 'orange' | 'blue' | 'violet' | 'amber' | 'rose';
  isRestDay: boolean;
  trainingMode: TrainingFocusMode;
  durationMin: number;
  estimatedCaloriesBurned: number;
  postWorkoutProteinG: number;
  warmup: string;
  finisher: string;
  coachTip: string;
  exercises: PlannedExercise[];
}

export interface WorkoutLog {
  date: string; // YYYY-MM-DD
  day: DayOfWeek;
  split: WorkoutSplit;
  title: string;
  completedExerciseIds: string[];
  isCompleted: boolean;
  estimatedCaloriesBurned: number;
  completedAt?: string;
}

export interface FuelFitAlert {
  id: string;
  severity: 'urgent' | 'gentle' | 'success' | 'info';
  type:
    | 'protein_behind'
    | 'calories_behind'
    | 'window_active'
    | 'post_workout'
    | 'hydration'
    | 'rest_night'
    | 'on_track';
  title: string;
  message: string;
  deficitProteinG?: number;
  deficitCalories?: number;
  suggestedFood?: FoodItem;
  windowLabel?: string;
  actionMeal?: MealSlot;
}

export interface PacingSnapshot {
  currentHour: number;
  expectedProgress: number;
  expectedProteinG: number;
  expectedCalories: number;
  actualProteinG: number;
  actualCalories: number;
  proteinGapG: number;
  calorieGap: number;
  activeWindow: ProteinWindow | null;
  nextWindow: ProteinWindow | null;
  isProteinBehind: boolean;
  isCaloriesBehind: boolean;
  isLateNight: boolean;
}

export interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}
