import React from 'react';
import { Bell, Flame, Moon, Settings2, Sun } from 'lucide-react';
import { ThemeMode } from '../../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  alertCount: number;
  alertsActive?: boolean;
  onOpenAlerts: () => void;
  onOpenProfile: () => void;
  userName?: string;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  alertCount,
  alertsActive = false,
  onOpenAlerts,
  onOpenProfile,
  userName,
}) => {
  return (
    <header className="sticky top-0 z-30 glass-nav border-b border-stone-200/70 dark:border-white/10">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center shadow-sm shadow-emerald-600/30 text-white">
            <Flame className="w-5 h-5" strokeWidth={2.5} />
          </div>
          <div className="leading-none">
            <div className="font-display text-lg font-extrabold tracking-tight text-stone-900 dark:text-white">
              Fuel<span className="text-emerald-600 dark:text-emerald-400">Fit</span>
            </div>
            <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400 hidden sm:block">
              {userName ? `Hi, ${userName}` : 'Smart Protein & Calorie Coach'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAlerts}
            aria-label={`View alerts (${alertCount} active)`}
            className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              alertsActive
                ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                : 'text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-white/10'
            }`}
          >
            <Bell className="w-5 h-5" />
            {alertCount > 0 && (
              <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm animate-pulse-soft">
                {alertCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Edit profile and preferences"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Settings2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
