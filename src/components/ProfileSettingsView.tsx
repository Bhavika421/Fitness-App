import React, { useState } from 'react';
import { Calculator, Download, Moon, RotateCcw, ShieldCheck, Sun, Upload } from 'lucide-react';
import type { ActivityLevel, AppState, DietPreference, GoalType, RegionPreference, ThemeMode, UserProfile } from '../types';
import { calculateRecommendedTargets } from '../utils/calculations';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileSettingsViewProps {
  profile: UserProfile;
  theme: ThemeMode;
  fullState: AppState;
  onUpdateProfile: (profile: UserProfile) => void;
  onToggleTheme: (mode: ThemeMode) => void;
  onImportState: (state: AppState) => void;
  onResetState: () => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  profile,
  theme,
  fullState,
  onUpdateProfile,
  onToggleTheme,
  onImportState,
  onResetState,
}) => {
  const [form, setForm] = useState<UserProfile>({
    ...profile,
    autoCalculateTargets: profile.autoCalculateTargets ?? true,
  });
  const [savedNotice, setSavedNotice] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const recommended = calculateRecommendedTargets(form);

  const updateBodyField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (next.autoCalculateTargets !== false) {
        const calc = calculateRecommendedTargets(next);
        return {
          ...next,
          dailyCalorieTarget: calc.calories,
          proteinTargetG: calc.protein,
          carbsTargetG: calc.carbs,
          fatTargetG: calc.fat,
        };
      }
      return next;
    });
  };

  const applyRecommended = () => {
    setForm((prev) => {
      const calc = calculateRecommendedTargets(prev);
      return {
        ...prev,
        autoCalculateTargets: true,
        dailyCalorieTarget: calc.calories,
        proteinTargetG: calc.protein,
        carbsTargetG: calc.carbs,
        fatTargetG: calc.fat,
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(form);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `drweightloss-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (!parsed.profile || !Array.isArray(parsed.foodLogs)) {
          throw new Error('Invalid Dr.WeightLoss backup file.');
        }
        onImportState(parsed);
        setForm(parsed.profile);
        setImportError(null);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Could not import JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile, Nutrition Targets &amp; Preferences
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Personalize your BMR/TDEE targets, Indian dietary style, theme, optional cycle module, and data backups.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile & Targets Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Personal Body &amp; Lifestyle Profile
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your name"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Age</label>
              <input
                type="number"
                min={14}
                max={100}
                value={form.age}
                onChange={(e) => updateBodyField('age', Number(e.target.value) || 25)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => updateBodyField('gender', e.target.value as UserProfile['gender'])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Height (cm)</label>
              <input
                type="number"
                min={120}
                max={220}
                value={form.heightCm}
                onChange={(e) => updateBodyField('heightCm', Number(e.target.value) || 170)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.currentWeightKg}
                onChange={(e) => updateBodyField('currentWeightKg', Number(e.target.value) || 70)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.targetWeightKg}
                onChange={(e) => setForm({ ...form, targetWeightKg: Number(e.target.value) || 65 })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Goal</label>
              <select
                value={form.goal}
                onChange={(e) => updateBodyField('goal', e.target.value as GoalType)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="lose">Fat Loss</option>
                <option value="maintain">Maintain</option>
                <option value="gain">Lean Muscle Gain</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Activity Level</label>
              <select
                value={form.activityLevel}
                onChange={(e) => updateBodyField('activityLevel', e.target.value as ActivityLevel)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="sedentary">Desk Job (Sedentary)</option>
                <option value="light">Lightly Active</option>
                <option value="moderate">Moderate (3-4x/wk)</option>
                <option value="active">Active (5-6x/wk)</option>
                <option value="very-active">Athlete / Very Active</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Diet Style</label>
              <select
                value={form.dietPreference}
                onChange={(e) => setForm({ ...form, dietPreference: e.target.value as DietPreference })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non-veg">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="jain">Jain / Satvik</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Indian Region</label>
              <select
                value={form.regionPreference}
                onChange={(e) => setForm({ ...form, regionPreference: e.target.value as RegionPreference })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="balanced">Pan-Indian Balanced</option>
                <option value="north-indian">North Indian</option>
                <option value="south-indian">South Indian</option>
                <option value="west-indian">West Indian</option>
                <option value="east-indian">East Indian</option>
              </select>
            </div>
          </div>

          {/* Recommended BMR/TDEE helper */}
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs tabular-nums text-emerald-900 dark:text-emerald-200">
                BMR: <strong className="font-mono">{recommended.bmr} kcal</strong> · TDEE:{' '}
                <strong className="font-mono">{recommended.tdee} kcal</strong> · Calculated Target:{' '}
                <strong className="font-mono">{recommended.calories} kcal</strong> · Protein{' '}
                <strong className="font-mono">{recommended.protein}g</strong> · Fats{' '}
                <strong className="font-mono">{recommended.fat}g</strong> · Carbs{' '}
                <strong className="font-mono">{recommended.carbs}g</strong>
              </div>
              <button
                type="button"
                onClick={applyRecommended}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#065F46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
              >
                <Calculator className="h-3.5 w-3.5" />
                Recalculate
              </button>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <input
                type="checkbox"
                checked={form.autoCalculateTargets !== false}
                onChange={(e) => {
                  const checked = e.target.checked;
                  if (checked) {
                    applyRecommended();
                  } else {
                    setForm({ ...form, autoCalculateTargets: false });
                  }
                }}
                className="h-4 w-4 rounded border-emerald-400 text-emerald-600"
              />
              Auto-calculate calories, protein, fats &amp; carbs when height, weight, or age changes
            </label>
          </div>

          {/* Daily Macro & Water Targets */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Calories (kcal)</label>
              <input
                type="number"
                value={form.dailyCalorieTarget}
                onChange={(e) =>
                  setForm({ ...form, autoCalculateTargets: false, dailyCalorieTarget: Number(e.target.value) || 1500 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Protein (g)</label>
              <input
                type="number"
                value={form.proteinTargetG}
                onChange={(e) =>
                  setForm({ ...form, autoCalculateTargets: false, proteinTargetG: Number(e.target.value) || 80 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Carbs (g)</label>
              <input
                type="number"
                value={form.carbsTargetG}
                onChange={(e) =>
                  setForm({ ...form, autoCalculateTargets: false, carbsTargetG: Number(e.target.value) || 180 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Fat (g)</label>
              <input
                type="number"
                value={form.fatTargetG}
                onChange={(e) =>
                  setForm({ ...form, autoCalculateTargets: false, fatTargetG: Number(e.target.value) || 50 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Water (ml)</label>
              <input
                type="number"
                step="250"
                value={form.waterTargetMl}
                onChange={(e) => setForm({ ...form, waterTargetMl: Number(e.target.value) || 2500 })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.enableCycleTracking}
                onChange={(e) => setForm({ ...form, enableCycleTracking: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Enable optional menstrual cycle tracking module
            </label>

            <button
              type="submit"
              className="min-h-[42px] whitespace-nowrap rounded-xl bg-[#10B981] px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              {savedNotice ? 'Preferences Saved' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Appearance, PWA & Backup Panel */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Appearance &amp; App Install
            </h3>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-300">Color Theme</span>
              <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => onToggleTheme('light')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    theme === 'light'
                      ? 'bg-[#10B981] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTheme('dark')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    theme === 'dark'
                      ? 'bg-[#10B981] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Install Dr.WeightLoss</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Offline-ready mobile &amp; desktop PWA</p>
              </div>
              <PWAInstallButton compact />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Backup &amp; Data</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Your logs are stored privately on this device. Export JSON anytime to back up or transfer.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={handleExportJSON}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                Export Data Backup (JSON)
              </button>

              <label className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                <Upload className="h-4 w-4" />
                Restore from Backup
                <input type="file" accept="application/json" onChange={handleImportJSON} className="hidden" />
              </label>

              {importError && (
                <p className="text-xs text-red-600 dark:text-red-400">{importError}</p>
              )}

              <button
                type="button"
                onClick={onResetState}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">Wellness Disclaimer:</strong> Dr.WeightLoss is a wellness and nutrition tracking application, not a licensed medical practitioner or a substitute for professional medical advice, diagnosis, or treatment.
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
