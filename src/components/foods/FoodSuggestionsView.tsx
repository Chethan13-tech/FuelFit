import React, { useMemo, useState } from 'react';
import { Plus, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import {
  CuisineTag,
  DailyTotals,
  FoodItem,
  MealSlot,
  NutritionTargets,
  PacingSnapshot,
  UserProfile,
} from '../../types/nutrition';
import { ALLERGY_LABELS, DIET_LABELS } from '../../data/foods';
import { getProteinDensity, rankFoodsForGap } from '../../utils/foodEngine';

interface FoodSuggestionsViewProps {
  profile: UserProfile;
  targets: NutritionTargets;
  totals: DailyTotals;
  pacing: PacingSnapshot | null;
  foods: FoodItem[];
  onQuickLog: (food: FoodItem, meal: MealSlot) => void;
}

export const FoodSuggestionsView: React.FC<FoodSuggestionsViewProps> = ({
  profile,
  targets,
  totals,
  pacing,
  foods,
  onQuickLog,
}) => {
  const [mealFilter, setMealFilter] = useState<MealSlot | 'all'>('all');
  const [cuisine, setCuisine] = useState<CuisineTag | 'all'>('all');
  const [highProteinOnly, setHighProteinOnly] = useState(false);
  const [quickOnly, setQuickOnly] = useState(false);
  const [under250Cal, setUnder250Cal] = useState(false);

  const remainingProtein = Math.max(0, Math.round(targets.proteinG - totals.protein));
  const remainingCalories = Math.max(0, Math.round(targets.calories - totals.calories));
  const activeMeal = pacing?.activeWindow?.id ?? 'snack';

  const ranked = useMemo(
    () =>
      rankFoodsForGap(
        foods,
        profile,
        remainingProtein,
        remainingCalories,
        mealFilter === 'all' ? activeMeal : mealFilter,
        {
          meal: mealFilter,
          cuisine,
          highProteinOnly,
          quickOnly,
          under250Cal,
        }
      ),
    [
      foods,
      profile,
      remainingProtein,
      remainingCalories,
      mealFilter,
      activeMeal,
      cuisine,
      highProteinOnly,
      quickOnly,
      under250Cal,
    ]
  );

  return (
    <div className="space-y-4 animate-slide-up">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
            Smart Food Picks
          </h1>
        </div>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
          {remainingCalories > 0 ? (
            <>
              Ranked dynamically to close your remaining{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">{remainingProtein}g protein</strong> and{' '}
              <strong className="text-orange-600 dark:text-orange-400">{remainingCalories} kcal</strong>.
            </>
          ) : (
            <>
              Daily calorie target reached —{' '}
              {remainingProtein > 0 ? (
                <>pick ultra-lean high-protein options below to close your last <strong>{remainingProtein}g protein</strong>.</>
              ) : (
                <>both calorie and protein targets are covered today! 🎉</>
              )}
            </>
          )}
        </p>
      </div>

      {/* Diet & Allergy Safety Pill */}
      <div className="rounded-2xl px-4 py-3 bg-emerald-500/10 dark:bg-emerald-500/12 border border-emerald-500/25 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
        <div>
          <strong>Filtered for {DIET_LABELS[profile.dietType].label}</strong>
          {profile.allergies.length > 0 ? (
            <span>
              {' '}
              · Avoiding:{' '}
              {profile.allergies.map((a) => ALLERGY_LABELS[a].label).join(', ')}
            </span>
          ) : (
            <span> · No allergies excluded</span>
          )}
        </div>
      </div>

      {/* Filter chips */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['all', 'breakfast', 'lunch', 'snack', 'dinner'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMealFilter(m)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold capitalize whitespace-nowrap border cursor-pointer ${
                mealFilter === m
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-white/5 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-white/10'
              }`}
            >
              {m === 'all' ? 'All Meals' : m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['all', 'indian', 'international'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCuisine(c)}
              className={`min-h-[36px] px-3 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer ${
                cuisine === c
                  ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 border-transparent'
                  : 'bg-white dark:bg-white/5 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10'
              }`}
            >
              {c === 'all' ? 'Any Cuisine' : c === 'indian' ? '🇮🇳 Indian' : '🌍 Global'}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setHighProteinOnly((v) => !v)}
            className={`min-h-[36px] px-3 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer ${
              highProteinOnly
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-white/5 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10'
            }`}
          >
            15g+ Protein
          </button>

          <button
            type="button"
            onClick={() => setQuickOnly((v) => !v)}
            className={`min-h-[36px] px-3 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer ${
              quickOnly
                ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-white/5 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10'
            }`}
          >
            ⚡ Quick Prep
          </button>

          <button
            type="button"
            onClick={() => setUnder250Cal((v) => !v)}
            className={`min-h-[36px] px-3 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer ${
              under250Cal
                ? 'bg-orange-500/20 border-orange-500 text-orange-800 dark:text-orange-300'
                : 'bg-white dark:bg-white/5 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10'
            }`}
          >
            ≤250 kcal
          </button>
        </div>
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ranked.map((food, idx) => {
          const density = getProteinDensity(food);
          const pctGap = remainingProtein > 0 ? Math.min(100, Math.round((food.protein / remainingProtein) * 100)) : 100;
          const targetMeal: MealSlot =
            mealFilter !== 'all'
              ? mealFilter
              : food.idealMeals.includes(activeMeal)
              ? activeMeal
              : food.idealMeals[0];

          return (
            <div
              key={food.id}
              className="card-surface rounded-3xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-white/10 flex items-center justify-center text-2xl shrink-0">
                  {food.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {idx < 3 && (
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                        Top Pick #{idx + 1}
                      </span>
                    )}
                    {food.quickPrep && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300">
                        <Zap className="w-2.5 h-2.5" /> Quick
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-stone-900 dark:text-white mt-1 leading-snug">
                    {food.name}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {food.servingLabel} · {food.subtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center rounded-2xl bg-stone-100/90 dark:bg-white/5 p-2.5 tabular-nums">
                <div>
                  <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">Protein</div>
                  <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">{food.protein}g</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">Calories</div>
                  <div className="text-sm font-extrabold text-orange-600 dark:text-orange-400">{food.calories}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">Carbs</div>
                  <div className="text-sm font-bold text-stone-800 dark:text-stone-200">{food.carbs}g</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">Density</div>
                  <div className="text-xs font-extrabold text-violet-700 dark:text-violet-400 mt-0.5">{density}g/100</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  {remainingProtein > 0
                    ? `Covers ~${pctGap}% of protein left`
                    : 'Great maintenance pick'}
                </span>
                <button
                  type="button"
                  onClick={() => onQuickLog(food, targetMeal)}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer capitalize shrink-0"
                >
                  <Plus className="w-4 h-4" /> Log {targetMeal}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {ranked.length === 0 && (
        <div className="card-surface rounded-2xl p-8 text-center text-sm text-stone-600 dark:text-stone-400">
          No safe foods match all active filters. Try clearing one of the quick filters above.
        </div>
      )}
    </div>
  );
};
