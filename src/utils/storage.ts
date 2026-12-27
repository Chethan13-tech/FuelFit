import {
  DailyWaterLog,
  FoodItem,
  LogEntry,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from '../types/nutrition';

const KEYS = {
  profile: 'fuelfit_profile_v1',
  logs: 'fuelfit_logs_v1',
  water: 'fuelfit_water_v1',
  weights: 'fuelfit_weights_v1',
  customFoods: 'fuelfit_custom_foods_v1',
  workoutLogs: 'fuelfit_workouts_v1',
  theme: 'fuelfit_theme_v1',
  dismissedAlerts: 'fuelfit_dismissed_alerts_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Schema migration helper: safely hydrates older saved profiles with new fields.
 */
export function normalizeProfile(raw: Partial<UserProfile> | null): UserProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!Number.isFinite(raw.age) || !Number.isFinite(raw.heightCm) || !Number.isFinite(raw.weightKg)) {
    return null;
  }
  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Friend',
    age: Number(raw.age),
    sex: raw.sex === 'female' ? 'female' : 'male',
    heightCm: Number(raw.heightCm),
    weightKg: Number(raw.weightKg),
    activityLevel: raw.activityLevel ?? 'moderate',
    dietType: raw.dietType ?? 'vegetarian',
    allergies: Array.isArray(raw.allergies) ? raw.allergies : [],
    goal: raw.goal ?? 'general_fitness',
    calorieAdjustmentOverride:
      typeof raw.calorieAdjustmentOverride === 'number' && Number.isFinite(raw.calorieAdjustmentOverride)
        ? raw.calorieAdjustmentOverride
        : undefined,
    proteinPerKgOverride:
      typeof raw.proteinPerKgOverride === 'number' && Number.isFinite(raw.proteinPerKgOverride)
        ? raw.proteinPerKgOverride
        : undefined,
    unitSystem: raw.unitSystem === 'imperial' ? 'imperial' : 'metric',
    medicalConditions: Array.isArray(raw.medicalConditions) ? raw.medicalConditions : [],
    reminderStartHour:
      typeof raw.reminderStartHour === 'number' ? raw.reminderStartHour : 7,
    reminderEndHour:
      typeof raw.reminderEndHour === 'number' ? raw.reminderEndHour : 21,
    browserNotificationsEnabled: Boolean(raw.browserNotificationsEnabled),
    workoutSplit: raw.workoutSplit === 'ppl' ? 'ppl' : 'muscle_focus',
    workoutEquipment: raw.workoutEquipment === 'home' ? 'home' : 'gym',
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function loadProfile(): UserProfile | null {
  return normalizeProfile(safeRead<Partial<UserProfile> | null>(KEYS.profile, null));
}

export function saveProfile(profile: UserProfile | null): void {
  if (!profile) {
    try {
      window.localStorage.removeItem(KEYS.profile);
    } catch {
      // ignore
    }
    return;
  }
  safeWrite(KEYS.profile, profile);
}

export function loadLogs(): LogEntry[] {
  const data = safeRead<LogEntry[]>(KEYS.logs, []);
  return Array.isArray(data) ? data : [];
}

export function saveLogs(logs: LogEntry[]): void {
  safeWrite(KEYS.logs, logs);
}

export function loadWater(): DailyWaterLog {
  const data = safeRead<DailyWaterLog>(KEYS.water, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveWater(water: DailyWaterLog): void {
  safeWrite(KEYS.water, water);
}

export function loadWeights(): WeightEntry[] {
  const data = safeRead<WeightEntry[]>(KEYS.weights, []);
  return Array.isArray(data) ? data : [];
}

export function saveWeights(weights: WeightEntry[]): void {
  safeWrite(KEYS.weights, weights);
}

export function loadCustomFoods(): FoodItem[] {
  const data = safeRead<FoodItem[]>(KEYS.customFoods, []);
  return Array.isArray(data) ? data : [];
}

export function saveCustomFoods(foods: FoodItem[]): void {
  safeWrite(KEYS.customFoods, foods);
}

export function loadWorkoutLogs(): Record<string, WorkoutLog> {
  const data = safeRead<Record<string, WorkoutLog>>(KEYS.workoutLogs, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveWorkoutLogs(logs: Record<string, WorkoutLog>): void {
  safeWrite(KEYS.workoutLogs, logs);
}

export function loadTheme(): 'light' | 'dark' | null {
  try {
    const raw = window.localStorage.getItem(KEYS.theme);
    if (raw === 'light' || raw === 'dark') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadDismissedAlerts(todayKey?: string): string[] {
  const raw = safeRead<string[]>(KEYS.dismissedAlerts, []);
  if (!Array.isArray(raw)) return [];
  // Prune stale alerts from previous days so localStorage stays tiny & clean
  return todayKey ? raw.filter((id) => id.startsWith(`${todayKey}:`)) : raw;
}

export function saveDismissedAlerts(ids: string[]): void {
  safeWrite(KEYS.dismissedAlerts, ids);
}

export function clearAllFuelFitData(): void {
  Object.values(KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  });
}
