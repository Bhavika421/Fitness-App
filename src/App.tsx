import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  Camera,
  Dumbbell,
  LayoutDashboard,
  Menu,
  MessageSquareHeart,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { DrWeightLossLogo, SplashScreen } from './components/BrandLogo';
import { CycleTrackerView } from './components/CycleTrackerView';
import { DashboardView } from './components/DashboardView';
import { DrAICoachView } from './components/DrAICoachView';
import { FoodScannerAndDBView } from './components/FoodScannerAndDBView';
import { MealPlanView } from './components/MealPlanView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { ProgressAnalyticsView } from './components/ProgressAnalyticsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecipesLibraryView } from './components/RecipesLibraryView';
import { WorkoutTrackerView } from './components/WorkoutTrackerView';
import { INDIAN_FOOD_DATABASE } from './data/indianFoods';
import { createInitialAppState, loadAppState, saveAppState } from './data/seedState';
import type {
  AppState,
  BodyMeasurement,
  ChatMessage,
  CustomRecipe,
  CycleEntry,
  DayMealPlan,
  FoodItem,
  LoggedFood,
  MealSlot,
  TabId,
  ThemeMode,
  UserProfile,
  WorkoutLog,
} from './types';
import { calculateRecommendedTargets, getTodayISO } from './utils/calculations';

const THEME_STORAGE_KEY = 'drweightloss_theme';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
  const [foodSlotPrefill, setFoodSlotPrefill] = useState<MealSlot>('lunch');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('drweightloss_splashed');
    } catch {
      return false;
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const applyTheme = (next: ThemeMode) => {
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const dismissSplash = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem('drweightloss_splashed', '1');
    } catch {
      // ignore
    }
  };

  const allFoods = useMemo(
    () => [...state.customFoods, ...INDIAN_FOOD_DATABASE],
    [state.customFoods]
  );

  const dayFoods = useMemo(
    () => state.foodLogs.filter((f) => f.date === selectedDate),
    [state.foodLogs, selectedDate]
  );

  const dayWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date === selectedDate),
    [state.workouts, selectedDate]
  );

  const dayWater = state.waterLogs[selectedDate] ?? {
    date: selectedDate,
    amountMl: 0,
    entries: [],
  };

  const latestWeight = state.weightHistory[state.weightHistory.length - 1];

  // State updaters
  const handleNavigate = (tab: TabId, prefillSlot?: MealSlot) => {
    if (prefillSlot) setFoodSlotPrefill(prefillSlot);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleLogFood = (entry: Omit<LoggedFood, 'id' | 'timestamp'>) => {
    const newEntry: LoggedFood = {
      ...entry,
      id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      foodLogs: [...prev.foodLogs, newEntry],
    }));
  };

  const handleDeleteFood = (id: string) => {
    setState((prev) => ({
      ...prev,
      foodLogs: prev.foodLogs.filter((f) => f.id !== id),
    }));
  };

  const handleAddWater = (ml: number, label: string) => {
    setState((prev) => {
      const existing = prev.waterLogs[selectedDate] ?? {
        date: selectedDate,
        amountMl: 0,
        entries: [],
      };
      const nextAmount = Math.max(0, existing.amountMl + ml);
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        ...prev,
        waterLogs: {
          ...prev.waterLogs,
          [selectedDate]: {
            date: selectedDate,
            amountMl: nextAmount,
            entries: [
              ...existing.entries,
              { id: `wl-${Date.now()}`, label, ml, time },
            ],
          },
        },
      };
    });
  };

  const handleLogWeight = (kg: number) => {
    setState((prev) => {
      const filtered = prev.weightHistory.filter((w) => w.date !== selectedDate);
      const updatedHistory = [...filtered, { date: selectedDate, weightKg: kg }].sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      const nextProfileBase = { ...prev.profile, currentWeightKg: kg };
      let nextProfile = nextProfileBase;
      if (prev.profile.autoCalculateTargets !== false) {
        const rec = calculateRecommendedTargets(nextProfileBase);
        nextProfile = {
          ...nextProfileBase,
          dailyCalorieTarget: rec.calories,
          proteinTargetG: rec.protein,
          carbsTargetG: rec.carbs,
          fatTargetG: rec.fat,
        };
      }
      return {
        ...prev,
        profile: nextProfile,
        weightHistory: updatedHistory,
      };
    });
  };

  const handleSaveCustomFood = (food: FoodItem) => {
    setState((prev) => ({
      ...prev,
      customFoods: [food, ...prev.customFoods],
    }));
  };

  const handleDeleteCustomFood = (id: string) => {
    setState((prev) => ({
      ...prev,
      customFoods: prev.customFoods.filter((f) => f.id !== id),
    }));
  };

  const handleSaveRecipe = (recipe: CustomRecipe) => {
    setState((prev) => ({
      ...prev,
      recipes: [recipe, ...prev.recipes],
    }));
  };

  const handleDeleteRecipe = (id: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((r) => r.id !== id),
    }));
  };

  const handleSaveDayPlan = (day: string, plan: DayMealPlan) => {
    setState((prev) => ({
      ...prev,
      mealPlans: {
        ...prev.mealPlans,
        [day]: plan,
      },
    }));
  };

  const handleAddWorkout = (entry: Omit<WorkoutLog, 'id' | 'timestamp'>) => {
    const newWorkout: WorkoutLog = {
      ...entry,
      id: `wk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      workouts: [...prev.workouts, newWorkout],
    }));
  };

  const handleDeleteWorkout = (id: string) => {
    setState((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== id),
    }));
  };

  const handleAddMeasurement = (m: Omit<BodyMeasurement, 'id'>) => {
    setState((prev) => ({
      ...prev,
      measurements: [...prev.measurements, { ...m, id: `meas-${Date.now()}` }],
    }));
  };

  const handleToggleCycle = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, enableCycleTracking: enabled },
    }));
  };

  const handleAddCycleEntry = (entry: Omit<CycleEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      cycleEntries: [...prev.cycleEntries, { ...entry, id: `cyc-${Date.now()}` }],
    }));
  };

  const handleDeleteCycleEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      cycleEntries: prev.cycleEntries.filter((c) => c.id !== id),
    }));
  };

  const handleAppendCoachMessages = (msgs: ChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      coachHistory: [...prev.coachHistory, ...msgs],
    }));
  };

  const handleClearCoachHistory = () => {
    setState((prev) => ({
      ...prev,
      coachHistory: [
        {
          id: `coach-reset-${Date.now()}`,
          role: 'model',
          text: 'Fresh session started. Ask me anything about your Indian meals, macros, gym routine, or healthy swaps!',
          timestamp: new Date().toISOString(),
        },
      ],
    }));
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    setState((prev) => ({ ...prev, profile }));
  };

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Today', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'food', label: 'Food & AI Scan', icon: <Camera className="h-4 w-4" /> },
    { id: 'recipes', label: 'Recipes & Library', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'meal-plan', label: 'Indian Meal Plan', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'workouts', label: 'Workouts', icon: <Dumbbell className="h-4 w-4" /> },
    { id: 'progress', label: 'Progress & Trends', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'cycle', label: 'Cycle Tracking', icon: <CalendarHeart className="h-4 w-4" /> },
    { id: 'coach', label: 'Dr. AI Coach', icon: <MessageSquareHeart className="h-4 w-4" /> },
    { id: 'settings', label: 'Profile & Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Today';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1215] dark:text-slate-100">
      <AnimatePresence>
        {showSplash && <SplashScreen onComplete={dismissSplash} />}
      </AnimatePresence>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white px-4 py-5 lg:flex dark:border-slate-800 dark:bg-slate-900">
          <div>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="flex items-center gap-3 px-2 text-left"
            >
              <DrWeightLossLogo size={38} />
              <div>
                <p className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Dr.WeightLoss
                </p>
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  Eat Smarter. Live Healthier.
                </p>
              </div>
            </button>

            <nav className="mt-7 space-y-1" aria-label="Main navigation">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-50 font-semibold text-[#065F46] dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 border-t border-slate-100 px-2 pt-4 dark:border-slate-800">
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Dr.WeightLoss is a wellness and nutrition tracking app, not a licensed medical practitioner or substitute for medical advice.
            </p>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:h-16 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold text-slate-900 lg:hidden dark:text-white whitespace-nowrap">
                  Dr.WeightLoss
                </span>
                <span className="hidden text-sm font-medium text-slate-400 lg:inline">
                  Dr.WeightLoss
                </span>
                <span className="hidden text-slate-300 lg:inline dark:text-slate-700">/</span>
                <span className="hidden truncate text-sm font-semibold text-slate-900 lg:inline dark:text-white">
                  {activeNavLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <PWAInstallButton compact />

              <button
                type="button"
                onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('coach')}
                className="hidden min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#065F46] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 sm:inline-flex dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <MessageSquareHeart className="h-3.5 w-3.5" />
                Dr. AI Coach
              </button>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8 lg:py-8">
            {activeTab === 'dashboard' && (
              <DashboardView
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                profile={state.profile}
                dayFoods={dayFoods}
                dayWorkouts={dayWorkouts}
                dayWater={dayWater}
                latestWeight={latestWeight}
                onDeleteFood={handleDeleteFood}
                onAddWater={handleAddWater}
                onLogWeight={handleLogWeight}
                onUpdateName={(name) =>
                  setState((prev) => ({ ...prev, profile: { ...prev.profile, name } }))
                }
                onUpdateProfile={handleUpdateProfile}
                onNavigate={handleNavigate}
              />
            )}

            {activeTab === 'food' && (
              <FoodScannerAndDBView
                selectedDate={selectedDate}
                defaultSlot={foodSlotPrefill}
                allFoods={allFoods}
                onLogFood={handleLogFood}
                onSaveCustomFood={handleSaveCustomFood}
              />
            )}

            {activeTab === 'recipes' && (
              <RecipesLibraryView
                selectedDate={selectedDate}
                allFoods={allFoods}
                customFoods={state.customFoods}
                recipes={state.recipes}
                onSaveRecipe={handleSaveRecipe}
                onDeleteRecipe={handleDeleteRecipe}
                onSaveCustomFood={handleSaveCustomFood}
                onDeleteCustomFood={handleDeleteCustomFood}
                onLogFood={handleLogFood}
              />
            )}

            {activeTab === 'meal-plan' && (
              <MealPlanView
                selectedDate={selectedDate}
                profile={state.profile}
                mealPlans={state.mealPlans}
                onSaveDayPlan={handleSaveDayPlan}
                onLogFood={handleLogFood}
              />
            )}

            {activeTab === 'workouts' && (
              <WorkoutTrackerView
                selectedDate={selectedDate}
                userWeightKg={state.profile.currentWeightKg}
                dayWorkouts={dayWorkouts}
                onAddWorkout={handleAddWorkout}
                onDeleteWorkout={handleDeleteWorkout}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressAnalyticsView
                profile={state.profile}
                foodLogs={state.foodLogs}
                workouts={state.workouts}
                waterLogs={state.waterLogs}
                weightHistory={state.weightHistory}
                measurements={state.measurements}
                onLogWeight={handleLogWeight}
                onAddMeasurement={handleAddMeasurement}
              />
            )}

            {activeTab === 'cycle' && (
              <CycleTrackerView
                enabled={state.profile.enableCycleTracking}
                onToggleEnabled={handleToggleCycle}
                entries={state.cycleEntries}
                onAddEntry={handleAddCycleEntry}
                onDeleteEntry={handleDeleteCycleEntry}
              />
            )}

            {activeTab === 'coach' && (
              <DrAICoachView
                selectedDate={selectedDate}
                profile={state.profile}
                dayFoods={dayFoods}
                dayWorkouts={dayWorkouts}
                dayWater={dayWater}
                cycleEntries={state.cycleEntries}
                history={state.coachHistory}
                onAppendMessages={handleAppendCoachMessages}
                onClearHistory={handleClearCoachHistory}
              />
            )}

            {activeTab === 'settings' && (
              <ProfileSettingsView
                profile={state.profile}
                theme={theme}
                fullState={state}
                onUpdateProfile={handleUpdateProfile}
                onToggleTheme={applyTheme}
                onImportState={(imported) => setState(imported)}
                onResetState={() => setState(createInitialAppState())}
              />
            )}

            {/* Quiet Footer with Wellness Disclaimer */}
            <footer className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p>
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">Dr.WeightLoss</strong> · Eat Smarter. Live Healthier.
                </p>
                <p>
                  Wellness &amp; nutrition tracker only — not a licensed medical practitioner or medical advice.
                </p>
              </div>
            </footer>
          </main>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[82vw] flex-col justify-between bg-white p-5 shadow-xl dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <DrWeightLossLogo size={34} />
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">Dr.WeightLoss</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Eat Smarter. Live Healthier.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-6 space-y-1">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${
                        active
                          ? 'bg-emerald-50 font-semibold text-[#065F46] dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Wellness tracking app only — not a substitute for professional medical advice.
            </p>
          </div>
        </div>
      )}

      {/* Mobile Compact Bottom Tab Bar (48px height to stay <= 15% sticky cap) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-12 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {(
          [
            { id: 'dashboard', label: 'Today', icon: LayoutDashboard },
            { id: 'food', label: 'Scan/DB', icon: Camera },
            { id: 'meal-plan', label: 'Plan', icon: CalendarDays },
            { id: 'progress', label: 'Trends', icon: BarChart3 },
            { id: 'coach', label: 'AI Coach', icon: MessageSquareHeart },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                active
                  ? 'text-[#10B981]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
