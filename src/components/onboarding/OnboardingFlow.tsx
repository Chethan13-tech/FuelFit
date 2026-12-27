import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  HeartPulse,
  Moon,
  ShieldCheck,
  Sun,
  AlertTriangle,
} from 'lucide-react';
import {
  ActivityLevel,
  Allergy,
  DietType,
  Goal,
  MedicalCondition,
  Sex,
  UnitSystem,
  UserProfile,
} from '../../types/nutrition';
import { ALLERGY_LABELS, DIET_LABELS } from '../../data/foods';
import {
  ACTIVITY_FACTORS,
  ACTIVITY_META,
  GOAL_META,
  MEDICAL_CONDITION_LABELS,
  calculateNutritionTargets,
  evaluateSafety,
} from '../../utils/calculations';
import { cmToFtIn, ftInToCm, kgToLb, lbToKg, formatWater } from '../../utils/units';
import { DisclaimerBanner } from '../ui/DisclaimerBanner';
import { ThemeMode } from '../../hooks/useTheme';

interface OnboardingFlowProps {
  initialProfile?: UserProfile | null;
  onComplete: (profile: UserProfile) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onCancel?: () => void;
}

const TOTAL_STEPS = 4;

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  onComplete,
  theme,
  onToggleTheme,
  onCancel,
}) => {
  const [step, setStep] = useState(1);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(
    initialProfile?.unitSystem ?? 'metric'
  );
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [age, setAge] = useState<number>(initialProfile?.age ?? 26);
  const [sex, setSex] = useState<Sex>(initialProfile?.sex ?? 'male');
  const [heightCm, setHeightCm] = useState<number>(initialProfile?.heightCm ?? 172);
  const [weightKg, setWeightKg] = useState<number>(initialProfile?.weightKg ?? 70);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initialProfile?.activityLevel ?? 'moderate'
  );
  const [dietType, setDietType] = useState<DietType>(
    initialProfile?.dietType ?? 'vegetarian'
  );
  const [allergies, setAllergies] = useState<Allergy[]>(initialProfile?.allergies ?? []);
  const [goal, setGoal] = useState<Goal>(initialProfile?.goal ?? 'muscle_gain');
  const [calorieOverride, setCalorieOverride] = useState<number | undefined>(
    initialProfile?.calorieAdjustmentOverride
  );
  const [proteinPerKgOverride, setProteinPerKgOverride] = useState<number | undefined>(
    initialProfile?.proteinPerKgOverride
  );
  const [medicalConditions, setMedicalConditions] = useState<MedicalCondition[]>(
    initialProfile?.medicalConditions ?? []
  );
  const [reminderStartHour, setReminderStartHour] = useState(
    initialProfile?.reminderStartHour ?? 7
  );
  const [reminderEndHour, setReminderEndHour] = useState(
    initialProfile?.reminderEndHour ?? 21
  );

  // Derived imperial values for inputs
  const ftIn = useMemo(() => cmToFtIn(heightCm), [heightCm]);
  const weightLb = useMemo(() => Math.round(kgToLb(weightKg) * 10) / 10, [weightKg]);

  const draftProfile: UserProfile = useMemo(
    () => ({
      name: name.trim() || 'Friend',
      age,
      sex,
      heightCm,
      weightKg,
      activityLevel,
      dietType,
      allergies,
      goal,
      calorieAdjustmentOverride: calorieOverride,
      proteinPerKgOverride,
      unitSystem,
      medicalConditions,
      reminderStartHour,
      reminderEndHour,
      browserNotificationsEnabled: initialProfile?.browserNotificationsEnabled ?? false,
      workoutSplit: initialProfile?.workoutSplit ?? 'muscle_focus',
      workoutEquipment: initialProfile?.workoutEquipment ?? 'gym',
      createdAt: initialProfile?.createdAt ?? new Date().toISOString(),
    }),
    [
      name,
      age,
      sex,
      heightCm,
      weightKg,
      activityLevel,
      dietType,
      allergies,
      goal,
      calorieOverride,
      proteinPerKgOverride,
      unitSystem,
      medicalConditions,
      reminderStartHour,
      reminderEndHour,
      initialProfile,
    ]
  );

  const safety = useMemo(
    () => evaluateSafety(age, medicalConditions),
    [age, medicalConditions]
  );

  const previewTargets = useMemo(
    () => calculateNutritionTargets(draftProfile),
    [draftProfile]
  );

  const toggleAllergy = (a: Allergy) => {
    setAllergies((prev) =>
      prev.includes(a) ? prev.filter((item) => item !== a) : [...prev, a]
    );
  };

  const toggleCondition = (c: MedicalCondition) => {
    setMedicalConditions((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const goalMeta = GOAL_META[goal];
  const hasAdjustablePace = goalMeta.minCalorieDelta !== 0 || goalMeta.maxCalorieDelta !== 0;

  return (
    <div className="min-h-dvh bg-[#f6f4ef] dark:bg-[#0b110f] flex flex-col">
      {/* Top minimal bar */}
      <header className="px-4 py-4 max-w-xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center text-white shadow-sm">
            <Flame className="w-5 h-5" strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-extrabold text-stone-900 dark:text-white">
            Fuel<span className="text-emerald-600 dark:text-emerald-400">Fit</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-2 text-xs font-semibold rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-white/10 cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark mode"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-white/10 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 pb-10 max-w-xl w-full mx-auto flex flex-col">
        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400 mb-2">
            <span>Step {step} of {TOTAL_STEPS}</span>
            <span>
              {step === 1 && 'Body & Units'}
              {step === 2 && 'Activity & Goal'}
              {step === 3 && 'Diet & Allergies'}
              {step === 4 && 'Safety & Blueprint'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-green-600 rounded-full transition-all duration-300"
              style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        {/* STEP 1: Basics & Units */}
        {step === 1 && (
          <div className="space-y-5 animate-slide-up">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">
                Build your personal protein &amp; calorie plan
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1.5">
                Every number adapts dynamically to your age, height, weight, and schedule.
              </p>
            </div>

            {/* Unit System Toggle */}
            <div className="card-surface rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
              {(['metric', 'imperial'] as UnitSystem[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnitSystem(u)}
                  className={`min-h-[46px] rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    unitSystem === u
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/5'
                  }`}
                >
                  {u === 'metric' ? 'Metric (cm / kg)' : 'Imperial (ft / lb)'}
                </button>
              ))}
            </div>

            <div className="card-surface rounded-3xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                  First name (optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Arjun or Maya"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Age (18+)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={age || ''}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (e.target.value === '') setAge(0);
                      else if (Number.isFinite(v)) setAge(Math.min(100, v));
                    }}
                    onBlur={() => setAge((a) => Math.max(10, Math.min(100, a || 25)))}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Sex (for BMR)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['male', 'female'] as Sex[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSex(s)}
                        className={`min-h-[48px] rounded-xl text-sm font-bold capitalize transition-all cursor-pointer border ${
                          sex === s
                            ? 'border-emerald-500 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                            : 'border-stone-200 dark:border-white/10 bg-stone-100 dark:bg-white/5 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Height & Weight */}
              {unitSystem === 'metric' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      min={120}
                      max={230}
                      value={Math.round(heightCm)}
                      onChange={(e) => setHeightCm(Math.max(120, Math.min(230, Number(e.target.value) || 170)))}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={30}
                      max={250}
                      value={Math.round(weightKg * 10) / 10}
                      onChange={(e) => setWeightKg(Math.max(30, Math.min(250, Number(e.target.value) || 70)))}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-bold tabular-nums"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                      Feet
                    </label>
                    <input
                      type="number"
                      min={4}
                      max={7}
                      value={ftIn.feet}
                      onChange={(e) =>
                        setHeightCm(ftInToCm(Math.max(4, Math.min(7, Number(e.target.value) || 5)), ftIn.inches))
                      }
                      className="w-full min-h-[48px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                      Inches
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={11}
                      value={ftIn.inches}
                      onChange={(e) =>
                        setHeightCm(ftInToCm(ftIn.feet, Math.max(0, Math.min(11, Number(e.target.value) || 0))))
                      }
                      className="w-full min-h-[48px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                      Weight (lb)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={66}
                      max={550}
                      value={weightLb}
                      onChange={(e) =>
                        setWeightKg(lbToKg(Math.max(66, Math.min(550, Number(e.target.value) || 154))))
                      }
                      className="w-full min-h-[48px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-bold tabular-nums"
                    />
                  </div>
                </div>
              )}

              {age < 18 && (
                <div className="rounded-2xl p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    FuelFit is strictly for adults 18+. On the final step we’ll show safe, non-restricted guidance instead of generating calorie targets.
                  </span>
                </div>
              )}

              {/* Explicit Individual Protein Multiplier Control */}
              <div className="card-surface rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold gap-2">
                  <span className="text-stone-700 dark:text-stone-200">
                    Protein multiplier (body weight × g/kg)
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {(proteinPerKgOverride ?? goalMeta.defaultProteinPerKg).toFixed(1)} g/kg ={' '}
                    {Math.round(weightKg * (proteinPerKgOverride ?? goalMeta.defaultProteinPerKg))}g
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={2.2}
                  step={0.1}
                  value={proteinPerKgOverride ?? goalMeta.defaultProteinPerKg}
                  onChange={(e) => setProteinPerKgOverride(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                  <span>0.8 g/kg (min)</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Goal rec: {goalMeta.proteinRangeLabel}
                  </span>
                  <span>2.2 g/kg</span>
                </div>
              </div>
            </div>

            <DisclaimerBanner compact />
          </div>
        )}

        {/* STEP 2: Activity & Goal */}
        {step === 2 && (
          <div className="space-y-5 animate-slide-up">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
                How active are you &amp; what’s your goal?
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                We multiply your BMR by your exact activity factor to find TDEE.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Daily Activity Level
              </div>
              {(Object.keys(ACTIVITY_META) as ActivityLevel[]).map((level) => {
                const meta = ACTIVITY_META[level];
                const active = activityLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setActivityLevel(level)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15 shadow-xs'
                        : 'card-surface hover:border-stone-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-stone-900 dark:text-white flex items-center gap-2">
                        {meta.label}
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-white/10 text-stone-700 dark:text-stone-300 tabular-nums">
                          ×{ACTIVITY_FACTORS[level]}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                        {meta.description}
                      </p>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'border-2 border-stone-300 dark:border-white/20'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Primary Goal
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(GOAL_META) as Goal[]).map((g) => {
                  const meta = GOAL_META[g];
                  const active = goal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGoal(g);
                        setCalorieOverride(undefined);
                        setProteinPerKgOverride(undefined);
                      }}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        active
                          ? 'border-orange-500 bg-orange-500/10 dark:bg-orange-500/15'
                          : 'card-surface hover:border-stone-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-stone-900 dark:text-white">
                          {meta.label}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {meta.proteinRangeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {hasAdjustablePace && (
                <div className="card-surface rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="text-stone-700 dark:text-stone-200">
                      Daily calorie pace
                    </span>
                    <span className="text-orange-600 dark:text-orange-400 tabular-nums">
                      {(calorieOverride ?? goalMeta.defaultCalorieDelta) > 0 ? '+' : ''}
                      {calorieOverride ?? goalMeta.defaultCalorieDelta} kcal/day
                    </span>
                  </div>
                  <input
                    type="range"
                    min={goalMeta.minCalorieDelta}
                    max={goalMeta.maxCalorieDelta}
                    step={25}
                    value={calorieOverride ?? goalMeta.defaultCalorieDelta}
                    onChange={(e) => setCalorieOverride(Number(e.target.value))}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-1">
                    <span>
                      {goalMeta.minCalorieDelta > 0 ? '+' : ''}
                      {goalMeta.minCalorieDelta} kcal
                    </span>
                    <span>
                      {goalMeta.maxCalorieDelta > 0 ? '+' : ''}
                      {goalMeta.maxCalorieDelta} kcal
                    </span>
                  </div>
                </div>
              )}

              {/* Explicit Individual Protein Multiplier Control */}
              <div className="card-surface rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold gap-2">
                  <span className="text-stone-700 dark:text-stone-200">
                    Protein multiplier (body weight × g/kg)
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {(proteinPerKgOverride ?? goalMeta.defaultProteinPerKg).toFixed(1)} g/kg ={' '}
                    {Math.round(weightKg * (proteinPerKgOverride ?? goalMeta.defaultProteinPerKg))}g
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={2.2}
                  step={0.1}
                  value={proteinPerKgOverride ?? goalMeta.defaultProteinPerKg}
                  onChange={(e) => setProteinPerKgOverride(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                  <span>0.8 g/kg (min)</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Goal rec: {goalMeta.proteinRangeLabel}
                  </span>
                  <span>2.2 g/kg</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Diet, Allergies & Alert Hours */}
        {step === 3 && (
          <div className="space-y-5 animate-slide-up">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
                Diet preference &amp; allergies
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                Every food pick and protein alert will strictly respect these filters.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(DIET_LABELS) as DietType[]).map((d) => {
                const info = DIET_LABELS[d];
                const active = dietType === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietType(d)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/12 dark:bg-emerald-500/15'
                        : 'card-surface hover:border-stone-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="text-2xl mb-1">{info.emoji}</div>
                    <div className="font-bold text-sm text-stone-900 dark:text-white">
                      {info.label}
                    </div>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5 leading-snug">
                      {info.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="card-surface rounded-3xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Allergies / foods to avoid (optional)
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(ALLERGY_LABELS) as Allergy[]).map((a) => {
                  const selected = allergies.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAllergy(a)}
                      className={`min-h-[42px] px-3.5 rounded-full text-sm font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                        selected
                          ? 'bg-red-500/15 border-red-500 text-red-700 dark:text-red-300'
                          : 'bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <span>{ALLERGY_LABELS[a].emoji}</span>
                      <span>{ALLERGY_LABELS[a].label}</span>
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card-surface rounded-3xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Daily protein reminder hours
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                    First meal around
                  </label>
                  <select
                    value={reminderStartHour}
                    onChange={(e) => setReminderStartHour(Number(e.target.value))}
                    className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-semibold"
                  >
                    {[6, 7, 8, 9, 10].map((h) => (
                      <option key={h} value={h} className="bg-white dark:bg-stone-900">
                        {h}:00 AM
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                    Last meal by
                  </label>
                  <select
                    value={reminderEndHour}
                    onChange={(e) => setReminderEndHour(Number(e.target.value))}
                    className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-stone-900 dark:text-white font-semibold"
                  >
                    {[19, 20, 21, 22, 23].map((h) => (
                      <option key={h} value={h} className="bg-white dark:bg-stone-900">
                        {h - 12}:00 PM
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Safety Check & Personalized Preview */}
        {step === 4 && (
          <div className="space-y-5 animate-slide-up">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
                Quick safety check &amp; preview
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                Do any of the following currently apply to you?
              </p>
            </div>

            <div className="card-surface rounded-3xl p-4 space-y-2.5">
              {(Object.keys(MEDICAL_CONDITION_LABELS) as MedicalCondition[]).map((c) => {
                const selected = medicalConditions.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCondition(c)}
                    className={`w-full min-h-[50px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left text-sm font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                        : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <HeartPulse className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      {MEDICAL_CONDITION_LABELS[c]}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        selected
                          ? 'bg-amber-500 border-amber-500 text-white'
                          : 'border-stone-300 dark:border-white/25'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
              <p className="text-xs text-stone-500 dark:text-stone-400 px-1 pt-1">
                Leave unchecked if none apply to you.
              </p>
            </div>

            {/* Blocked Safety Notice vs Personalized Blueprint */}
            {safety.isBlocked ? (
              <div className="rounded-3xl p-5 border-2 border-amber-400 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-950/40 space-y-3">
                <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
                  <ShieldCheck className="w-6 h-6 shrink-0" />
                  <h2 className="font-display text-lg font-extrabold">{safety.headline}</h2>
                </div>
                <p className="text-sm text-amber-900/90 dark:text-amber-100/90 leading-relaxed">
                  {safety.message}
                </p>
                <ul className="space-y-1.5 text-xs text-amber-900/85 dark:text-amber-200/90 list-disc pl-5">
                  {safety.recommendations.map((rec) => (
                    <li key={rec}>{rec}</li>
                  ))}
                </ul>
                <p className="text-xs font-bold text-amber-900 dark:text-amber-300 pt-1">
                  FuelFit will not generate calorie or protein targets for this profile.
                </p>
              </div>
            ) : (
              <div className="rounded-3xl p-5 bg-gradient-to-br from-emerald-600 to-green-800 text-white shadow-lg shadow-emerald-900/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider font-bold text-emerald-100/90">
                      Your Daily Blueprint
                    </div>
                    <div className="font-display text-2xl font-extrabold mt-0.5 tabular-nums">
                      {previewTargets.calories.toLocaleString()} kcal · {previewTargets.proteinG}g protein
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                    <Flame className="w-6 h-6" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-white/12 p-2.5">
                    <div className="text-[11px] text-emerald-100/80">BMR / TDEE</div>
                    <div className="text-xs font-extrabold tabular-nums mt-0.5">
                      {previewTargets.bmr} / {previewTargets.tdee}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/12 p-2.5">
                    <div className="text-[11px] text-emerald-100/80">Protein Range</div>
                    <div className="text-xs font-extrabold tabular-nums mt-0.5">
                      {previewTargets.proteinMinG}–{previewTargets.proteinMaxG}g
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/12 p-2.5">
                    <div className="text-[11px] text-emerald-100/80">Water Goal</div>
                    <div className="text-xs font-extrabold tabular-nums mt-0.5">
                      {formatWater(previewTargets.waterMl, unitSystem)}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-black/20 px-3 py-2 text-[11px] font-semibold text-emerald-50 tabular-nums space-y-0.5">
                  <div>Protein: {previewTargets.proteinFormula}</div>
                  <div>Calories: {previewTargets.calorieFormula}</div>
                </div>

                {previewTargets.floorApplied && previewTargets.floorNote && (
                  <div className="rounded-2xl bg-white/15 p-3 text-xs font-medium text-emerald-50">
                    🛡️ {previewTargets.floorNote}
                  </div>
                )}
              </div>
            )}

            <DisclaimerBanner compact />
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="min-h-[54px] px-5 rounded-2xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 text-stone-800 dark:text-stone-100 font-bold flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="flex-1 min-h-[54px] px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
            >
              Continue
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onComplete(draftProfile)}
              className="flex-1 min-h-[54px] px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
            >
              {safety.isBlocked ? 'View Safety Guidance' : 'Launch FuelFit Dashboard'}
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
