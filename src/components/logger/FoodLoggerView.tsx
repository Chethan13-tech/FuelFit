import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import {
  CuisineTag,
  FoodItem,
  LogEntry,
  MealSlot,
  UserProfile,
} from '../../types/nutrition';
import { isFoodSafeForUser } from '../../utils/foodEngine';
import { Modal } from '../ui/Modal';

interface FoodLoggerViewProps {
  profile: UserProfile;
  foods: FoodItem[];
  todayLogs: LogEntry[];
  onAddLog: (food: FoodItem, meal: MealSlot, servings: number) => void;
  onUpdateServings: (id: string, delta: number) => void;
  onRemoveLog: (id: string) => void;
  onAddCustomFood: (food: Omit<FoodItem, 'id' | 'isCustom'>) => FoodItem;
}

const MEAL_TABS: { id: MealSlot; label: string; emoji: string }[] = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { id: 'lunch', label: 'Lunch', emoji: '☀️' },
  { id: 'snack', label: 'Snack', emoji: '⚡' },
  { id: 'dinner', label: 'Dinner', emoji: '🌙' },
];

export const FoodLoggerView: React.FC<FoodLoggerViewProps> = ({
  profile,
  foods,
  todayLogs,
  onAddLog,
  onUpdateServings,
  onRemoveLog,
  onAddCustomFood,
}) => {
  const [meal, setMeal] = useState<MealSlot>(() => {
    const h = new Date().getHours();
    if (h < 11) return 'breakfast';
    if (h < 15.5) return 'lunch';
    if (h < 18.5) return 'snack';
    return 'dinner';
  });
  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState<CuisineTag | 'all'>('all');
  const [safeOnly, setSafeOnly] = useState(true);
  const [servingsMap, setServingsMap] = useState<Record<string, number>>({});
  const [customOpen, setCustomOpen] = useState(false);

  // Custom food form state
  const [cName, setCName] = useState('');
  const [cServing, setCServing] = useState('1 bowl');
  const [cCal, setCCal] = useState(200);
  const [cProt, setCProt] = useState(12);
  const [cCarb, setCCarb] = useState(20);
  const [cFat, setCFat] = useState(7);

  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      if (safeOnly && !isFoodSafeForUser(f, profile.dietType, profile.allergies)) {
        return false;
      }
      if (cuisine !== 'all' && f.cuisine !== cuisine) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${f.name} ${f.subtitle} ${f.tags.join(' ')} ${f.cuisine}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [foods, safeOnly, profile.dietType, profile.allergies, cuisine, query]);

  const getServings = (id: string) => servingsMap[id] ?? 1;
  const adjustServings = (id: string, delta: number) => {
    setServingsMap((prev) => {
      const next = Math.max(0.5, Math.min(5, Math.round(((prev[id] ?? 1) + delta) * 2) / 2));
      return { ...prev, [id]: next };
    });
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    // Build accurate diet hierarchy so switching diets never hides safe custom foods
    const dietLevels: UserProfile['dietType'][] =
      profile.dietType === 'vegan'
        ? ['vegan', 'vegetarian', 'eggetarian', 'non_vegetarian']
        : profile.dietType === 'vegetarian'
        ? ['vegetarian', 'eggetarian', 'non_vegetarian']
        : profile.dietType === 'eggetarian'
        ? ['eggetarian', 'non_vegetarian']
        : ['non_vegetarian'];
    const created = onAddCustomFood({
      name: cName.trim(),
      subtitle: 'Custom saved food',
      cuisine: 'indian',
      dietLevels,
      allergens: [],
      servingLabel: cServing.trim() || '1 serving',
      servingGrams: 100,
      calories: Math.max(0, Number(cCal) || 0),
      protein: Math.max(0, Number(cProt) || 0),
      carbs: Math.max(0, Number(cCarb) || 0),
      fats: Math.max(0, Number(cFat) || 0),
      idealMeals: [meal],
      quickPrep: true,
      tags: ['Custom'],
      emoji: '🍽️',
    });
    onAddLog(created, meal, 1);
    setCName('');
    setCustomOpen(false);
  };

  const mealLogs = todayLogs.filter((l) => l.meal === meal);
  const mealProt = Math.round(mealLogs.reduce((s, l) => s + l.protein, 0));
  const mealCals = Math.round(mealLogs.reduce((s, l) => s + l.calories, 0));

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
            Food Logger
          </h1>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Search Indian &amp; international foods and log in one tap.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className="min-h-[42px] px-3.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Custom
        </button>
      </div>

      {/* Meal Slot Selector */}
      <div className="grid grid-cols-4 gap-1.5 card-surface rounded-2xl p-1.5">
        {MEAL_TABS.map((tab) => {
          const active = meal === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMeal(tab.id)}
              className={`min-h-[48px] rounded-xl text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/5'
              }`}
            >
              <span className="text-sm leading-none mb-0.5">{tab.emoji}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Meal Logged Summary */}
      {mealLogs.length > 0 && (
        <section className="card-surface rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Logged for {meal}
            </span>
            <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
              {mealProt}g protein · {mealCals} kcal
            </span>
          </div>
          <div className="divide-y divide-stone-200/70 dark:divide-white/10">
            {mealLogs.map((entry) => (
              <div key={entry.id} className="py-2 flex items-center gap-2.5">
                <span className="text-lg">{entry.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-stone-900 dark:text-white truncate">
                    {entry.foodName}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                    {entry.calories} kcal · {entry.protein}g P · {entry.carbs}g C · {entry.fats}g F
                  </div>
                </div>
                <div className="flex items-center gap-0.5 bg-stone-100 dark:bg-white/10 rounded-lg p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateServings(entry.id, -0.5)}
                    aria-label={`Decrease servings of ${entry.foodName}`}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer"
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
                    className="w-7 h-7 rounded-md flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveLog(entry.id)}
                  aria-label={`Delete ${entry.foodName}`}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-stone-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search Bar & Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search paneer, dal, eggs, oats, chicken, tofu..."
            className="w-full min-h-[50px] pl-10 pr-4 rounded-2xl bg-white dark:bg-[#141d19] border border-stone-200 dark:border-white/10 text-sm font-medium text-stone-900 dark:text-white placeholder:text-stone-400"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(['all', 'indian', 'international'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCuisine(c)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer transition-all ${
                cuisine === c
                  ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 border-transparent'
                  : 'bg-white dark:bg-white/5 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-white/10'
              }`}
            >
              {c === 'all' ? 'All Cuisines' : c === 'indian' ? '🇮🇳 Indian' : '🌍 International'}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSafeOnly((s) => !s)}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer transition-all ${
              safeOnly
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-white/5 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-white/10'
            }`}
          >
            {safeOnly ? '✓ Safe for my diet' : 'Show all foods'}
          </button>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-2.5">
        {filteredFoods.length === 0 ? (
          <div className="card-surface rounded-2xl p-8 text-center">
            <UtensilsCrossed className="w-8 h-8 text-stone-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-stone-800 dark:text-stone-200">
              No matching foods found
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Try a different keyword or tap “+ Custom” to add your own food.
            </p>
          </div>
        ) : (
          filteredFoods.map((food) => {
            const servings = getServings(food.id);
            const scaledProt = Math.round(food.protein * servings * 10) / 10;
            const scaledCal = Math.round(food.calories * servings);
            return (
              <div
                key={food.id}
                className="card-surface rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-stone-100 dark:bg-white/10 flex items-center justify-center text-2xl shrink-0">
                    {food.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-sm text-stone-900 dark:text-white">
                        {food.name}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-200/70 dark:bg-white/10 text-stone-600 dark:text-stone-300">
                        {food.cuisine === 'indian' ? 'Indian' : 'Global'}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                      {food.servingLabel} · {food.subtitle}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-xs font-bold tabular-nums">
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {scaledProt}g P
                      </span>
                      <span className="text-orange-600 dark:text-orange-400">
                        {scaledCal} kcal
                      </span>
                      <span className="text-stone-500 dark:text-stone-400 font-medium">
                        {Math.round(food.carbs * servings)}g C · {Math.round(food.fats * servings)}g F
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-200/60 dark:border-white/10">
                  <div className="flex items-center gap-1 bg-stone-100 dark:bg-white/10 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => adjustServings(food.id, -0.5)}
                      aria-label="Decrease servings"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-xs font-extrabold tabular-nums text-stone-900 dark:text-white">
                      {servings}×
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustServings(food.id, 0.5)}
                      aria-label="Increase servings"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddLog(food, meal, servings)}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Log
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Custom Food Modal */}
      <Modal open={customOpen} title="Add Custom Food" onClose={() => setCustomOpen(false)}>
        <form onSubmit={handleSaveCustom} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
              Food name
            </label>
            <input
              required
              type="text"
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="e.g., Homemade Dal Khichdi"
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
              Serving description
            </label>
            <input
              type="text"
              value={cServing}
              onChange={(e) => setCServing(e.target.value)}
              placeholder="e.g., 1 medium bowl"
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-orange-600 dark:text-orange-400 mb-1">
                Calories (kcal)
              </label>
              <input
                type="number"
                min={0}
                value={cCal}
                onChange={(e) => setCCal(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 font-bold tabular-nums text-stone-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                Protein (g)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={cProt}
                onChange={(e) => setCProt(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 font-bold tabular-nums text-stone-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-violet-600 dark:text-violet-400 mb-1">
                Carbs (g)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={cCarb}
                onChange={(e) => setCCarb(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 font-bold tabular-nums text-stone-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">
                Fats (g)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={cFat}
                onChange={(e) => setCFat(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 font-bold tabular-nums text-stone-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
          >
            Save &amp; Log to {meal}
          </button>
        </form>
      </Modal>
    </div>
  );
};
