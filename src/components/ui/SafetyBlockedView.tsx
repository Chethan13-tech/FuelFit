import React from 'react';
import { HeartHandshake, RefreshCw, ShieldAlert } from 'lucide-react';
import { SafetyStatus } from '../../types/nutrition';
import { DisclaimerBanner } from './DisclaimerBanner';

interface SafetyBlockedViewProps {
  safety: SafetyStatus;
  onEditProfile: () => void;
  onReset: () => void;
}

export const SafetyBlockedView: React.FC<SafetyBlockedViewProps> = ({
  safety,
  onEditProfile,
  onReset,
}) => {
  return (
    <div className="max-w-lg mx-auto py-8 px-4 space-y-5 animate-slide-up">
      <div className="card-surface rounded-3xl p-6 space-y-4 border-2 border-amber-400/70 dark:border-amber-500/40">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          {safety.reason === 'underage' ? (
            <ShieldAlert className="w-7 h-7" />
          ) : (
            <HeartHandshake className="w-7 h-7" />
          )}
        </div>

        <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
          {safety.headline}
        </h1>

        <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
          {safety.message}
        </p>

        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
            Safe Next Steps
          </div>
          <ul className="space-y-1.5 text-sm text-amber-900/90 dark:text-amber-100/90 list-disc pl-5">
            {safety.recommendations.map((rec) => (
              <li key={rec}>{rec}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-stone-100 dark:bg-white/5 px-4 py-3 text-xs font-semibold text-stone-700 dark:text-stone-300">
          For your safety, no daily calorie or protein targets have been generated.
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={onEditProfile}
            className="flex-1 min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
          >
            Update Profile Info
          </button>
          <button
            type="button"
            onClick={onReset}
            className="min-h-[48px] px-4 rounded-2xl border border-stone-300 dark:border-white/15 text-stone-700 dark:text-stone-200 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Start Over
          </button>
        </div>
      </div>

      <DisclaimerBanner />
    </div>
  );
};
