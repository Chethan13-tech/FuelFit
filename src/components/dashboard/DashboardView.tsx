import React, { useMemo } from 'react';
import {
  BellRing,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplets,
  Dumbbell,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DailyTotals,
  FoodItem,
  FuelFitAlert,
  LogEntry,
  MealSlot,
  NutritionTargets,
  PacingSnapshot,
  TabId,
  UserProfile,
  WorkoutDayPlan,
  WorkoutLog,
} from '../../types/nutrition';
import { ProgressRing } from '../ui/ProgressRing';
import { DynamicInsightCard } from './DynamicInsightCard';
import { DisclaimerBanner } from '../ui/DisclaimerBanner';
import { rankFoodsForGap } from '../../utils/foodEngine';
import { GOAL_META } from '../../utils/calculations';
import { formatHour } from '../../utils/alerts';
import { formatHeight, formatWater, formatWeight, formatWeightDelta } from '../../utils/units';

interface DashboardViewProps {
  profile: UserProfile;
  targets: NutritionTargets;
  totals: DailyTotals;
  waterMl: number;
  todayLogs: LogEntry[];
  todayWorkoutPlan: WorkoutDayPlan | null;
  todayWorkoutLog: WorkoutLog | null;
  pacing: PacingSnapshot | null;
  activeAlerts: FuelFitAlert[];
  foods: FoodItem[];
  onQuickLog: (food: FoodItem, meal: MealSlot) => void;
  onUpdateServings: (id: string, delta: number) => void;
  onRemoveLog: (id: string) => void;
  onAddWater: (deltaMl: number) => void;
  onNavigate: (tab: TabId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  targets,
  totals,
  waterMl,
  todayLogs,
  todayWorkoutPlan,
  todayWorkoutLog,
  pacing,
  activeAlerts,
  foods,
  onQuickLog,
  onUpdateServings,
  onRemoveLog,
  onAddWater,
  onNavigate,
}) => {
  const remainingProtein = Math.max(0, Math.round(targets.proteinG - totals.protein));
  const remainingCalories = Math.max(0, Math.round(targets.calories - totals.calories));
  const suggestedMeal: MealSlot = pacing?.activeWindow?.id ?? pacing?.nextWindow?.id ?? 'snack';

  const topPicks = useMemo(
    () =>
      rankFoodsForGap(foods, profile, remainingProtein, remainingCalories, suggestedMeal).slice(
        0,
        4
      ),
    [foods, profile, remainingProtein, remainingCalories, suggestedMeal]
  );

  const primaryAlert = activeAlerts.find(
    (a) => a.type === 'protein_behind' || a.type === 'window_active' || a.type === 'calories_behind'
  ) ?? activeAlerts[0];

  const carbsPct = Math.min(100, Math.round((totals.carbs / Math.max(1, targets.carbsG)) * 100));
  const fatsPct = Math.min(100, Math.round((totals.fats / Math.max(1, targets.fatsG)) * 100));
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, targets.waterMl)) * 100));

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Hero greeting + profile snapshot chips */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            {greeting}, {profile.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">
            Today’s Fuel Plan
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200">
            {GOAL_META[profile.goal].shortLabel}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200 tabular-nums">
            {profile.age}y · {formatHeight(profile.heightCm, profile.unitSystem)} · {formatWeight(profile.weightKg, profile.unitSystem)}
          </span>
        </div>
      </div>

      {/* Timely Protein Alert Banner */}
      {primaryAlert && (
        <div
          className={`rounded-3xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center gap-3.5 shadow-sm ${
            primaryAlert.severity === 'urgent'
              ? 'bg-gradient-to-r from-orange-500/15 to-amber-500/10 border-orange-500/35 dark:from-orange-500/20 dark:to-amber-500/10'
              : primaryAlert.severity === 'gentle'
              ? 'bg-amber-500/12 border-amber-500/30'
              : primaryAlert.severity === 'success'
              ? 'bg-emerald-500/12 border-emerald-500/30'
              : 'bg-sky-500/12 border-sky-500/30'
          }`}
        >
          <div className="flex items-start gap-3 flex-1">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                primaryAlert.severity === 'urgent'
                  ? 'bg-orange-500 text-white'
                  : primaryAlert.severity === 'gentle'
                  ? 'bg-amber-500 text-white'
                  : primaryAlert.severity === 'success'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-600 text-white'
              }`}
            >
              <BellRing className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-[15px] font-extrabold text-stone-900 dark:text-white leading-snug">
                {primaryAlert.title}
              </div>
              <p className="text-xs text-stone-700 dark:text-stone-300 mt-0.5 leading-relaxed">
                {primaryAlert.message}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {primaryAlert.suggestedFood && (
              <button
                type="button"
                onClick={() =>
                  onQuickLog(
                    primaryAlert.suggestedFood!,
                    primaryAlert.actionMeal ?? suggestedMeal
                  )
                }
                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Log {primaryAlert.suggestedFood.protein}g
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="min-h-[44px] px-3 rounded-xl bg-white/80 dark:bg-white/10 text-stone-800 dark:text-stone-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              Schedule
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Progress Rings Card */}
      <section className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Live Daily Rings
          </div>
          {pacing && (
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 dark:text-stone-400">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-600 bg-white dark:bg-stone-900" />
              Pace marker for {formatHour(pacing.currentHour)}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-8 place-items-center">
          <ProgressRing
            value={totals.calories}
            target={targets.calories}
            color="#c86420"
            label="Calories"
            unit="kcal"
            expectedMarker={pacing ? Math.max(0, pacing.expectedProgress - 0.04) : undefined}
          />
          <ProgressRing
            value={totals.protein}
            target={targets.proteinG}
            color="#0f6346"
            label="Protein"
            unit="g"
            expectedMarker={pacing ? Math.max(0, pacing.expectedProgress - 0.04) : undefined}
          />
        </div>

        {/* Exact Personal Formula Callout */}
        <div className="mt-5 formula-banner sheen-overlay rounded-2xl p-4 text-white space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="gold-pill text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
              Your Exact Formula
            </span>
            <span className="text-[11px] font-semibold text-emerald-100/90 tabular-nums">
              {targets.expectedWeeklyWeightChangeKg === 0
                ? 'Maintenance pace'
                : `Est. ${formatWeightDelta(targets.expectedWeeklyWeightChangeKg, profile.unitSystem)}/wk · ${formatWeightDelta(targets.monthlyWeightChangeKg, profile.unitSystem)}/mo`}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 tabular-nums">
            <div className="rounded-xl bg-black/20 px-3 py-2.5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-emerald-100/75">
                Daily Protein Formula
              </div>
              <div className="font-display text-sm font-extrabold text-white mt-0.5">
                {targets.proteinFormula}
              </div>
            </div>
            <div className="rounded-xl bg-black/20 px-3 py-2.5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-amber-100/75">
                Daily Calorie Formula
              </div>
              <div className="font-display text-sm font-extrabold text-white mt-0.5">
                {targets.calorieFormula}
              </div>
            </div>
          </div>
        </div>

        {/* Protein Range + BMR/TDEE pill footer */}
        <div className="mt-5 pt-4 border-t border-stone-200/80 dark:border-white/10 grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">BMR Floor</div>
            <div className="font-display text-sm font-extrabold tabular-nums text-stone-900 dark:text-white">
              {targets.bmr.toLocaleString()} <span className="text-[11px] font-normal">kcal</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">TDEE</div>
            <div className="font-display text-sm font-extrabold tabular-nums text-stone-900 dark:text-white">
              {targets.tdee.toLocaleString()} <span className="text-[11px] font-normal">kcal</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">Protein Band</div>
            <div className="font-display text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
              {targets.proteinMinG}–{targets.proteinMaxG}g
            </div>
          </div>
        </div>

        {targets.floorApplied && targets.floorNote && (
          <div className="mt-3 rounded-2xl px-3.5 py-2.5 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-medium">
            🛡️ {targets.floorNote}
          </div>
        )}
        {targets.macroNote && (
          <div className="mt-2 rounded-2xl px-3.5 py-2 bg-violet-500/10 text-violet-800 dark:text-violet-300 text-[11px] font-medium">
            ℹ️ {targets.macroNote}
          </div>
        )}

        {/* Secondary Macro Bars + Water */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Carbs */}
          <div className="rounded-2xl bg-stone-100/90 dark:bg-white/5 p-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-stone-700 dark:text-stone-200">Carbs</span>
              <span className="font-bold tabular-nums text-violet-700 dark:text-violet-400">
                {Math.round(totals.carbs)} / {targets.carbsG}g
              </span>
            </div>
            <div className="h-2 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-violet-600 rounded-full transition-all duration-500"
                style={{ width: `${carbsPct}%` }}
              />
            </div>
          </div>

          {/* Fats */}
          <div className="rounded-2xl bg-stone-100/90 dark:bg-white/5 p-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-stone-700 dark:text-stone-200">Fats</span>
              <span className="font-bold tabular-nums text-amber-700 dark:text-amber-400">
                {Math.round(totals.fats)} / {targets.fatsG}g
              </span>
            </div>
            <div className="h-2 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${fatsPct}%` }}
              />
            </div>
          </div>

          {/* Water quick widget */}
          <div className="rounded-2xl bg-sky-500/10 dark:bg-sky-500/15 p-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                Water
              </span>
              <span className="font-bold tabular-nums text-sky-700 dark:text-sky-300">
                {formatWater(waterMl, profile.unitSystem)} / {formatWater(targets.waterMl, profile.unitSystem)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-sky-200/70 dark:bg-white/10 overflow-hidden mb-2.5">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-500"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAddWater(-250)}
                aria-label="Remove 250ml water"
                className="w-8 h-8 rounded-lg bg-white/80 dark:bg-white/10 flex items-center justify-center text-sky-800 dark:text-sky-200 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onAddWater(250)}
                className="flex-1 h-8 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> 1 glass (250ml)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Today's Workout Preview Card */}
      {todayWorkoutPlan && (
        <button
          type="button"
          onClick={() => onNavigate('workouts')}
          className="w-full text-left card-surface rounded-3xl p-4 sm:p-5 flex items-center gap-3.5 hover:border-emerald-500/40 transition-all cursor-pointer"
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
              todayWorkoutLog?.isCompleted
                ? 'bg-emerald-500/15 text-emerald-600'
                : 'bg-stone-100 dark:bg-white/10'
            }`}
          >
            {todayWorkoutLog?.isCompleted ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              todayWorkoutPlan.emoji
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Dumbbell className="w-3.5 h-3.5" />
              {todayWorkoutPlan.dayLabel} Workout
              {todayWorkoutLog?.isCompleted && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px]">
                  DONE
                </span>
              )}
            </div>
            <div className="font-display text-base font-extrabold text-stone-900 dark:text-white truncate">
              {todayWorkoutPlan.title}
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
              ~{todayWorkoutPlan.durationMin} min · ~{todayWorkoutPlan.estimatedCaloriesBurned} kcal burn · Refuel {todayWorkoutPlan.postWorkoutProteinG}g P
              {todayWorkoutLog && !todayWorkoutLog.isCompleted
                ? ` · ${todayWorkoutLog.completedExerciseIds.length}/${todayWorkoutPlan.exercises.length} done`
                : ''}
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" />
        </button>
      )}

      {/* Next Protein Window Strip */}
      <section className="card-surface rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
              Protein Timing Windows
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('alerts')}
            className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5 cursor-pointer"
          >
            Alerts <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {targets.proteinWindows.map((win) => {
            const isActive = pacing?.activeWindow?.id === win.id;
            const mealLogged = todayLogs
              .filter((l) => l.meal === win.id)
              .reduce((s, l) => s + l.protein, 0);
            const hit = mealLogged >= win.targetProteinG * 0.85;
            return (
              <div
                key={win.id}
                className={`rounded-2xl p-3 border transition-all ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-500/12 dark:bg-emerald-500/15'
                    : hit
                    ? 'border-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-950/20'
                    : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-stone-900 dark:text-white truncate">
                    {win.label}
                  </span>
                  {isActive && (
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                      Now
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-medium text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                  {formatHour(win.startHour)}–{formatHour(win.endHour)}
                </div>
                <div className="mt-2 font-display text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {Math.round(mealLogged)} / {win.targetProteinG}g
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Safe Food Picks Right Now */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-500" />
            <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
              Best Picks for Right Now
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('foods')}
            className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5 cursor-pointer"
          >
            See all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {topPicks.map((food) => (
            <div
              key={food.id}
              className="card-surface rounded-2xl p-3.5 flex items-center gap-3"
            >
              <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-white/10 flex items-center justify-center text-2xl shrink-0">
                {food.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-stone-900 dark:text-white truncate">
                  {food.name}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                  {food.servingLabel} · {food.cuisine === 'indian' ? 'Indian' : 'Global'}
                </div>
                <div className="flex items-center gap-2 mt-1 text-[11px] font-bold tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">{food.protein}g protein</span>
                  <span className="text-stone-400">·</span>
                  <span className="text-orange-600 dark:text-orange-400">{food.calories} kcal</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onQuickLog(food, suggestedMeal)}
                aria-label={`Quick log ${food.name}`}
                className="w-11 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs cursor-pointer"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Personalized Dynamic Insights (separate cards for Age, Weight, Height, Goal) */}
      <DynamicInsightCard insights={targets.insights} />

      {/* Today's Food Log Preview */}
      <section className="card-surface rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
            Logged Today ({todayLogs.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Food
          </button>
        </div>

        {todayLogs.length === 0 ? (
          <div className="text-center py-6 px-4 rounded-2xl bg-stone-50 dark:bg-white/5 border border-dashed border-stone-300 dark:border-white/15">
            <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
              No meals logged yet today
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Tap “+ Add Food” or any quick pick above to start tracking your rings!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-200/70 dark:divide-white/10">
            {todayLogs.slice(0, 6).map((entry) => (
              <div key={entry.id} className="py-2.5 flex items-center gap-3">
                <span className="text-xl">{entry.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                    {entry.foodName}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 capitalize tabular-nums">
                    {entry.meal} · {entry.calories} kcal ·{' '}
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {entry.protein}g protein
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 bg-stone-100 dark:bg-white/10 rounded-lg p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateServings(entry.id, -0.5)}
                    aria-label={`Decrease servings of ${entry.foodName}`}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-7 text-center text-[11px] font-bold tabular-nums text-stone-900 dark:text-white">
                    {entry.servings}×
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateServings(entry.id, 0.5)}
                    aria-label={`Increase servings of ${entry.foodName}`}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveLog(entry.id)}
                  aria-label={`Remove ${entry.foodName}`}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-stone-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <DisclaimerBanner compact />
    </div>
  );
};
