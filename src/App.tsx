import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { TabId, UserProfile } from './types/nutrition';
import { useTheme } from './hooks/useTheme';
import { useFuelFitStore } from './hooks/useFuelFitStore';
import { Header } from './components/ui/Header';
import { BottomNav } from './components/ui/BottomNav';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { SafetyBlockedView } from './components/ui/SafetyBlockedView';
import { DashboardView } from './components/dashboard/DashboardView';
import { WorkoutsView } from './components/workouts/WorkoutsView';
import { FoodLoggerView } from './components/logger/FoodLoggerView';
import { FoodSuggestionsView } from './components/foods/FoodSuggestionsView';
import { AlertsView } from './components/alerts/AlertsView';
import { HistoryView } from './components/history/HistoryView';
import { ProfileModal } from './components/profile/ProfileModal';

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const store = useFuelFitStore();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const handleCompleteOnboarding = (nextProfile: UserProfile) => {
    store.setProfile(nextProfile);
    setEditingProfile(false);
    setActiveTab('home');
  };

  const handleUpdateProfilePatch = (patch: Partial<UserProfile>) => {
    if (!store.profile) return;
    store.setProfile({ ...store.profile, ...patch });
  };

  if (!store.profile || !store.targets || editingProfile) {
    return (
      <OnboardingFlow
        initialProfile={store.profile}
        onComplete={handleCompleteOnboarding}
        theme={theme}
        onToggleTheme={toggleTheme}
        onCancel={store.profile ? () => setEditingProfile(false) : undefined}
      />
    );
  }

  if (store.targets.safety.isBlocked) {
    return (
      <div className="min-h-dvh flex flex-col">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          alertCount={0}
          onOpenAlerts={() => {}}
          onOpenProfile={() => setProfileModalOpen(true)}
          userName={store.profile.name}
        />
        <SafetyBlockedView
          safety={store.targets.safety}
          onEditProfile={() => setEditingProfile(true)}
          onReset={store.resetAllData}
        />
        <ProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          profile={store.profile}
          targets={store.targets}
          onToggleUnit={() =>
            handleUpdateProfilePatch({
              unitSystem: store.profile!.unitSystem === 'metric' ? 'imperial' : 'metric',
            })
          }
          onEditOnboarding={() => setEditingProfile(true)}
          onResetAll={store.resetAllData}
        />
      </div>
    );
  }

  const actionableAlertCount = store.activeAlerts.filter(
    (a) => a.type !== 'on_track' && a.type !== 'rest_night'
  ).length;

  const workoutPending =
    Boolean(store.todayWorkoutPlan && !store.todayWorkoutPlan.isRestDay) &&
    !store.todayWorkoutLog?.isCompleted;

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        alertCount={actionableAlertCount}
        alertsActive={activeTab === 'alerts'}
        onOpenAlerts={() => setActiveTab('alerts')}
        onOpenProfile={() => setProfileModalOpen(true)}
        userName={store.profile.name}
      />

      <main className="flex-1 w-full max-w-3xl lg:max-w-4xl mx-auto px-4 pt-5 pb-28">
        {activeTab === 'home' && (
          <DashboardView
            profile={store.profile}
            targets={store.targets}
            totals={store.todayTotals}
            waterMl={store.todayWaterMl}
            todayLogs={store.todayLogs}
            todayWorkoutPlan={store.todayWorkoutPlan}
            todayWorkoutLog={store.todayWorkoutLog}
            pacing={store.pacing}
            activeAlerts={store.activeAlerts}
            foods={store.allFoods}
            onQuickLog={(food, meal) => store.addLog(food, meal, 1)}
            onUpdateServings={store.updateLogServings}
            onRemoveLog={store.removeLog}
            onAddWater={store.addWater}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsView
            profile={store.profile}
            weeklyPlan={store.weeklyWorkoutPlan}
            todayDay={store.todayDayOfWeek}
            todayLog={store.todayWorkoutLog}
            foods={store.allFoods}
            onToggleExercise={store.toggleExerciseDone}
            onMarkComplete={store.markWorkoutComplete}
            onChangeSplit={(split) => handleUpdateProfilePatch({ workoutSplit: split })}
            onChangeEquipment={(equipment) =>
              handleUpdateProfilePatch({ workoutEquipment: equipment })
            }
            onQuickLogFood={(food, meal) => store.addLog(food, meal, 1)}
          />
        )}

        {activeTab === 'log' && (
          <FoodLoggerView
            profile={store.profile}
            foods={store.allFoods}
            todayLogs={store.todayLogs}
            onAddLog={store.addLog}
            onUpdateServings={store.updateLogServings}
            onRemoveLog={store.removeLog}
            onAddCustomFood={store.addCustomFood}
          />
        )}

        {activeTab === 'foods' && (
          <FoodSuggestionsView
            profile={store.profile}
            targets={store.targets}
            totals={store.todayTotals}
            pacing={store.pacing}
            foods={store.allFoods}
            onQuickLog={(food, meal) => store.addLog(food, meal, 1)}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            profile={store.profile}
            targets={store.targets}
            pacing={store.pacing}
            activeAlerts={store.activeAlerts}
            todayLogs={store.todayLogs}
            onQuickLog={(food, meal) => store.addLog(food, meal, 1)}
            onDismissAlert={store.dismissAlert}
            onUpdateProfile={handleUpdateProfilePatch}
            onShowToast={store.showToast}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            profile={store.profile}
            targets={store.targets}
            weeklySeries={store.weeklySeries}
            weights={store.weights}
            weeklyWorkoutsCompleted={store.weeklyWorkoutsCompleted}
            currentStreak={store.currentStreak}
            onAddWeight={(kg) => store.addWeightEntry(kg)}
            onSeedDemo={store.seedDemoHistory}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChange={setActiveTab}
        workoutPending={workoutPending}
      />

      <ProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profile={store.profile}
        targets={store.targets}
        onToggleUnit={() =>
          handleUpdateProfilePatch({
            unitSystem: store.profile!.unitSystem === 'metric' ? 'imperial' : 'metric',
          })
        }
        onEditOnboarding={() => setEditingProfile(true)}
        onResetAll={store.resetAllData}
      />

      {store.toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-xs font-bold flex items-center gap-2 whitespace-nowrap animate-slide-up"
        >
          <CheckCircle2
            className={`w-4 h-4 ${
              store.toast.accent === 'green'
                ? 'text-emerald-400 dark:text-emerald-600'
                : store.toast.accent === 'blue'
                ? 'text-sky-400 dark:text-sky-600'
                : 'text-orange-400 dark:text-orange-600'
            }`}
          />
          {store.toast.message}
        </div>
      )}
    </div>
  );
};

export default App;
