import React, { useMemo, useState } from 'react';
import { Dumbbell, Flame, Plus, Timer, Trash2 } from 'lucide-react';
import { WORKOUT_CATALOG } from '../data/indianFoods';
import type { WorkoutLog } from '../types';

interface WorkoutTrackerViewProps {
  selectedDate: string;
  userWeightKg: number;
  dayWorkouts: WorkoutLog[];
  onAddWorkout: (entry: Omit<WorkoutLog, 'id' | 'timestamp'>) => void;
  onDeleteWorkout: (id: string) => void;
}

export const WorkoutTrackerView: React.FC<WorkoutTrackerViewProps> = ({
  selectedDate,
  userWeightKg,
  dayWorkouts,
  onAddWorkout,
  onDeleteWorkout,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState(WORKOUT_CATALOG[0].id);
  const [customName, setCustomName] = useState(WORKOUT_CATALOG[0].name);
  const [category, setCategory] = useState<WorkoutLog['category']>(WORKOUT_CATALOG[0].category);
  const [durationMin, setDurationMin] = useState(WORKOUT_CATALOG[0].defaultMinutes);
  const [sets, setSets] = useState<string>('');
  const [reps, setReps] = useState<string>('');
  const [liftWeight, setLiftWeight] = useState<string>('');
  const [notes, setNotes] = useState('');

  const activeTemplate = useMemo(
    () => WORKOUT_CATALOG.find((w) => w.id === selectedTemplateId),
    [selectedTemplateId]
  );

  const estimatedBurn = useMemo(() => {
    const met = activeTemplate?.met ?? 4.5;
    // Standard MET formula: kcal = MET * weight(kg) * (duration(min)/60)
    return Math.round(met * userWeightKg * (Math.max(1, durationMin) / 60));
  }, [activeTemplate, userWeightKg, durationMin]);

  const handleTemplateSelect = (id: string) => {
    setSelectedTemplateId(id);
    const t = WORKOUT_CATALOG.find((w) => w.id === id);
    if (t) {
      setCustomName(t.name);
      setCategory(t.category);
      setDurationMin(t.defaultMinutes);
      setSets(t.defaultSets ? String(t.defaultSets) : '');
      setReps(t.defaultReps ?? '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || durationMin <= 0) return;
    onAddWorkout({
      date: selectedDate,
      name: customName.trim(),
      category,
      durationMin,
      caloriesBurned: estimatedBurn,
      sets: sets ? Number(sets) : undefined,
      reps: reps.trim() || undefined,
      weightKg: liftWeight ? Number(liftWeight) : undefined,
      notes: notes.trim() || undefined,
    });
    setNotes('');
  };

  const totalBurned = dayWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
  const totalMinutes = dayWorkouts.reduce((s, w) => s + w.durationMin, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Gym &amp; Workout Tracker
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track gym lifts, Surya Namaskar, brisk walks, and cardio synced with your daily calorie budget.
          </p>
        </div>

        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Active Time: </span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{totalMinutes} min</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Burned: </span>
            <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{totalBurned} kcal</strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Log Workout Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Log Activity</h3>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Quick Activity Template
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleTemplateSelect(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {WORKOUT_CATALOG.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Exercise Name
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WorkoutLog['category'])}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="Strength">Strength</option>
                  <option value="Cardio">Cardio</option>
                  <option value="Yoga & Mobility">Yoga &amp; Mobility</option>
                  <option value="Sports & Steps">Sports &amp; Steps</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Duration (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Sets (opt.)
                </label>
                <input
                  type="number"
                  min={1}
                  value={sets}
                  onChange={(e) => setSets(e.target.value)}
                  placeholder="4"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Reps (opt.)
                </label>
                <input
                  type="text"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="10-12"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Load kg
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={liftWeight}
                  onChange={(e) => setLiftWeight(e.target.value)}
                  placeholder="40"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Session Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., 12 Surya Namaskar + incline walk"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-xs dark:bg-emerald-950/40">
              <span className="font-medium text-emerald-900 dark:text-emerald-200">
                Estimated Burn ({userWeightKg} kg body weight)
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {estimatedBurn} kcal
              </span>
            </div>

            <button
              type="submit"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4" />
              Log Workout
            </button>
          </form>
        </section>

        {/* Logged Sessions List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Sessions Logged on {selectedDate}
          </h3>

          {dayWorkouts.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
              <Timer className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                No workouts logged for this day yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Log a morning walk, Surya Namaskar session, or gym lift on the left to add burned calories to your daily budget.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {dayWorkouts.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {w.name}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {w.category} · {w.durationMin} min
                      {w.sets ? ` · ${w.sets} sets` : ''}
                      {w.reps ? ` × ${w.reps}` : ''}
                      {w.weightKg ? ` @ ${w.weightKg} kg` : ''}
                    </p>
                    {w.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{w.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                      <Flame className="h-3.5 w-3.5" />
                      {w.caloriesBurned} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkout(w.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      aria-label={`Delete workout ${w.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
