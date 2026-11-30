import React, { useState } from 'react';
import { CalendarDays, Check, Loader2, Plus, Sparkles } from 'lucide-react';
import type { DayMealPlan, LoggedFood, MealSlot, PlannedMealItem, UserProfile } from '../types';

interface MealPlanViewProps {
  selectedDate: string;
  profile: UserProfile;
  mealPlans: Record<string, DayMealPlan>;
  onSaveDayPlan: (day: string, plan: DayMealPlan) => void;
  onLogFood: (entry: Omit<LoggedFood, 'id' | 'timestamp'>) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function mapSlotName(slotLabel: string): MealSlot {
  const s = slotLabel.toLowerCase();
  if (s.includes('breakfast') || s.includes('early')) return 'breakfast';
  if (s.includes('lunch')) return 'lunch';
  if (s.includes('dinner')) return 'dinner';
  return 'snack';
}

export const MealPlanView: React.FC<MealPlanViewProps> = ({
  selectedDate,
  profile,
  mealPlans,
  onSaveDayPlan,
  onLogFood,
}) => {
  const [selectedDay, setSelectedDay] = useState<string>('Mon');
  const [notes, setNotes] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggedKeys, setLoggedKeys] = useState<Record<string, boolean>>({});

  const currentPlan = mealPlans[selectedDay] ?? mealPlans.Mon;
  const dayTotals = currentPlan.meals.reduce(
    (acc, m) => ({
      cal: acc.cal + m.calories,
      p: acc.p + m.protein,
      c: acc.c + m.carbs,
      f: acc.f + m.fat,
      fib: acc.fib + m.fiber,
    }),
    { cal: 0, p: 0, c: 0, f: 0, fib: 0 }
  );

  const handleGeneratePlan = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/meal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetCalories: profile.dailyCalorieTarget,
          proteinTarget: profile.proteinTargetG,
          dietPreference: profile.dietPreference,
          regionPreference: profile.regionPreference,
          goal: profile.goal,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate meal plan.');
      }
      onSaveDayPlan(selectedDay, {
        day: selectedDay,
        planTitle: data.planTitle || `${selectedDay} Custom Indian Plan`,
        coachNote: data.coachNote || '',
        meals: Array.isArray(data.meals) ? data.meals : [],
      });
      setLoggedKeys({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate meal plan.');
    } finally {
      setGenerating(false);
    }
  };

  const logMealItem = (item: PlannedMealItem, idx: number) => {
    onLogFood({
      date: selectedDate,
      slot: mapSlotName(item.slot),
      name: item.dishName,
      servingLabel: item.portion,
      multiplier: 1,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      fiber: item.fiber,
      source: 'meal-plan',
    });
    setLoggedKeys((prev) => ({ ...prev, [`${selectedDay}-${idx}`]: true }));
  };

  const logEntireDay = () => {
    currentPlan.meals.forEach((m, idx) => {
      if (!loggedKeys[`${selectedDay}-${idx}`]) {
        logMealItem(m, idx);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Indian Meal Planner
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Weekly home-cooked Indian menus aligned to your {profile.dailyCalorieTarget} kcal · {profile.dietPreference} goal.
          </p>
        </div>

        <button
          type="button"
          onClick={logEntireDay}
          className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[#065F46] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Log Entire {selectedDay} Plan to Diary
        </button>
      </div>

      {/* Day Selector Bar */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {DAYS.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => setSelectedDay(day)}
            className={`min-h-[38px] flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedDay === day
                ? 'bg-[#10B981] text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Selected Day Meal List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {selectedDay} · {currentPlan.planTitle}
              </h3>
            </div>
            {currentPlan.coachNote && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {currentPlan.coachNote}
              </p>
            )}
            <p className="mt-2 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              Plan Total: {Math.round(dayTotals.cal)} kcal · P {dayTotals.p.toFixed(0)}g · C {dayTotals.c.toFixed(0)}g · F {dayTotals.f.toFixed(0)}g · Fiber {dayTotals.fib.toFixed(0)}g
            </p>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {currentPlan.meals.map((meal, idx) => {
              const isLogged = !!loggedKeys[`${selectedDay}-${idx}`];
              return (
                <li key={`${meal.slot}-${idx}`} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {meal.slot}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {meal.dishName}
                    </p>
                    <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {meal.portion} · <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{meal.calories} kcal</span> · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                    </p>
                    {meal.prepTip && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{meal.prepTip}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => logMealItem(meal, idx)}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-500 hover:text-emerald-700 sm:self-center dark:border-slate-700 dark:text-slate-200 dark:hover:text-emerald-400"
                  >
                    {isLogged ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Plus className="h-3.5 w-3.5" />}
                    {isLogged ? 'Logged' : 'Log Meal'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* AI Customizer Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Customize {selectedDay} with Dr. AI Coach
            </h3>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Generate a fresh {selectedDay} Indian menu calibrated to {profile.dailyCalorieTarget} kcal ({profile.proteinTargetG}g protein).
          </p>

          <div className="mt-4 space-y-3">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <p>Diet: <strong className="capitalize">{profile.dietPreference}</strong></p>
              <p className="mt-1">Cuisine: <strong className="capitalize">{profile.regionPreference.replace('-', ' ')}</strong></p>
              <p className="mt-1">Goal: <strong className="capitalize">{profile.goal} weight</strong></p>
            </div>

            <div>
              <label htmlFor="plan-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Any preference or constraints?
              </label>
              <textarea
                id="plan-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., No mushrooms, quick 15-min office tiffin lunch, include evening masala chai"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={generating}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Crafting {selectedDay} Menu...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate {selectedDay} Plan
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
