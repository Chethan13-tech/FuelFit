import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DailyTotals,
  DailyWaterLog,
  DayOfWeek,
  FoodItem,
  LogEntry,
  MealSlot,
  UserProfile,
  WeightEntry,
  WorkoutDayPlan,
  WorkoutLog,
} from '../types/nutrition';
import { FOOD_DATABASE } from '../data/foods';
import { jsDayToDayOfWeek } from '../data/workouts';
import { calculateNutritionTargets } from '../utils/calculations';
import { generateWeeklyWorkoutPlan } from '../utils/workoutEngine';
import { generateAlerts, computePacing, sendBrowserNotification } from '../utils/alerts';
import { getPastDateKey, getTodayKey } from '../utils/units';
import {
  clearAllFuelFitData,
  loadCustomFoods,
  loadDismissedAlerts,
  loadLogs,
  loadProfile,
  loadWater,
  loadWeights,
  loadWorkoutLogs,
  saveCustomFoods,
  saveDismissedAlerts,
  saveLogs,
  saveProfile,
  saveWater,
  saveWeights,
  saveWorkoutLogs,
} from '../utils/storage';

export function useFuelFitStore() {
  const [profile, setProfileState] = useState<UserProfile | null>(() => loadProfile());
  const [logs, setLogsState] = useState<LogEntry[]>(() => loadLogs());
  const [waterByDate, setWaterState] = useState<DailyWaterLog>(() => loadWater());
  const [weights, setWeightsState] = useState<WeightEntry[]>(() => loadWeights());
  const [customFoods, setCustomFoodsState] = useState<FoodItem[]>(() => loadCustomFoods());
  const [workoutLogs, setWorkoutLogsState] = useState<Record<string, WorkoutLog>>(() =>
    loadWorkoutLogs()
  );
  const [dismissedAlerts, setDismissedAlertsState] = useState<string[]>(() =>
    loadDismissedAlerts(getTodayKey())
  );
  const [clockTick, setClockTick] = useState<number>(() => Date.now());
  const [toast, setToast] = useState<{ message: string; accent: 'green' | 'orange' | 'blue' } | null>(
    null
  );

  // Refresh time-of-day pacing every 60 seconds
  useEffect(() => {
    const id = window.setInterval(() => setClockTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const showToast = useCallback(
    (message: string, accent: 'green' | 'orange' | 'blue' = 'green') => {
      setToast({ message, accent });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 2600);
    },
    []
  );

  const nowDate = useMemo(() => new Date(clockTick), [clockTick]);
  const todayKey = getTodayKey(nowDate);
  const todayDayOfWeek: DayOfWeek = jsDayToDayOfWeek(nowDate.getDay());

  const setProfile = useCallback(
    (next: UserProfile | null) => {
      setProfileState(next);
      saveProfile(next);
      if (next) {
        setWeightsState((prev) => {
          const key = getTodayKey();
          const exists = prev.some((w) => w.date === key);
          const updated = exists
            ? prev.map((w) => (w.date === key ? { ...w, weightKg: next.weightKg } : w))
            : [...prev, { date: key, weightKg: next.weightKg }].sort((a, b) =>
                a.date.localeCompare(b.date)
              );
          saveWeights(updated);
          return updated;
        });
      }
    },
    []
  );

  const allFoods = useMemo(() => [...customFoods, ...FOOD_DATABASE], [customFoods]);

  const targets = useMemo(() => {
    if (!profile) return null;
    return calculateNutritionTargets(profile);
  }, [profile]);

  const weeklyWorkoutPlan = useMemo<WorkoutDayPlan[]>(() => {
    if (!profile) return [];
    return generateWeeklyWorkoutPlan(profile);
  }, [profile]);

  const todayWorkoutPlan = useMemo(
    () => weeklyWorkoutPlan.find((d) => d.day === todayDayOfWeek) ?? weeklyWorkoutPlan[0] ?? null,
    [weeklyWorkoutPlan, todayDayOfWeek]
  );

  const todayWorkoutLog: WorkoutLog | null = workoutLogs[todayKey] ?? null;

  const todayLogs = useMemo(
    () => logs.filter((entry) => entry.date === todayKey),
    [logs, todayKey]
  );

  const todayTotals: DailyTotals = useMemo(
    () =>
      todayLogs.reduce(
        (acc, e) => ({
          calories: Math.round(acc.calories + e.calories),
          protein: Math.round((acc.protein + e.protein) * 10) / 10,
          carbs: Math.round((acc.carbs + e.carbs) * 10) / 10,
          fats: Math.round((acc.fats + e.fats) * 10) / 10,
        }),
        { calories: 0, protein: 0, carbs: 0, fats: 0 }
      ),
    [todayLogs]
  );

  const todayWaterMl = waterByDate[todayKey] ?? 0;

  const pacing = useMemo(() => {
    if (!profile || !targets || targets.safety.isBlocked) return null;
    return computePacing(profile, targets, todayTotals, nowDate);
  }, [profile, targets, todayTotals, nowDate]);

  const alerts = useMemo(() => {
    if (!profile || !targets || targets.safety.isBlocked) return [];
    return generateAlerts(
      profile,
      targets,
      todayTotals,
      todayWaterMl,
      allFoods,
      nowDate,
      todayWorkoutPlan,
      todayWorkoutLog
    );
  }, [profile, targets, todayTotals, todayWaterMl, allFoods, nowDate, todayWorkoutPlan, todayWorkoutLog]);

  const activeAlerts = useMemo(
    () => alerts.filter((a) => !dismissedAlerts.includes(`${todayKey}:${a.id}`)),
    [alerts, dismissedAlerts, todayKey]
  );

  // Trigger optional browser notification when urgent protein alert appears
  useEffect(() => {
    if (!profile?.browserNotificationsEnabled) return;
    const urgent = activeAlerts.find((a) => a.type === 'protein_behind' && a.severity === 'urgent');
    if (!urgent) return;
    const sentKey = `fuelfit_notified_${todayKey}_${urgent.id}`;
    try {
      if (window.sessionStorage.getItem(sentKey)) return;
      if (sendBrowserNotification('FuelFit Protein Reminder', urgent.message)) {
        window.sessionStorage.setItem(sentKey, '1');
      }
    } catch {
      // ignore
    }
  }, [activeAlerts, profile?.browserNotificationsEnabled, todayKey]);

  const addLog = useCallback(
    (food: FoodItem, meal: MealSlot, servings = 1) => {
      const safeServings = Math.max(0.5, Math.min(10, servings));
      const entry: LogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: todayKey,
        meal,
        foodId: food.id,
        foodName: food.name,
        emoji: food.emoji,
        servings: safeServings,
        servingLabel: food.servingLabel,
        calories: Math.round(food.calories * safeServings),
        protein: Math.round(food.protein * safeServings * 10) / 10,
        carbs: Math.round(food.carbs * safeServings * 10) / 10,
        fats: Math.round(food.fats * safeServings * 10) / 10,
        loggedAt: new Date().toISOString(),
      };
      setLogsState((prev) => {
        const next = [entry, ...prev];
        saveLogs(next);
        return next;
      });
      showToast(`Added ${food.name} (+${entry.protein}g protein)`, 'green');
    },
    [todayKey, showToast]
  );

  /**
   * Scales an existing logged entry cleanly when the user adjusts servings (+/-).
   */
  const updateLogServings = useCallback((id: string, delta: number) => {
    setLogsState((prev) => {
      const next = prev.map((entry) => {
        if (entry.id !== id) return entry;
        const oldServings = Math.max(0.5, entry.servings);
        const newServings = Math.max(0.5, Math.min(10, Math.round((oldServings + delta) * 2) / 2));
        if (newServings === oldServings) return entry;
        const ratio = newServings / oldServings;
        return {
          ...entry,
          servings: newServings,
          calories: Math.round(entry.calories * ratio),
          protein: Math.round(entry.protein * ratio * 10) / 10,
          carbs: Math.round(entry.carbs * ratio * 10) / 10,
          fats: Math.round(entry.fats * ratio * 10) / 10,
        };
      });
      saveLogs(next);
      return next;
    });
  }, []);

  const removeLog = useCallback(
    (id: string) => {
      setLogsState((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveLogs(next);
        return next;
      });
      showToast('Removed food entry', 'orange');
    },
    [showToast]
  );

  const addWater = useCallback(
    (deltaMl: number) => {
      setWaterState((prev) => {
        const current = prev[todayKey] ?? 0;
        const nextVal = Math.max(0, Math.min(8000, current + deltaMl));
        const next = { ...prev, [todayKey]: nextVal };
        saveWater(next);
        return next;
      });
      if (deltaMl > 0) {
        showToast(`+${deltaMl} ml water logged`, 'blue');
      }
    },
    [todayKey, showToast]
  );

  const addWeightEntry = useCallback(
    (weightKg: number, date = todayKey, note?: string) => {
      const cleanWeight = Math.round(weightKg * 10) / 10;
      setWeightsState((prev) => {
        const without = prev.filter((w) => w.date !== date);
        const next = [...without, { date, weightKg: cleanWeight, note }].sort((a, b) =>
          a.date.localeCompare(b.date)
        );
        saveWeights(next);
        return next;
      });
      if (date === todayKey) {
        setProfileState((prev) => {
          if (!prev) return prev;
          const next = { ...prev, weightKg: cleanWeight };
          saveProfile(next);
          return next;
        });
      }
      showToast('Weight saved — nutrition & workout burn updated!', 'green');
    },
    [todayKey, showToast]
  );

  const addCustomFood = useCallback(
    (food: Omit<FoodItem, 'id' | 'isCustom'>) => {
      const newFood: FoodItem = {
        ...food,
        id: `custom-${Date.now()}`,
        isCustom: true,
      };
      setCustomFoodsState((prev) => {
        const next = [newFood, ...prev];
        saveCustomFoods(next);
        return next;
      });
      showToast(`Saved "${newFood.name}" to your foods`, 'green');
      return newFood;
    },
    [showToast]
  );

  const toggleExerciseDone = useCallback(
    (dayPlan: WorkoutDayPlan, exerciseId: string, dateKey = todayKey) => {
      if (!profile) return;
      setWorkoutLogsState((prev) => {
        const existing = prev[dateKey];
        const currentIds =
          existing && existing.day === dayPlan.day ? existing.completedExerciseIds : [];
        const has = currentIds.includes(exerciseId);
        const nextIds = has
          ? currentIds.filter((id) => id !== exerciseId)
          : [...currentIds, exerciseId];
        const allDone =
          dayPlan.exercises.length > 0 && nextIds.length >= dayPlan.exercises.length;
        const nextLog: WorkoutLog = {
          date: dateKey,
          day: dayPlan.day,
          split: profile.workoutSplit,
          title: dayPlan.title,
          completedExerciseIds: nextIds,
          isCompleted: allDone,
          estimatedCaloriesBurned: dayPlan.estimatedCaloriesBurned,
          completedAt: allDone ? new Date().toISOString() : undefined,
        };
        const next = { ...prev, [dateKey]: nextLog };
        saveWorkoutLogs(next);
        if (allDone && !existing?.isCompleted) {
          showToast(
            `${dayPlan.title} complete! (~${dayPlan.estimatedCaloriesBurned} kcal burned)`,
            'green'
          );
        }
        return next;
      });
    },
    [profile, todayKey, showToast]
  );

  const markWorkoutComplete = useCallback(
    (dayPlan: WorkoutDayPlan, dateKey = todayKey) => {
      if (!profile) return;
      setWorkoutLogsState((prev) => {
        const existing = prev[dateKey];
        const wasDone = existing?.isCompleted && existing?.day === dayPlan.day;
        const nextLog: WorkoutLog = wasDone
          ? {
              date: dateKey,
              day: dayPlan.day,
              split: profile.workoutSplit,
              title: dayPlan.title,
              completedExerciseIds: [],
              isCompleted: false,
              estimatedCaloriesBurned: dayPlan.estimatedCaloriesBurned,
            }
          : {
              date: dateKey,
              day: dayPlan.day,
              split: profile.workoutSplit,
              title: dayPlan.title,
              completedExerciseIds: dayPlan.exercises.map((e) => e.id),
              isCompleted: true,
              estimatedCaloriesBurned: dayPlan.estimatedCaloriesBurned,
              completedAt: new Date().toISOString(),
            };
        const next = { ...prev, [dateKey]: nextLog };
        saveWorkoutLogs(next);
        showToast(
          wasDone
            ? `Unmarked ${dayPlan.title}`
            : `Workout done! Refuel with ~${dayPlan.postWorkoutProteinG}g protein`,
          wasDone ? 'orange' : 'green'
        );
        return next;
      });
    },
    [profile, todayKey, showToast]
  );

  const dismissAlert = useCallback(
    (alertId: string) => {
      const key = `${todayKey}:${alertId}`;
      setDismissedAlertsState((prev) => {
        const pruned = prev.filter((id) => id.startsWith(`${todayKey}:`));
        if (pruned.includes(key)) return pruned;
        const next = [...pruned, key];
        saveDismissedAlerts(next);
        return next;
      });
    },
    [todayKey]
  );

  const resetAllData = useCallback(() => {
    clearAllFuelFitData();
    setProfileState(null);
    setLogsState([]);
    setWaterState({});
    setWeightsState([]);
    setCustomFoodsState([]);
    setWorkoutLogsState({});
    setDismissedAlertsState([]);
  }, []);

  const seedDemoHistory = useCallback(() => {
    if (!profile || !targets || targets.safety.isBlocked) return;
    const demoLogs: LogEntry[] = [];
    const demoWeights: WeightEntry[] = [];
    const demoWater: DailyWaterLog = { ...waterByDate };
    const demoWorkouts: Record<string, WorkoutLog> = { ...workoutLogs };
    const variations = [0.88, 1.03, 0.94, 1.06, 0.91, 0.99];
    for (let i = 6; i >= 1; i--) {
      const dayKey = getPastDateKey(i);
      const dt = new Date(nowDate);
      dt.setDate(dt.getDate() - i);
      const dayOfWeek = jsDayToDayOfWeek(dt.getDay());
      const planForDay = weeklyWorkoutPlan.find((p) => p.day === dayOfWeek);
      const v = variations[i - 1];

      demoLogs.push({
        id: `demo-${dayKey}-b`,
        date: dayKey,
        meal: 'breakfast',
        foodId: 'demo-b',
        foodName: 'Morning Protein Meal',
        emoji: '🥣',
        servings: 1,
        servingLabel: '1 meal',
        calories: Math.round(targets.calories * 0.27 * v),
        protein: Math.round(targets.proteinG * 0.26 * v),
        carbs: Math.round(targets.carbsG * 0.28 * v),
        fats: Math.round(targets.fatsG * 0.24 * v),
        loggedAt: `${dayKey}T08:30:00.000Z`,
      });
      demoLogs.push({
        id: `demo-${dayKey}-l`,
        date: dayKey,
        meal: 'lunch',
        foodId: 'demo-l',
        foodName: 'Midday Balanced Bowl',
        emoji: '🍛',
        servings: 1,
        servingLabel: '1 meal',
        calories: Math.round(targets.calories * 0.35 * v),
        protein: Math.round(targets.proteinG * 0.35 * v),
        carbs: Math.round(targets.carbsG * 0.36 * v),
        fats: Math.round(targets.fatsG * 0.35 * v),
        loggedAt: `${dayKey}T13:15:00.000Z`,
      });
      demoLogs.push({
        id: `demo-${dayKey}-d`,
        date: dayKey,
        meal: 'dinner',
        foodId: 'demo-d',
        foodName: 'Evening Recovery Dinner',
        emoji: '🍽️',
        servings: 1,
        servingLabel: '1 meal',
        calories: Math.round(targets.calories * 0.32 * v),
        protein: Math.round(targets.proteinG * 0.34 * v),
        carbs: Math.round(targets.carbsG * 0.3 * v),
        fats: Math.round(targets.fatsG * 0.34 * v),
        loggedAt: `${dayKey}T20:00:00.000Z`,
      });
      demoWater[dayKey] = Math.round(targets.waterMl * v);

      if (planForDay && !planForDay.isRestDay && i !== 2 && !demoWorkouts[dayKey]) {
        demoWorkouts[dayKey] = {
          date: dayKey,
          day: dayOfWeek,
          split: profile.workoutSplit,
          title: planForDay.title,
          completedExerciseIds: planForDay.exercises.map((e) => e.id),
          isCompleted: true,
          estimatedCaloriesBurned: planForDay.estimatedCaloriesBurned,
          completedAt: `${dayKey}T18:15:00.000Z`,
        };
      }

      const drift =
        profile.goal === 'fat_loss'
          ? i * 0.08
          : profile.goal === 'muscle_gain' || profile.goal === 'weight_gain'
          ? -i * 0.06
          : i % 2 === 0
          ? 0.1
          : -0.1;
      demoWeights.push({
        date: dayKey,
        weightKg: Math.round((profile.weightKg + drift) * 10) / 10,
      });
    }

    setLogsState((prev) => {
      const nonDemo = prev.filter((l) => !l.id.startsWith('demo-'));
      const next = [...nonDemo, ...demoLogs];
      saveLogs(next);
      return next;
    });
    setWaterState(demoWater);
    saveWater(demoWater);
    setWorkoutLogsState(demoWorkouts);
    saveWorkoutLogs(demoWorkouts);
    setWeightsState((prev) => {
      const existingDates = new Set(prev.map((w) => w.date));
      const merged = [
        ...prev,
        ...demoWeights.filter((w) => !existingDates.has(w.date)),
      ].sort((a, b) => a.date.localeCompare(b.date));
      saveWeights(merged);
      return merged;
    });
    showToast('Loaded 6-day sample nutrition & workout history', 'blue');
  }, [profile, targets, waterByDate, workoutLogs, weeklyWorkoutPlan, nowDate, showToast]);

  const weeklySeries = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const dateKey = getPastDateKey(i, nowDate);
      const dayLogs = logs.filter((l) => l.date === dateKey);
      const cals = Math.round(dayLogs.reduce((s, l) => s + l.calories, 0));
      const prot = Math.round(dayLogs.reduce((s, l) => s + l.protein, 0));
      const water = waterByDate[dateKey] ?? 0;
      const wLog = workoutLogs[dateKey];
      out.push({
        date: dateKey,
        calories: cals,
        protein: prot,
        waterMl: water,
        targetCalories: targets?.calories ?? 0,
        targetProtein: targets?.proteinG ?? 0,
        workoutDone: Boolean(wLog?.isCompleted),
        workoutTitle: wLog?.title,
        workoutBurnKcal: wLog?.isCompleted ? wLog.estimatedCaloriesBurned : 0,
        isToday: i === 0,
      });
    }
    return out;
  }, [logs, waterByDate, workoutLogs, targets, nowDate]);

  const currentStreak = useMemo(() => {
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const key = getPastDateKey(i, nowDate);
      const hasLog = logs.some((l) => l.date === key);
      const hasWorkout = Boolean(workoutLogs[key]?.isCompleted);
      if (hasLog || hasWorkout) {
        streak += 1;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  }, [logs, workoutLogs, nowDate]);

  const weeklyWorkoutsCompleted = weeklySeries.filter((d) => d.workoutDone).length;

  return {
    profile,
    setProfile,
    targets,
    allFoods,
    todayKey,
    todayDayOfWeek,
    todayLogs,
    todayTotals,
    todayWaterMl,
    weeklyWorkoutPlan,
    todayWorkoutPlan,
    todayWorkoutLog,
    workoutLogs,
    weeklyWorkoutsCompleted,
    currentStreak,
    pacing,
    alerts,
    activeAlerts,
    weeklySeries,
    weights,
    toast,
    addLog,
    updateLogServings,
    removeLog,
    addWater,
    addWeightEntry,
    addCustomFood,
    toggleExerciseDone,
    markWorkoutComplete,
    dismissAlert,
    resetAllData,
    seedDemoHistory,
    showToast,
  };
}
