import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Dumbbell, Flame, Plus, Scale, Sparkles } from 'lucide-react';
import { NutritionTargets, UserProfile, WeightEntry } from '../../types/nutrition';
import {
  formatReadableDate,
  formatShortDay,
  formatWeight,
  kgToLb,
  lbToKg,
} from '../../utils/units';

interface WeeklyPoint {
  date: string;
  calories: number;
  protein: number;
  waterMl: number;
  targetCalories: number;
  targetProtein: number;
  workoutDone: boolean;
  workoutTitle?: string;
  workoutBurnKcal: number;
  isToday: boolean;
}

interface HistoryViewProps {
  profile: UserProfile;
  targets: NutritionTargets;
  weeklySeries: WeeklyPoint[];
  weights: WeightEntry[];
  weeklyWorkoutsCompleted: number;
  currentStreak: number;
  onAddWeight: (weightKg: number) => void;
  onSeedDemo: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  profile,
  targets,
  weeklySeries,
  weights,
  weeklyWorkoutsCompleted,
  currentStreak,
  onAddWeight,
  onSeedDemo,
}) => {
  const [metric, setMetric] = useState<'protein' | 'calories'>('protein');
  const [weightInput, setWeightInput] = useState<string>(() =>
    profile.unitSystem === 'imperial'
      ? kgToLb(profile.weightKg).toFixed(1)
      : profile.weightKg.toFixed(1)
  );

  // Keep weight input synced whenever user switches metric/imperial or logs weight
  useEffect(() => {
    setWeightInput(
      profile.unitSystem === 'imperial'
        ? kgToLb(profile.weightKg).toFixed(1)
        : profile.weightKg.toFixed(1)
    );
  }, [profile.unitSystem, profile.weightKg]);

  const chartData = useMemo(
    () =>
      weeklySeries.map((d) => ({
        day: d.isToday ? 'Today' : formatShortDay(d.date),
        calories: d.calories,
        protein: d.protein,
        targetCalories: d.targetCalories,
        targetProtein: d.targetProtein,
      })),
    [weeklySeries]
  );

  const activeDays = weeklySeries.filter((d) => d.calories > 0);
  const avgCalories = activeDays.length
    ? Math.round(activeDays.reduce((s, d) => s + d.calories, 0) / activeDays.length)
    : 0;
  const avgProtein = activeDays.length
    ? Math.round(activeDays.reduce((s, d) => s + d.protein, 0) / activeDays.length)
    : 0;
  const proteinHitDays = weeklySeries.filter(
    (d) => d.protein >= targets.proteinG * 0.9
  ).length;

  const weightChartData = useMemo(
    () =>
      weights.slice(-14).map((w) => ({
        label: formatReadableDate(w.date),
        value:
          profile.unitSystem === 'imperial'
            ? Math.round(kgToLb(w.weightKg) * 10) / 10
            : Math.round(w.weightKg * 10) / 10,
      })),
    [weights, profile.unitSystem]
  );

  const latestWeight = weights[weights.length - 1]?.weightKg ?? profile.weightKg;
  const firstWeight = weights[0]?.weightKg ?? profile.weightKg;
  const weightChangeKg = latestWeight - firstWeight;

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (!Number.isFinite(num) || num <= 0) return;
    const kg = profile.unitSystem === 'imperial' ? lbToKg(num) : num;
    if (kg < 30 || kg > 250) return;
    onAddWeight(kg);
  };

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
              History &amp; Weight
            </h1>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Track weekly consistency and watch your targets auto-adjust with weight.
          </p>
        </div>

        {activeDays.length <= 1 && (
          <button
            type="button"
            onClick={onSeedDemo}
            className="min-h-[38px] px-3 rounded-xl bg-sky-500/12 border border-sky-500/30 text-sky-800 dark:text-sky-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Load Sample Week
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
        <div className="card-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            Avg Protein
          </div>
          <div className="font-display text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
            {avgProtein}g
          </div>
          <div className="text-[10px] text-stone-500 dark:text-stone-400">
            Goal {targets.proteinG}g
          </div>
        </div>
        <div className="card-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            Avg Calories
          </div>
          <div className="font-display text-xl font-extrabold text-orange-600 dark:text-orange-400 mt-0.5">
            {avgCalories}
          </div>
          <div className="text-[10px] text-stone-500 dark:text-stone-400">
            Goal {targets.calories}
          </div>
        </div>
        <div className="card-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 flex items-center justify-center gap-1">
            <Dumbbell className="w-3 h-3 text-violet-500" /> Workouts
          </div>
          <div className="font-display text-xl font-extrabold text-violet-700 dark:text-violet-400 mt-0.5">
            {weeklyWorkoutsCompleted}/6
          </div>
          <div className="text-[10px] text-stone-500 dark:text-stone-400">
            This week
          </div>
        </div>
        <div className="card-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 flex items-center justify-center gap-1">
            <Flame className="w-3 h-3 text-orange-500" /> Streak
          </div>
          <div className="font-display text-xl font-extrabold text-stone-900 dark:text-white mt-0.5">
            {currentStreak}d
          </div>
          <div className="text-[10px] text-stone-500 dark:text-stone-400">
            {proteinHitDays}/7 protein hits
          </div>
        </div>
      </div>

      {/* Weekly Chart */}
      <section className="card-surface rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
            7-Day Intake vs Target
          </h2>
          <div className="p-1 rounded-xl bg-stone-100 dark:bg-white/10 flex gap-1">
            <button
              type="button"
              onClick={() => setMetric('protein')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                metric === 'protein'
                  ? 'bg-emerald-600 text-white'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Protein
            </button>
            <button
              type="button"
              onClick={() => setMetric('calories')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                metric === 'calories'
                  ? 'bg-orange-500 text-white'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Calories
            </button>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#78716c' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#78716c' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(22,163,74,0.08)' }}
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid rgba(148,163,184,0.25)',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              />
              <ReferenceLine
                y={metric === 'protein' ? targets.proteinG : targets.calories}
                stroke={metric === 'protein' ? '#0f6346' : '#c86420'}
                strokeDasharray="4 4"
                strokeWidth={2}
              />
              <Bar
                dataKey={metric}
                fill={metric === 'protein' ? '#0f6346' : '#c86420'}
                radius={[8, 8, 4, 4]}
                maxBarSize={38}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Weight Tracker */}
      <section className="card-surface rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
              Weight Tracker
            </h2>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-sm font-extrabold text-stone-900 dark:text-white">
              {formatWeight(latestWeight, profile.unitSystem)}
            </div>
            {weights.length > 1 && (
              <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                {weightChangeKg > 0 ? '+' : ''}
                {profile.unitSystem === 'imperial'
                  ? `${kgToLb(weightChangeKg).toFixed(1)} lb`
                  : `${weightChangeKg.toFixed(1)} kg`}{' '}
                total
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleLogWeight} className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              aria-label={`Enter weight in ${profile.unitSystem === 'imperial' ? 'pounds' : 'kilograms'}`}
              className="w-full min-h-[48px] px-4 pr-12 rounded-2xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 font-bold tabular-nums text-stone-900 dark:text-white"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500">
              {profile.unitSystem === 'imperial' ? 'lb' : 'kg'}
            </span>
          </div>
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> Log Weight
          </button>
        </form>

        {weightChartData.length >= 2 ? (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightChartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(148,163,184,0.25)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#1b5e8a"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#1b5e8a' }}
                  activeDot={{ r: 6, fill: '#a97c2f' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-stone-500 dark:text-stone-400 text-center py-3 rounded-2xl bg-stone-50 dark:bg-white/5">
            Log at least 2 weigh-ins (or load the sample week) to see your trend line.
          </p>
        )}
      </section>
    </div>
  );
};
