import React from 'react';
import { Activity, Ruler, Scale, Sparkles, Target } from 'lucide-react';
import { DynamicInsight } from '../../types/nutrition';

interface DynamicInsightCardProps {
  insights: DynamicInsight[];
}

const ACCENT_MAP: Record<
  DynamicInsight['accent'],
  { bg: string; icon: string; badge: string }
> = {
  green: {
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/12 border-emerald-500/20',
    icon: 'text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  },
  orange: {
    bg: 'bg-orange-500/10 dark:bg-orange-500/12 border-orange-500/20',
    icon: 'text-orange-600 dark:text-orange-400',
    badge: 'bg-orange-500/15 text-orange-800 dark:text-orange-300',
  },
  blue: {
    bg: 'bg-sky-500/10 dark:bg-sky-500/12 border-sky-500/20',
    icon: 'text-sky-600 dark:text-sky-400',
    badge: 'bg-sky-500/15 text-sky-800 dark:text-sky-300',
  },
  violet: {
    bg: 'bg-violet-500/10 dark:bg-violet-500/12 border-violet-500/20',
    icon: 'text-violet-600 dark:text-violet-400',
    badge: 'bg-violet-500/15 text-violet-800 dark:text-violet-300',
  },
  amber: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/12 border-amber-500/20',
    icon: 'text-amber-600 dark:text-amber-400',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
};

function getCategoryIcon(category: DynamicInsight['category']) {
  switch (category) {
    case 'age':
      return Activity;
    case 'weight':
      return Scale;
    case 'height':
      return Ruler;
    case 'goal':
      return Target;
    default:
      return Sparkles;
  }
}

export const DynamicInsightCard: React.FC<DynamicInsightCardProps> = ({ insights }) => {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
            Tailored for Your Body
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
          Age · Weight · Height · Goal
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {insights.map((item) => {
          const style = ACCENT_MAP[item.accent];
          const Icon = getCategoryIcon(item.category);
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition-transform ${style.bg}`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${style.badge}`}
                >
                  <Icon className={`w-3.5 h-3.5 ${style.icon}`} />
                  {item.badge}
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-stone-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">
                {item.summary}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
