import React, { useMemo, useState } from 'react';
import { Activity, Ruler, Scale, TrendingDown } from 'lucide-react';
import type { BodyMeasurement, LoggedFood, UserProfile, WaterLog, WeightEntry, WorkoutLog } from '../types';
import { calculateBMI, formatShortDate, getTodayISO, offsetDateISO } from '../utils/calculations';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  foodLogs: LoggedFood[];
  workouts: WorkoutLog[];
  waterLogs: Record<string, WaterLog>;
  weightHistory: WeightEntry[];
  measurements: BodyMeasurement[];
  onLogWeight: (kg: number) => void;
  onAddMeasurement: (m: Omit<BodyMeasurement, 'id'>) => void;
}

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({
  profile,
  foodLogs,
  workouts,
  waterLogs,
  weightHistory,
  measurements,
  onLogWeight,
  onAddMeasurement,
}) => {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const today = getTodayISO();

  const latestMeas = measurements[measurements.length - 1];
  const [newWeight, setNewWeight] = useState(String(profile.currentWeightKg));
  const [waist, setWaist] = useState(String(latestMeas?.waistCm ?? 85));
  const [hip, setHip] = useState(String(latestMeas?.hipCm ?? 97));
  const [chest, setChest] = useState(String(latestMeas?.chestCm ?? 97));
  const [arm, setArm] = useState(String(latestMeas?.armCm ?? 33));
  const [thigh, setThigh] = useState(String(latestMeas?.thighCm ?? 54));

  const daysCount = range === '7d' ? 7 : 30;

  const series = useMemo(() => {
    const arr: Array<{
      date: string;
      label: string;
      calories: number;
      protein: number;
      burned: number;
      waterMl: number;
      weightKg: number | null;
    }> = [];

    const weightMap = new Map(weightHistory.map((w) => [w.date, w.weightKg]));

    for (let i = daysCount - 1; i >= 0; i--) {
      const date = offsetDateISO(today, -i);
      const dayMeals = foodLogs.filter((f) => f.date === date);
      const dayWks = workouts.filter((w) => w.date === date);
      arr.push({
        date,
        label: formatShortDate(date),
        calories: Math.round(dayMeals.reduce((s, f) => s + f.calories, 0)),
        protein: Math.round(dayMeals.reduce((s, f) => s + f.protein, 0)),
        burned: Math.round(dayWks.reduce((s, w) => s + w.caloriesBurned, 0)),
        waterMl: waterLogs[date]?.amountMl ?? 0,
        weightKg: weightMap.get(date) ?? null,
      });
    }
    return arr;
  }, [daysCount, today, foodLogs, workouts, waterLogs, weightHistory]);

  const summary = useMemo(() => {
    const loggedDays = series.filter((d) => d.calories > 0);
    const avgCal = loggedDays.length
      ? Math.round(loggedDays.reduce((s, d) => s + d.calories, 0) / loggedDays.length)
      : 0;
    const avgProtein = loggedDays.length
      ? Math.round(loggedDays.reduce((s, d) => s + d.protein, 0) / loggedDays.length)
      : 0;
    const activeDays = series.filter((d) => d.burned > 0).length;
    const hydratedDays = series.filter((d) => d.waterMl >= profile.waterTargetMl * 0.8).length;

    const weights = series.filter((d) => d.weightKg !== null);
    const startW = weights[0]?.weightKg ?? profile.currentWeightKg;
    const endW = weights[weights.length - 1]?.weightKg ?? profile.currentWeightKg;
    const weightDelta = Number((endW - startW).toFixed(1));

    return { avgCal, avgProtein, activeDays, hydratedDays, weightDelta };
  }, [series, profile.waterTargetMl, profile.currentWeightKg]);

  const bmi = calculateBMI(profile.currentWeightKg, profile.heightCm);
  const whr = latestMeas && latestMeas.hipCm > 0 ? (latestMeas.waistCm / latestMeas.hipCm).toFixed(2) : '—';

  const handleWeightSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newWeight);
    if (!Number.isNaN(val) && val >= 30 && val <= 250) {
      onLogWeight(Number(val.toFixed(1)));
    }
  };

  const handleMeasSave = (e: React.FormEvent) => {
    e.preventDefault();
    onAddMeasurement({
      date: today,
      waistCm: Number(waist) || 0,
      hipCm: Number(hip) || 0,
      chestCm: Number(chest) || 0,
      armCm: Number(arm) || 0,
      thighCm: Number(thigh) || 0,
    });
  };

  // Weight SVG line geometry
  const weightPoints = useMemo(() => {
    const valid = series
      .map((d, i) => ({ i, val: d.weightKg, label: d.label }))
      .filter((x): x is { i: number; val: number; label: string } => x.val !== null);
    if (valid.length < 2) return null;
    const minW = Math.min(...valid.map((v) => v.val)) - 0.8;
    const maxW = Math.max(...valid.map((v) => v.val)) + 0.8;
    const span = Math.max(1, maxW - minW);
    const width = 600;
    const height = 160;
    const pts = valid.map((v) => {
      const x = (v.i / Math.max(1, series.length - 1)) * (width - 40) + 20;
      const y = height - 20 - ((v.val - minW) / span) * (height - 40);
      return { x, y, val: v.val, label: v.label };
    });
    const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ');
    return { pts, polyline, width, height, minW, maxW };
  }, [series]);

  const maxCalChart = Math.max(profile.dailyCalorieTarget * 1.25, ...series.map((d) => d.calories), 2000);

  return (
    <div className="space-y-6">
      {/* Header + 7D/30D Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Weight, Measurements &amp; Progress Analytics
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Weekly and monthly trends across calorie adherence, weight, workouts, and body inches.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setRange('7d')}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              range === '7d'
                ? 'bg-[#10B981] text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Weekly (7 Days)
          </button>
          <button
            type="button"
            onClick={() => setRange('30d')}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              range === '30d'
                ? 'bg-[#10B981] text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Monthly (30 Days)
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryStat
          label="Avg Daily Intake"
          value={`${summary.avgCal} kcal`}
          detail={`Target ${profile.dailyCalorieTarget} kcal · ${summary.avgProtein}g P`}
        />
        <SummaryStat
          label={`${range === '7d' ? '7-Day' : '30-Day'} Weight Change`}
          value={`${summary.weightDelta > 0 ? '+' : ''}${summary.weightDelta} kg`}
          detail={`Current ${profile.currentWeightKg} kg · Goal ${profile.targetWeightKg} kg`}
        />
        <SummaryStat
          label="Workout Consistency"
          value={`${summary.activeDays} / ${daysCount} days`}
          detail={`${summary.hydratedDays} days ≥80% water target`}
        />
        <SummaryStat
          label="Body Metrics"
          value={`BMI ${bmi.value}`}
          detail={`${bmi.label} · WHR ${whr}`}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Calorie Adherence Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Daily Calorie Intake vs Goal ({profile.dailyCalorieTarget} kcal)
              </h3>
            </div>
          </div>

          <div className="mt-5">
            <div className="relative flex h-44 items-end gap-1.5 border-b border-slate-200 pb-1 dark:border-slate-800">
              {/* Target reference line */}
              <div
                className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-amber-500/80"
                style={{
                  bottom: `${Math.min(96, (profile.dailyCalorieTarget / maxCalChart) * 100)}%`,
                }}
              />
              {series.map((d) => {
                const hPct = Math.round((d.calories / maxCalChart) * 100);
                const over = d.calories > profile.dailyCalorieTarget + 120;
                return (
                  <div
                    key={d.date}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end"
                    title={`${d.label}: ${d.calories} kcal (${d.protein}g protein)`}
                  >
                    <div
                      className={`w-full max-w-[26px] rounded-t-md transition-all ${
                        d.calories === 0
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : over
                            ? 'bg-[#F59E0B]'
                            : 'bg-[#10B981]'
                      }`}
                      style={{ height: `${Math.max(d.calories > 0 ? 6 : 2, hPct)}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>{series[0]?.label}</span>
              <span>Dashed line: {profile.dailyCalorieTarget} kcal</span>
              <span>{series[series.length - 1]?.label}</span>
            </div>
          </div>
        </section>

        {/* Weight Trajectory SVG Line Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Weight Trajectory (kg)
              </h3>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              Target {profile.targetWeightKg} kg
            </span>
          </div>

          <div className="mt-4">
            {weightPoints ? (
              <>
                <svg viewBox={`0 0 ${weightPoints.width} ${weightPoints.height}`} className="h-44 w-full">
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={weightPoints.polyline}
                  />
                  {weightPoints.pts.map((p, idx) => (
                    <g key={idx}>
                      <circle cx={p.x} cy={p.y} r="4" className="fill-white stroke-[#065F46] dark:fill-slate-900 dark:stroke-emerald-400" strokeWidth="2.5">
                        <title>{`${p.label}: ${p.val} kg`}</title>
                      </circle>
                    </g>
                  ))}
                </svg>
                <div className="flex justify-between font-mono text-[11px] tabular-nums text-slate-400">
                  <span>{weightPoints.pts[0].label}: {weightPoints.pts[0].val} kg</span>
                  <span>Latest: {weightPoints.pts[weightPoints.pts.length - 1].val} kg</span>
                </div>
              </>
            ) : (
              <p className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
                Log at least 2 weight check-ins to render your trend line.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Log Weight & Body Measurements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Log Today&apos;s Weight</h3>
          </div>
          <form onSubmit={handleWeightSave} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="30"
                max="250"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              Save Weight Entry
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Recent Check-ins</p>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {weightHistory
                .slice(-4)
                .reverse()
                .map((w) => (
                  <li key={w.date} className="flex justify-between py-2 text-xs tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">{formatShortDate(w.date)}</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">{w.weightKg} kg</span>
                  </li>
                ))}
            </ul>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Body Measurements Tracker (cm)
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Inches often drop before the scale moves — especially during Indian strength &amp; high-protein plans.
          </p>

          <form onSubmit={handleMeasSave} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-6">
            <MeasureInput label="Waist (cm)" value={waist} onChange={setWaist} />
            <MeasureInput label="Hip (cm)" value={hip} onChange={setHip} />
            <MeasureInput label="Chest (cm)" value={chest} onChange={setChest} />
            <MeasureInput label="Arm (cm)" value={arm} onChange={setArm} />
            <MeasureInput label="Thigh (cm)" value={thigh} onChange={setThigh} />
            <div className="flex items-end">
              <button
                type="submit"
                className="min-h-[40px] w-full rounded-xl bg-[#065F46] px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
              >
                Save Check
              </button>
            </div>
          </form>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-4 font-semibold">Date</th>
                  <th className="py-2 px-3 text-right font-semibold">Waist</th>
                  <th className="py-2 px-3 text-right font-semibold">Hip</th>
                  <th className="py-2 px-3 text-right font-semibold">Chest</th>
                  <th className="py-2 px-3 text-right font-semibold">Arm</th>
                  <th className="py-2 pl-3 text-right font-semibold">Thigh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...measurements].reverse().map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-800 dark:text-slate-200">
                      {formatShortDate(m.date)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">{m.waistCm} cm</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">{m.hipCm} cm</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">{m.chestCm} cm</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">{m.armCm} cm</td>
                    <td className="py-2.5 pl-3 text-right font-mono text-slate-700 dark:text-slate-300">{m.thighCm} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

const SummaryStat: React.FC<{ label: string; value: string; detail: string }> = ({
  label,
  value,
  detail,
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
      {value}
    </p>
    <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">{detail}</p>
  </div>
);

const MeasureInput: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <div>
    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</label>
    <input
      type="number"
      step="0.1"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
    />
  </div>
);
