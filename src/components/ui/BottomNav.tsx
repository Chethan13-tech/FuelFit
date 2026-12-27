import React from 'react';
import { BarChart3, Dumbbell, Home, PlusCircle, Sparkles } from 'lucide-react';
import { TabId } from '../../types/nutrition';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  workoutPending?: boolean;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'workouts', label: 'Workout', icon: Dumbbell },
  { id: 'log', label: 'Log', icon: PlusCircle },
  { id: 'foods', label: 'Foods', icon: Sparkles },
  { id: 'history', label: 'History', icon: BarChart3 },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  workoutPending = false,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 glass-nav border-t border-stone-200/80 dark:border-white/10 safe-pb"
    >
      <div className="max-w-lg md:max-w-3xl mx-auto px-2 pt-1.5 grid grid-cols-5 gap-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[52px] rounded-2xl transition-all cursor-pointer ${
                active
                  ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12 dark:bg-emerald-400/15'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-200/40 dark:hover:bg-white/5'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? 'scale-105' : ''} transition-transform`} />
                {id === 'workouts' && workoutPending && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500" />
                )}
              </div>
              <span className={`text-[11px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
