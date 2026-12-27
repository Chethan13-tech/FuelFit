import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Home,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  DayOfWeek,
  FoodItem,
  MealSlot,
  UserProfile,
  WorkoutDayPlan,
  WorkoutEquipment,
  WorkoutLog,
  WorkoutSplit,
} from '../../types/nutrition';
import { getModeMeta } from '../../utils/workoutEngine';
import { rankFoodsForGap } from '../../utils/foodEngine';
import { formatWeight } from '../../utils/units';

interface WorkoutsViewProps {
  profile: UserProfile;
  weeklyPlan: WorkoutDayPlan[];
  todayDay: DayOfWeek;
  todayLog: WorkoutLog | null;
  foods: FoodItem[];
  onToggleExercise: (plan: WorkoutDayPlan, exerciseId: string) => void;
  onMarkComplete: (plan: WorkoutDayPlan) => void;
  onChangeSplit: (split: WorkoutSplit) => void;
  onChangeEquipment: (equipment: WorkoutEquipment) => void;
  onQuickLogFood: (food: FoodItem, meal: MealSlot) => void;
}

const ACCENT_STYLES: Record<
  WorkoutDayPlan['accent'],
  { pill: string; bar: string; ring: string }
> = {
  green: {
    pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-600',
    ring: 'from-emerald-600 to-green-800',
  },
  orange: {
    pill: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    bar: 'bg-orange-500',
    ring: 'from-orange-500 to-red-600',
  },
  blue: {
    pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    bar: 'bg-sky-600',
    ring: 'from-sky-600 to-blue-800',
  },
  violet: {
    pill: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    bar: 'bg-violet-600',
    ring: 'from-violet-600 to-purple-800',
  },
  amber: {
    pill: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
    bar: 'bg-amber-500',
    ring: 'from-amber-500 to-orange-600',
  },
  rose: {
    pill: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-500',
    ring: 'from-rose-500 to-pink-700',
  },
};

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  profile,
  weeklyPlan,
  todayDay,
  todayLog,
  foods,
  onToggleExercise,
  onMarkComplete,
  onChangeSplit,
  onChangeEquipment,
  onQuickLogFood,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(todayDay);
  const [expandedExId, setExpandedExId] = useState<string | null>(null);

  // Built-in Rest Timer state
  const [timerSec, setTimerSec] = useState<number>(60);
  const [timerTotal, setTimerTotal] = useState<number>(60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSec <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSec]);

  const startRestTimer = (seconds: number) => {
    const clean = Math.max(15, seconds);
    setTimerTotal(clean);
    setTimerSec(clean);
    setTimerRunning(true);
  };

  const activePlan = useMemo(
    () => weeklyPlan.find((p) => p.day === selectedDay) ?? weeklyPlan[0],
    [weeklyPlan, selectedDay]
  );

  const isSelectedToday = selectedDay === todayDay;
  const completedIds =
    isSelectedToday && todayLog?.day === activePlan.day
      ? todayLog.completedExerciseIds
      : [];
  const isCompleted = isSelectedToday && Boolean(todayLog?.isCompleted && todayLog.day === activePlan.day);
  const completionPct =
    activePlan.exercises.length > 0
      ? Math.round((completedIds.length / activePlan.exercises.length) * 100)
      : 0;

  const modeMeta = getModeMeta(activePlan.trainingMode);
  const accentStyle = ACCENT_STYLES[activePlan.accent];

  const postWorkoutPicks = useMemo(
    () => rankFoodsForGap(foods, profile, activePlan.postWorkoutProteinG, 360, 'snack').slice(0, 2),
    [foods, profile, activePlan.postWorkoutProteinG]
  );

  const formattedTimer = `${Math.floor(timerSec / 60)}:${String(timerSec % 60).padStart(2, '0')}`;
  const timerPct = timerTotal > 0 ? Math.round(((timerTotal - timerSec) / timerTotal) * 100) : 0;

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
              Mon–Sat Workout Plan
            </h1>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Tailored for {formatWeight(profile.weightKg, profile.unitSystem)} · Age {profile.age} ·{' '}
            {modeMeta.label}
          </p>
        </div>

        <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${modeMeta.badgeClass}`}>
          {activePlan.trainingMode === 'lean'
            ? 'Lean Cut Split'
            : activePlan.trainingMode === 'gain'
            ? 'Muscle Gain Split'
            : 'Balanced Split'}
        </span>
      </div>

      {/* Split & Equipment Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="card-surface rounded-2xl p-1 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onChangeSplit('muscle_focus')}
            className={`min-h-[40px] rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              profile.workoutSplit === 'muscle_focus'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            Separate Muscles
          </button>
          <button
            type="button"
            onClick={() => onChangeSplit('ppl')}
            className={`min-h-[40px] rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              profile.workoutSplit === 'ppl'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            Push / Pull / Legs
          </button>
        </div>

        <div className="card-surface rounded-2xl p-1 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onChangeEquipment('gym')}
            className={`min-h-[40px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              profile.workoutEquipment === 'gym'
                ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" /> Gym
          </button>
          <button
            type="button"
            onClick={() => onChangeEquipment('home')}
            className={`min-h-[40px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              profile.workoutEquipment === 'home'
                ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <Home className="w-3.5 h-3.5" /> Home
          </button>
        </div>
      </div>

      {/* Mon–Sun Day Selector Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {weeklyPlan.map((dayPlan) => {
          const active = dayPlan.day === selectedDay;
          const isTodayChip = dayPlan.day === todayDay;
          const doneToday =
            isTodayChip && Boolean(todayLog?.isCompleted && todayLog.day === dayPlan.day);
          return (
            <button
              key={dayPlan.day}
              type="button"
              onClick={() => setSelectedDay(dayPlan.day)}
              className={`min-w-[66px] flex-1 min-h-[64px] px-2 py-2 rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer shrink-0 ${
                active
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : doneToday
                  ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                  : 'card-surface text-stone-700 dark:text-stone-200'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                {dayPlan.shortDay}
              </span>
              <span className="text-base leading-none">{doneToday ? '✅' : dayPlan.emoji}</span>
              <span className="text-[9px] font-bold opacity-80">
                {isTodayChip ? 'TODAY' : dayPlan.isRestDay ? 'REST' : dayPlan.muscleBadges[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Hero Card */}
      <section
        className={`rounded-3xl p-5 text-white bg-gradient-to-br ${accentStyle.ring} shadow-lg space-y-4`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white/80">
              {activePlan.dayLabel} {isSelectedToday ? '· Today' : ''}
            </div>
            <h2 className="font-display text-2xl font-extrabold mt-0.5 leading-tight">
              {activePlan.title}
            </h2>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {activePlan.muscleBadges.map((b) => (
                <span
                  key={b}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white"
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
          <div className="text-3xl shrink-0">{activePlan.emoji}</div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
          <div className="rounded-2xl bg-white/15 p-2.5">
            <div className="text-[10px] text-white/80 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" /> Duration
            </div>
            <div className="font-display text-sm font-extrabold mt-0.5">
              ~{activePlan.durationMin} min
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 p-2.5">
            <div className="text-[10px] text-white/80 flex items-center justify-center gap-1">
              <Flame className="w-3 h-3" /> Est. Burn
            </div>
            <div className="font-display text-sm font-extrabold mt-0.5">
              ~{activePlan.estimatedCaloriesBurned} kcal
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 p-2.5">
            <div className="text-[10px] text-white/80 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" /> Refuel
            </div>
            <div className="font-display text-sm font-extrabold mt-0.5">
              {activePlan.postWorkoutProteinG}g P
            </div>
          </div>
        </div>

        {isSelectedToday && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-white/90 tabular-nums">
              <span>Today’s Progress</span>
              <span>
                {completedIds.length} / {activePlan.exercises.length} exercises ({completionPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Mode Explanation + Coach Tip */}
      <div className="card-surface rounded-2xl p-4 space-y-1.5">
        <div className="text-xs font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          {modeMeta.tagline}
        </div>
        <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
          {activePlan.coachTip}
        </p>
        {profile.age >= 50 && (
          <div className="pt-1 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            Age 50+ safety active: joint-friendly swaps &amp; extra recovery rest applied.
          </div>
        )}
      </div>

      {/* Rest Timer Pill */}
      {!activePlan.isRestDay && (
        <section className="card-surface rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-orange-500" />
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                Rest Timer
              </span>
              <span className="font-display text-lg font-extrabold tabular-nums text-stone-900 dark:text-white ml-1">
                {formattedTimer}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (timerSec === 0) setTimerSec(timerTotal);
                  setTimerRunning((r) => !r);
                }}
                className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(timerTotal);
                }}
                aria-label="Reset timer"
                className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-stone-200 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-orange-500 rounded-full transition-all duration-300"
              style={{ width: `${timerPct}%` }}
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[45, 60, 75, 90, 120].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startRestTimer(sec)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  timerTotal === sec
                    ? 'bg-orange-500 text-white'
                    : 'bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-stone-300'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Warm-up */}
      <div className="rounded-2xl px-4 py-3 bg-amber-500/10 border border-amber-500/25 text-xs text-amber-900 dark:text-amber-200">
        <strong>Warm-up:</strong> {activePlan.warmup}
      </div>

      {/* Exercise List */}
      <section className="space-y-2.5">
        {activePlan.exercises.map((ex, idx) => {
          const checked = completedIds.includes(ex.id);
          const expanded = expandedExId === ex.id;
          return (
            <div
              key={ex.id}
              className={`card-surface rounded-2xl p-3.5 transition-all ${
                checked ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  disabled={!isSelectedToday}
                  onClick={() => onToggleExercise(activePlan, ex.id)}
                  aria-label={checked ? `Uncheck ${ex.name}` : `Complete ${ex.name}`}
                  className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all ${
                    !isSelectedToday
                      ? 'border-stone-200 dark:border-white/10 text-stone-400 cursor-default'
                      : checked
                      ? 'bg-emerald-600 border-emerald-600 text-white cursor-pointer'
                      : 'border-stone-300 dark:border-white/25 hover:border-emerald-500 cursor-pointer'
                  }`}
                >
                  {checked ? (
                    <Check className="w-4 h-4" strokeWidth={3} />
                  ) : (
                    <span className="text-xs font-bold tabular-nums">{idx + 1}</span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`font-display text-sm font-bold ${
                        checked
                          ? 'line-through text-stone-500 dark:text-stone-400'
                          : 'text-stone-900 dark:text-white'
                      }`}
                    >
                      {ex.name}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${accentStyle.pill}`}>
                      {ex.muscleGroup}
                    </span>
                    {ex.jointAdjusted && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        Joint-Safe
                      </span>
                    )}
                  </div>

                  <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-1 text-xs font-bold tabular-nums text-stone-700 dark:text-stone-300">
                    <span>{ex.sets} sets × {ex.reps}</span>
                    {ex.restSec > 0 && (
                      <button
                        type="button"
                        onClick={() => startRestTimer(ex.restSec)}
                        className="text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Timer className="w-3 h-3" /> {ex.restSec}s rest
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedExId(expanded ? null : ex.id)}
                  aria-label="Toggle form cue"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-400 hover:bg-stone-100 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                >
                  {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {expanded && (
                <div className="mt-2.5 ml-11 rounded-xl bg-stone-100/90 dark:bg-white/5 px-3 py-2 text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  <strong>Form Cue:</strong> {ex.cue}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Finisher */}
      <div className="card-surface rounded-2xl p-4 text-xs text-stone-700 dark:text-stone-300">
        <strong className="text-stone-900 dark:text-white">
          {activePlan.trainingMode === 'lean' ? '🔥 Fat-Burn Finisher:' : '✨ Session Finisher:'}
        </strong>{' '}
        {activePlan.finisher}
      </div>

      {/* Complete Today's Workout CTA */}
      {isSelectedToday ? (
        <button
          type="button"
          onClick={() => onMarkComplete(activePlan)}
          className={`w-full min-h-[54px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md ${
            isCompleted
              ? 'bg-emerald-500/15 border-2 border-emerald-500 text-emerald-800 dark:text-emerald-300'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25'
          }`}
        >
          <CheckCircle2 className="w-5 h-5" />
          {isCompleted
            ? 'Today’s Workout Completed! (Tap to undo)'
            : `Complete ${activePlan.title} (+~${activePlan.estimatedCaloriesBurned} kcal burn)`}
        </button>
      ) : (
        <div className="rounded-2xl p-3 text-center text-xs font-semibold text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-white/5">
          Previewing {activePlan.dayLabel}’s session — switch back to today ({weeklyPlan.find((d) => d.day === todayDay)?.dayLabel}) to log sets.
        </div>
      )}

      {/* Post-Workout Protein Refuel Card */}
      <section className="card-surface rounded-3xl p-4 space-y-3">
        <div>
          <h3 className="font-display text-sm font-extrabold text-stone-900 dark:text-white">
            Post-Workout Protein Refuel (~{activePlan.postWorkoutProteinG}g target)
          </h3>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Filtered for your {profile.dietType} diet &amp; allergy profile — tap to log after training.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {postWorkoutPicks.map((food) => (
            <div
              key={food.id}
              className="rounded-2xl bg-stone-100/80 dark:bg-white/5 p-3 flex items-center gap-2.5"
            >
              <span className="text-2xl">{food.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-stone-900 dark:text-white truncate">
                  {food.name}
                </div>
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {food.protein}g P · {food.calories} kcal
                </div>
              </div>
              <button
                type="button"
                onClick={() => onQuickLogFood(food, 'snack')}
                aria-label={`Log ${food.name}`}
                className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
