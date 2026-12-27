import React from 'react';
import { Pencil, RefreshCw, ShieldCheck } from 'lucide-react';
import { NutritionTargets, UserProfile } from '../../types/nutrition';
import { ALLERGY_LABELS, DIET_LABELS } from '../../data/foods';
import { ACTIVITY_META, GOAL_META } from '../../utils/calculations';
import { formatHeight, formatWater, formatWeight } from '../../utils/units';
import { Modal } from '../ui/Modal';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  targets: NutritionTargets;
  onToggleUnit: () => void;
  onEditOnboarding: () => void;
  onResetAll: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  profile,
  targets,
  onToggleUnit,
  onEditOnboarding,
  onResetAll,
}) => {
  return (
    <Modal open={open} title="Profile & Preferences" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-stone-100/90 dark:bg-white/5 p-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-500 dark:text-stone-400">Name</span>
            <span className="font-bold text-stone-900 dark:text-white">{profile.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 dark:text-stone-400">Age / Sex</span>
            <span className="font-bold capitalize text-stone-900 dark:text-white">
              {profile.age} yrs · {profile.sex}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 dark:text-stone-400">Height / Weight</span>
            <span className="font-bold tabular-nums text-stone-900 dark:text-white">
              {formatHeight(profile.heightCm, profile.unitSystem)} ·{' '}
              {formatWeight(profile.weightKg, profile.unitSystem)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 dark:text-stone-400">Activity</span>
            <span className="font-bold text-stone-900 dark:text-white">
              {ACTIVITY_META[profile.activityLevel].label} (×{targets.activityFactor})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 dark:text-stone-400">Goal</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {GOAL_META[profile.goal].label}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 dark:text-stone-400">Diet</span>
            <span className="font-bold text-stone-900 dark:text-white">
              {DIET_LABELS[profile.dietType].emoji} {DIET_LABELS[profile.dietType].label}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-stone-500 dark:text-stone-400">Allergies</span>
            <span className="font-bold text-right text-stone-900 dark:text-white">
              {profile.allergies.length > 0
                ? profile.allergies.map((a) => ALLERGY_LABELS[a].label).join(', ')
                : 'None'}
            </span>
          </div>
          {!targets.safety.isBlocked && (
            <>
              <div className="flex justify-between gap-2 pt-2 border-t border-stone-200 dark:border-white/10">
                <span className="text-stone-500 dark:text-stone-400">Protein Formula</span>
                <span className="font-bold text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                  {targets.proteinFormula}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 dark:text-stone-400">Calorie Formula</span>
                <span className="font-bold text-right tabular-nums text-orange-600 dark:text-orange-400">
                  {targets.calorieFormula}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Daily Water Target</span>
                <span className="font-bold tabular-nums text-sky-700 dark:text-sky-400">
                  {formatWater(targets.waterMl, profile.unitSystem)}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Unit toggle */}
        <button
          type="button"
          onClick={onToggleUnit}
          className="w-full min-h-[48px] rounded-2xl border border-stone-200 dark:border-white/15 bg-white dark:bg-white/5 text-stone-900 dark:text-white font-bold text-sm flex items-center justify-between px-4 cursor-pointer"
        >
          <span>Display Units</span>
          <span className="text-emerald-700 dark:text-emerald-400">
            {profile.unitSystem === 'metric' ? 'Metric (kg / cm / L)' : 'Imperial (lb / ft / fl oz)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onEditOnboarding();
          }}
          className="w-full min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Pencil className="w-4 h-4" /> Edit Body, Goal &amp; Diet
        </button>

        <div className="rounded-2xl p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            All data stays privately on your device inside browser localStorage. No backend, no account required.
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.confirm('Clear all saved FuelFit logs, profile, and history?')) {
              onResetAll();
              onClose();
            }
          }}
          className="w-full min-h-[44px] rounded-2xl border border-red-300 dark:border-red-500/30 text-red-600 dark:text-red-400 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reset All Local Data
        </button>
      </div>
    </Modal>
  );
};
