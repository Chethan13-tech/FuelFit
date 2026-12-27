import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface DisclaimerBannerProps {
  compact?: boolean;
}

export const DisclaimerBanner: React.FC<DisclaimerBannerProps> = ({ compact = false }) => {
  return (
    <div
      role="note"
      className={`rounded-2xl border border-amber-300/70 dark:border-amber-500/25 bg-amber-50/90 dark:bg-amber-950/30 flex items-start gap-2.5 text-amber-900 dark:text-amber-200 ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'p-4 text-xs sm:text-sm'
      }`}
    >
      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
      <p className="leading-relaxed">
        <strong>Estimates, not medical advice.</strong> FuelFit provides educational nutrition
        estimates for healthy adults (18+). Always consult a doctor or registered dietitian for
        medical guidance.
      </p>
    </div>
  );
};
