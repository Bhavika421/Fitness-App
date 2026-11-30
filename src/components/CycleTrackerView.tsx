import React, { useState } from 'react';
import { CalendarHeart, Plus, Trash2 } from 'lucide-react';
import type { CycleEntry } from '../types';
import { formatShortDate, getCyclePhaseInfo, getTodayISO } from '../utils/calculations';

interface CycleTrackerViewProps {
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  entries: CycleEntry[];
  onAddEntry: (entry: Omit<CycleEntry, 'id'>) => void;
  onDeleteEntry: (id: string) => void;
}

const SYMPTOM_OPTIONS = [
  'Mild cramps',
  'Bloating / water retention',
  'Sweet cravings',
  'Fatigue',
  'Clear energy',
  'Headache',
];

export const CycleTrackerView: React.FC<CycleTrackerViewProps> = ({
  enabled,
  onToggleEnabled,
  entries,
  onAddEntry,
  onDeleteEntry,
}) => {
  const today = getTodayISO();
  const [startDate, setStartDate] = useState(today);
  const [periodLen, setPeriodLen] = useState(5);
  const [cycleLen, setCycleLen] = useState(28);
  const [flowLevel, setFlowLevel] = useState<CycleEntry['flowLevel']>('moderate');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const phaseInfo = getCyclePhaseInfo(entries, today);

  const toggleSymptom = (s: string) => {
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddEntry({
      startDate,
      periodLengthDays: periodLen,
      cycleLengthDays: cycleLen,
      flowLevel,
      symptoms,
      notes: notes.trim() || undefined,
    });
    setSymptoms([]);
    setNotes('');
  };

  if (!enabled) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
          <CalendarHeart className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Optional Menstrual Cycle Tracking
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Enable private cycle tracking to understand scale weight fluctuations, luteal cravings, and phase-aligned Indian nutrition &amp; training insights. All data stays locally on your device.
        </p>
        <button
          type="button"
          onClick={() => onToggleEnabled(true)}
          className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
        >
          Enable Cycle Tracking
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Menstrual Cycle &amp; Wellness Sync
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track cycle phases alongside weight, cravings, and Indian nutrition guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleEnabled(false)}
          className="min-h-[38px] self-start rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 sm:self-auto dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Turn Off Module
        </button>
      </div>

      {/* Phase Overview */}
      {phaseInfo && (
        <section className="grid grid-cols-1 gap-5 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Current Cycle Status</p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Day {phaseInfo.cycleDay} · {phaseInfo.phase} Phase
            </p>
            <p className="mt-1 text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
              Estimated next period: {formatShortDate(phaseInfo.nextPeriodDate)} ({phaseInfo.daysUntilNext} days)
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Indian Nutrition Focus</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {phaseInfo.nutritionTip}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Training &amp; Recovery</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {phaseInfo.trainingTip}
            </p>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Log Period Start */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Log Cycle Entry</h3>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  max={today}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Flow Level
                </label>
                <select
                  value={flowLevel}
                  onChange={(e) => setFlowLevel(e.target.value as CycleEntry['flowLevel'])}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="heavy">Heavy</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Period Duration (days)
                </label>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={periodLen}
                  onChange={(e) => setPeriodLen(Number(e.target.value) || 5)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Cycle Length (days)
                </label>
                <input
                  type="number"
                  min={21}
                  max={45}
                  value={cycleLen}
                  onChange={(e) => setCycleLen(Number(e.target.value) || 28)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Symptoms</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SYMPTOM_OPTIONS.map((sym) => {
                  const active = symptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#065F46] text-white dark:bg-emerald-700'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy, cravings, or sleep notes"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4" />
              Save Cycle Log
            </button>
          </form>
        </section>

        {/* Cycle History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Logged Cycles</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Informational wellness log only — consult a gynecologist or physician for irregular cycles or clinical symptoms.
          </p>

          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {[...entries]
              .sort((a, b) => b.startDate.localeCompare(a.startDate))
              .map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Started {formatShortDate(entry.startDate)}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {entry.periodLengthDays}d period · {entry.cycleLengthDays}d cycle · {entry.flowLevel} flow
                      {entry.symptoms.length ? ` · ${entry.symptoms.join(', ')}` : ''}
                    </p>
                    {entry.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{entry.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    aria-label="Delete cycle entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
