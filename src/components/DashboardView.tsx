import React, { useState } from 'react';
import {
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Check,
  Droplets,
  Dumbbell,
  MessageSquareHeart,
  Pencil,
  Plus,
  Scale,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { ActivityLevel, GoalType, LoggedFood, MealSlot, TabId, UserProfile, WaterLog, WeightEntry, WorkoutLog } from '../types';
import { calculateRecommendedTargets, formatShortDate, getTodayISO, offsetDateISO } from '../utils/calculations';

interface DashboardViewProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  profile: UserProfile;
  dayFoods: LoggedFood[];
  dayWorkouts: WorkoutLog[];
  dayWater: WaterLog;
  latestWeight: WeightEntry | undefined;
  onDeleteFood: (id: string) => void;
  onAddWater: (ml: number, label: string) => void;
  onLogWeight: (kg: number) => void;
  onUpdateName: (name: string) => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onNavigate: (tab: TabId, prefillSlot?: MealSlot) => void;
}

const MEAL_SLOTS: Array<{ id: MealSlot; label: string; timeHint: string }> = [
  { id: 'breakfast', label: 'Breakfast', timeHint: '7:30 – 10:00 AM' },
  { id: 'lunch', label: 'Lunch', timeHint: '12:30 – 2:30 PM' },
  { id: 'snack', label: 'Evening Chai & Snacks', timeHint: '4:30 – 6:30 PM' },
  { id: 'dinner', label: 'Dinner', timeHint: '7:30 – 9:30 PM' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  selectedDate,
  onSelectDate,
  profile,
  dayFoods,
  dayWorkouts,
  dayWater,
  latestWeight,
  onDeleteFood,
  onAddWater,
  onLogWeight,
  onUpdateName,
  onUpdateProfile,
  onNavigate,
}) => {
  const [weightInput, setWeightInput] = useState(
    String(latestWeight?.weightKg ?? profile.currentWeightKg)
  );
  const [weightSaved, setWeightSaved] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcAge, setCalcAge] = useState(String(profile.age));
  const [calcHeight, setCalcHeight] = useState(String(profile.heightCm));
  const [calcWeight, setCalcWeight] = useState(String(profile.currentWeightKg));
  const [calcGender, setCalcGender] = useState<UserProfile['gender']>(profile.gender);
  const [calcActivity, setCalcActivity] = useState<ActivityLevel>(profile.activityLevel);
  const [calcGoal, setCalcGoal] = useState<GoalType>(profile.goal);
  const [targetsApplied, setTargetsApplied] = useState(false);

  const liveCalc = calculateRecommendedTargets({
    age: Number(calcAge) || 28,
    heightCm: Number(calcHeight) || 165,
    currentWeightKg: Number(calcWeight) || 65,
    gender: calcGender,
    activityLevel: calcActivity,
    goal: calcGoal,
  });

  const handleApplyBodyTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const age = Math.min(100, Math.max(14, Number(calcAge) || profile.age));
    const heightCm = Math.min(220, Math.max(100, Number(calcHeight) || profile.heightCm));
    const currentWeightKg = Math.min(250, Math.max(30, Number(calcWeight) || profile.currentWeightKg));
    const rec = calculateRecommendedTargets({
      age,
      heightCm,
      currentWeightKg,
      gender: calcGender,
      activityLevel: calcActivity,
      goal: calcGoal,
    });
    onUpdateProfile({
      ...profile,
      age,
      heightCm,
      currentWeightKg,
      gender: calcGender,
      activityLevel: calcActivity,
      goal: calcGoal,
      autoCalculateTargets: true,
      dailyCalorieTarget: rec.calories,
      proteinTargetG: rec.protein,
      carbsTargetG: rec.carbs,
      fatTargetG: rec.fat,
    });
    setWeightInput(String(currentWeightKg));
    setTargetsApplied(true);
    window.setTimeout(() => setTargetsApplied(false), 1800);
  };

  const todayISO = getTodayISO();
  const isToday = selectedDate === todayISO;
  const trimmedName = profile.name.trim();

  const totals = dayFoods.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
      fiber: acc.fiber + item.fiber,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  const burnedCalories = dayWorkouts.reduce((sum, w) => sum + w.caloriesBurned, 0);
  const targetBudget = profile.dailyCalorieTarget + burnedCalories;
  const remainingCalories = Math.round(targetBudget - totals.calories);
  const caloriePct = Math.min(100, Math.round((totals.calories / Math.max(1, targetBudget)) * 100));

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset = ringCircumference * (1 - caloriePct / 100);

  const waterPct = Math.min(100, Math.round((dayWater.amountMl / Math.max(1, profile.waterTargetMl)) * 100));

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (!Number.isNaN(parsed) && parsed >= 30 && parsed <= 250) {
      onLogWeight(Number(parsed.toFixed(1)));
      setWeightSaved(true);
      window.setTimeout(() => setWeightSaved(false), 1800);
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateName(nameDraft.trim());
    setIsEditingName(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Day Switcher & Quick Action Strip */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {!trimmedName || isEditingName ? (
            <form onSubmit={handleNameSubmit} className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Namaste,
              </h2>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Enter your name"
                aria-label="Your name"
                maxLength={40}
                autoFocus={isEditingName}
                className="min-h-[38px] w-44 rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!nameDraft.trim()}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#065F46] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-40 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <Check className="h-3.5 w-3.5" />
                Save
              </button>
              {trimmedName && isEditingName && (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(profile.name);
                    setIsEditingName(false);
                  }}
                  className="min-h-[38px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Cancel
                </button>
              )}
            </form>
          ) : (
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Namaste, {trimmedName.split(' ')[0]}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(profile.name);
                  setIsEditingName(true);
                }}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Edit your name"
                title="Change your name"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {isToday ? "Today's nutrition, hydration, and movement summary" : `Log for ${formatShortDate(selectedDate)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => onSelectDate(offsetDateISO(selectedDate, -1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(todayISO)}
              className="min-w-[104px] px-3 py-1.5 text-center text-xs font-semibold tabular-nums text-slate-800 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-400"
            >
              {isToday ? `Today, ${formatShortDate(selectedDate)}` : formatShortDate(selectedDate)}
            </button>
            <button
              type="button"
              disabled={selectedDate >= todayISO}
              onClick={() => onSelectDate(offsetDateISO(selectedDate, 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('food')}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <Camera className="h-4 w-4" />
            Scan Indian Meal
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Calorie & Macro Focus Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {/* SVG Calorie Ring */}
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center self-center sm:self-auto">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 136 136">
                <circle
                  cx="68"
                  cy="68"
                  r={ringRadius}
                  strokeWidth="11"
                  fill="none"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={ringRadius}
                  strokeWidth="11"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringStrokeOffset}
                  className={
                    remainingCalories < 0
                      ? 'stroke-[#F59E0B] transition-all duration-300'
                      : 'stroke-[#10B981] transition-all duration-300'
                  }
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {Math.abs(remainingCalories)}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {remainingCalories >= 0 ? 'kcal left' : 'kcal over'}
                </span>
              </div>
            </div>

            {/* Calorie Equation + Macros */}
            <div className="flex-1 space-y-5">
              <div className="grid grid-cols-3 gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Eaten</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {Math.round(totals.calories)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Burned</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    +{burnedCalories}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Goal Budget</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {targetBudget}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <MacroBar
                  label="Protein"
                  value={totals.protein}
                  target={profile.proteinTargetG}
                  barClass="bg-[#10B981]"
                />
                <MacroBar
                  label="Carbs"
                  value={totals.carbs}
                  target={profile.carbsTargetG}
                  barClass="bg-[#065F46] dark:bg-emerald-400"
                />
                <MacroBar
                  label="Fats"
                  value={totals.fat}
                  target={profile.fatTargetG}
                  barClass="bg-[#F59E0B]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fiber: <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">{totals.fiber.toFixed(1)}g</span> · Calculated for {profile.heightCm} cm · {profile.currentWeightKg} kg · {profile.age}y
                </p>
                <button
                  type="button"
                  onClick={() => setShowCalculator((s) => !s)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  {showCalculator ? 'Hide Calculator' : 'Calculate for My Body'}
                </button>
              </div>
            </div>
          </div>

          {showCalculator && (
            <form
              onSubmit={handleApplyBodyTargets}
              className="mt-5 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800"
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Height (cm)</label>
                  <input
                    type="number"
                    min={100}
                    max={220}
                    value={calcHeight}
                    onChange={(e) => setCalcHeight(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Age (yrs)</label>
                  <input
                    type="number"
                    min={14}
                    max={100}
                    value={calcAge}
                    onChange={(e) => setCalcAge(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Gender</label>
                  <select
                    value={calcGender}
                    onChange={(e) => setCalcGender(e.target.value as UserProfile['gender'])}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Activity</label>
                  <select
                    value={calcActivity}
                    onChange={(e) => setCalcActivity(e.target.value as ActivityLevel)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Light</option>
                    <option value="moderate">Moderate</option>
                    <option value="active">Active</option>
                    <option value="very-active">Very Active</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Goal</label>
                  <select
                    value={calcGoal}
                    onChange={(e) => setCalcGoal(e.target.value as GoalType)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="lose">Lose Weight</option>
                    <option value="maintain">Maintain</option>
                    <option value="gain">Gain Muscle</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-xl bg-emerald-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:bg-emerald-950/30">
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-emerald-950 dark:text-emerald-200">
                  <span>
                    Calories: <strong className="font-mono">{liveCalc.calories} kcal</strong>
                  </span>
                  <span>
                    Protein: <strong className="font-mono">{liveCalc.protein}g</strong>
                  </span>
                  <span>
                    Fats: <strong className="font-mono">{liveCalc.fat}g</strong>
                  </span>
                  <span>
                    Carbs: <strong className="font-mono">{liveCalc.carbs}g</strong>
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    (BMR {liveCalc.bmr} · TDEE {liveCalc.tdee})
                  </span>
                </div>
                <button
                  type="submit"
                  className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg bg-[#10B981] px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                >
                  {targetsApplied ? 'Targets Updated' : 'Apply Targets'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Water & Weight Quick Trackers */}
        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          {/* Hydration Block */}
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Water &amp; Hydration
                </h3>
              </div>
              <span className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {dayWater.amountMl} / {profile.waterTargetMl} ml
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onAddWater(250, 'Glass of Water')}
                className="min-h-[38px] whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-400 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-emerald-950/60"
              >
                +250 ml Glass
              </button>
              <button
                type="button"
                onClick={() => onAddWater(500, 'Water Bottle')}
                className="min-h-[38px] whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-400 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-emerald-950/60"
              >
                +500 ml Bottle
              </button>
              <button
                type="button"
                onClick={() => onAddWater(-250, 'Adjustment')}
                disabled={dayWater.amountMl <= 0}
                className="min-h-[38px] whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                -250 ml
              </button>
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Quick Weight Log */}
          <form onSubmit={handleWeightSubmit} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Morning Weight Check-in
                </span>
              </div>
              <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Goal {profile.targetWeightKg} kg
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                min="30"
                max="250"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                aria-label="Current weight in kg"
                className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">kg</span>
              <button
                type="submit"
                className="ml-auto min-h-[38px] whitespace-nowrap rounded-lg bg-[#065F46] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                {weightSaved ? 'Saved' : 'Update Weight'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Shortcuts Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <QuickNavAction
          icon={<Utensils className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          title="Indian Food DB"
          subtitle="75+ dishes & katoris"
          onClick={() => onNavigate('food')}
        />
        <QuickNavAction
          icon={<Plus className="h-4 w-4 text-amber-500" />}
          title="Recipe Calculator"
          subtitle="Ghar ka khana macros"
          onClick={() => onNavigate('recipes')}
        />
        <QuickNavAction
          icon={<Dumbbell className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />}
          title="Log Workout"
          subtitle={`${dayWorkouts.length} logged today`}
          onClick={() => onNavigate('workouts')}
        />
        <QuickNavAction
          icon={<MessageSquareHeart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          title="Ask Dr. AI Coach"
          subtitle="Meal & swap guidance"
          onClick={() => onNavigate('coach')}
        />
      </div>

      {/* Today's Meal Diary */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Daily Meal Diary
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dayFoods.length} items logged · {Math.round(totals.calories)} kcal total
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('meal-plan')}
            className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            View Meal Plan
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {MEAL_SLOTS.map((slotInfo) => {
            const slotItems = dayFoods.filter((f) => f.slot === slotInfo.id);
            const slotCalories = slotItems.reduce((sum, f) => sum + f.calories, 0);

            return (
              <div key={slotInfo.id} className="px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {slotInfo.label}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {slotInfo.timeHint}
                      {slotItems.length > 0 && (
                        <>
                          {' '}·{' '}
                          <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                            {Math.round(slotCalories)} kcal
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('food', slotInfo.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:text-emerald-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Food
                  </button>
                </div>

                {slotItems.length > 0 && (
                  <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800/70 dark:border-slate-800/70">
                    {slotItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                            {item.name}
                          </p>
                          <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {item.servingLabel} · P {item.protein.toFixed(1)}g · C {item.carbs.toFixed(1)}g · F {item.fat.toFixed(1)}g
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                            {Math.round(item.calories)} kcal
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteFood(item.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

const MacroBar: React.FC<{ label: string; value: number; target: number; barClass: string }> = ({
  label,
  value,
  target,
  barClass,
}) => {
  const pct = Math.min(100, Math.round((value / Math.max(1, target)) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-slate-600 dark:text-slate-300">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
          {Math.round(value)} / {target}g
        </span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={`h-full rounded-full transition-all duration-300 ${barClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const QuickNavAction: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/30"
  >
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
  </button>
);
