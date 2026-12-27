import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Plus,
  Send,
  X,
} from 'lucide-react';
import {
  FoodItem,
  FuelFitAlert,
  LogEntry,
  MealSlot,
  NutritionTargets,
  PacingSnapshot,
  UserProfile,
} from '../../types/nutrition';
import {
  canUseBrowserNotifications,
  formatHour,
  sendBrowserNotification,
} from '../../utils/alerts';

interface AlertsViewProps {
  profile: UserProfile;
  targets: NutritionTargets;
  pacing: PacingSnapshot | null;
  activeAlerts: FuelFitAlert[];
  todayLogs: LogEntry[];
  onQuickLog: (food: FoodItem, meal: MealSlot) => void;
  onDismissAlert: (id: string) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onShowToast: (msg: string, accent?: 'green' | 'orange' | 'blue') => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  profile,
  targets,
  pacing,
  activeAlerts,
  todayLogs,
  onQuickLog,
  onDismissAlert,
  onUpdateProfile,
  onShowToast,
}) => {
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    canUseBrowserNotifications() ? Notification.permission : 'unsupported'
  );

  const handleToggleBrowserNotifications = async () => {
    if (!canUseBrowserNotifications()) {
      onShowToast('Browser notifications are not supported on this device.', 'orange');
      return;
    }
    if (profile.browserNotificationsEnabled) {
      onUpdateProfile({ browserNotificationsEnabled: false });
      onShowToast('Browser reminders paused', 'orange');
      return;
    }

    if (Notification.permission === 'granted') {
      setNotifStatus('granted');
      onUpdateProfile({ browserNotificationsEnabled: true });
      onShowToast('Browser protein reminders enabled!', 'green');
      return;
    }

    if (Notification.permission === 'denied') {
      setNotifStatus('denied');
      onShowToast('Permission blocked in browser settings. In-app alerts still work!', 'orange');
      return;
    }

    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      onUpdateProfile({ browserNotificationsEnabled: true });
      sendBrowserNotification(
        'FuelFit Reminders Active!',
        'We will gently alert you whenever you fall behind your daily protein pace.'
      );
      onShowToast('Browser notifications enabled!', 'green');
    } else {
      onShowToast('In-app protein alerts will stay active.', 'blue');
    }
  };

  const handleTestNotification = () => {
    const sampleAlert = activeAlerts[0];
    const body =
      sampleAlert?.message ??
      `Time for a quick protein check-in toward your ${targets.proteinG}g daily goal.`;
    if (sendBrowserNotification('FuelFit Protein Check-In', body)) {
      onShowToast('Test notification sent!', 'green');
    } else {
      onShowToast('Enable browser notifications first (or view in-app alerts above).', 'orange');
    }
  };

  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <div className="flex items-center gap-2">
          <BellRing className="w-5 h-5 text-orange-500" />
          <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
            Protein Timing &amp; Alerts
          </h1>
        </div>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
          Smart reminders check your time-of-day pace and suggest safe foods to catch up.
        </p>
      </div>

      {/* Live Pacing Overview */}
      {pacing && (
        <section className="card-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Live Pace · {formatHour(pacing.currentHour)}
            </span>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                pacing.isProteinBehind
                  ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {pacing.isProteinBehind ? 'Protein Behind' : 'On Track'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-2xl bg-emerald-500/10 p-3.5">
              <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                Protein Expected Now
              </div>
              <div className="font-display text-xl font-extrabold text-stone-900 dark:text-white mt-0.5">
                {Math.round(pacing.actualProteinG)}g{' '}
                <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  / ~{pacing.expectedProteinG}g
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-orange-500/10 p-3.5">
              <div className="text-[11px] font-semibold text-orange-800 dark:text-orange-300">
                Calories Expected Now
              </div>
              <div className="font-display text-xl font-extrabold text-stone-900 dark:text-white mt-0.5">
                {Math.round(pacing.actualCalories)}{' '}
                <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  / ~{pacing.expectedCalories}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Active Alerts List */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white px-0.5">
          Active Messages ({activeAlerts.length})
        </h2>

        {activeAlerts.length === 0 ? (
          <div className="card-surface rounded-2xl p-5 flex items-center gap-3 text-sm text-stone-600 dark:text-stone-300">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            All caught up! New alerts will appear automatically if your pace dips later today.
          </div>
        ) : (
          activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`rounded-3xl border p-4 space-y-3 ${
                alert.severity === 'urgent'
                  ? 'bg-orange-500/12 border-orange-500/35'
                  : alert.severity === 'gentle'
                  ? 'bg-amber-500/12 border-amber-500/30'
                  : alert.severity === 'success'
                  ? 'bg-emerald-500/12 border-emerald-500/30'
                  : 'card-surface'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-extrabold text-stone-900 dark:text-white">
                    {alert.title}
                  </div>
                  <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">
                    {alert.message}
                  </p>
                </div>
                {alert.type !== 'on_track' && (
                  <button
                    type="button"
                    onClick={() => onDismissAlert(alert.id)}
                    aria-label="Dismiss alert"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {alert.suggestedFood && (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/80 dark:bg-black/20 p-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl">{alert.suggestedFood.emoji}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900 dark:text-white truncate">
                        {alert.suggestedFood.name}
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        +{alert.suggestedFood.protein}g protein · {alert.suggestedFood.calories} kcal
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickLog(alert.suggestedFood!, alert.actionMeal ?? 'snack')
                    }
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Take Now
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>

      {/* Daily Protein Window Schedule */}
      <section className="card-surface rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
            Your Protein Reminder Schedule
          </h2>
        </div>

        <div className="space-y-2.5">
          {targets.proteinWindows.map((win) => {
            const logged = Math.round(
              todayLogs
                .filter((l) => l.meal === win.id)
                .reduce((s, l) => s + l.protein, 0)
            );
            const active = pacing?.activeWindow?.id === win.id;
            const pct = Math.min(100, Math.round((logged / Math.max(1, win.targetProteinG)) * 100));

            return (
              <div
                key={win.id}
                className={`rounded-2xl p-3.5 border ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-stone-200/80 dark:border-white/10 bg-stone-50/70 dark:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-stone-900 dark:text-white">
                        {win.label}
                      </span>
                      {active && (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                          Active Now
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 tabular-nums">
                      {formatHour(win.startHour)} – {formatHour(win.endHour)} · ~{win.sharePercent}% of daily goal
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-display text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                      {logged} / {win.targetProteinG}g
                    </div>
                    <div className="text-[10px] text-stone-500 dark:text-stone-400">
                      ~{win.targetCalories} kcal
                    </div>
                  </div>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-1.5">
                  {win.tip}
                </p>
              </div>
            );
          })}
        </div>

        {/* Customize Hours */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-stone-200/80 dark:border-white/10">
          <div>
            <label className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
              Window starts
            </label>
            <select
              value={profile.reminderStartHour}
              onChange={(e) =>
                onUpdateProfile({ reminderStartHour: Number(e.target.value) })
              }
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-sm font-semibold text-stone-900 dark:text-white"
            >
              {[6, 7, 8, 9, 10].map((h) => (
                <option key={h} value={h} className="bg-white dark:bg-stone-900">
                  {h}:00 AM
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
              Window ends
            </label>
            <select
              value={profile.reminderEndHour}
              onChange={(e) =>
                onUpdateProfile({ reminderEndHour: Number(e.target.value) })
              }
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-sm font-semibold text-stone-900 dark:text-white"
            >
              {[19, 20, 21, 22, 23].map((h) => (
                <option key={h} value={h} className="bg-white dark:bg-stone-900">
                  {h - 12}:00 PM
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Browser Notification Opt-In */}
      <section className="card-surface rounded-3xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-extrabold text-stone-900 dark:text-white">
              Optional Browser Notifications
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Status: <strong className="capitalize">{notifStatus}</strong> · Get a gentle ping when
              protein falls significantly behind.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleBrowserNotifications}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
              profile.browserNotificationsEnabled
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-200 dark:bg-white/10 text-stone-800 dark:text-stone-100'
            }`}
          >
            {profile.browserNotificationsEnabled ? (
              <>
                <Bell className="w-4 h-4" /> On
              </>
            ) : (
              <>
                <BellOff className="w-4 h-4" /> Enable
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={handleTestNotification}
          className="w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-white/15 bg-stone-50 dark:bg-white/5 text-stone-800 dark:text-stone-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" /> Send Test Notification
        </button>
      </section>
    </div>
  );
};
