import type { ActivityLevel, CycleEntry, GoalType, UserProfile } from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateISO(baseISO: string, deltaDays: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function calculateBMR(profile: Pick<UserProfile, 'age' | 'gender' | 'heightCm' | 'currentWeightKg'>): number {
  const base = 10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age;
  if (profile.gender === 'male') return Math.round(base + 5);
  if (profile.gender === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  'very-active': 1.9,
};

export function calculateRecommendedTargets(
  profile: Pick<UserProfile, 'age' | 'gender' | 'heightCm' | 'currentWeightKg' | 'activityLevel' | 'goal'>
): {
  bmr: number;
  tdee: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
} {
  const safeWeight = Math.max(30, Number(profile.currentWeightKg) || 65);
  const safeHeight = Math.max(100, Number(profile.heightCm) || 165);
  const safeAge = Math.max(14, Number(profile.age) || 28);

  const bmr = calculateBMR({
    age: safeAge,
    gender: profile.gender,
    heightCm: safeHeight,
    currentWeightKg: safeWeight,
  });
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[profile.activityLevel]);
  const deltaMap: Record<GoalType, number> = {
    lose: -450,
    maintain: 0,
    gain: 300,
  };
  const calories = Math.max(1200, Math.round((tdee + deltaMap[profile.goal]) / 10) * 10);

  // Body-weight-driven protein (g/kg) & healthy fat floor, bounded within balanced macro ranges
  const proteinPerKg = profile.goal === 'gain' ? 1.8 : profile.goal === 'lose' ? 1.6 : 1.4;
  const rawProteinG = Math.round(safeWeight * proteinPerKg);
  const minProteinG = Math.round((calories * 0.2) / 4);
  const maxProteinG = Math.round((calories * 0.35) / 4);
  const protein = Math.min(maxProteinG, Math.max(minProteinG, rawProteinG));

  const rawFatG = Math.round(safeWeight * 0.8);
  const minFatG = Math.round((calories * 0.22) / 9);
  const maxFatG = Math.round((calories * 0.32) / 9);
  const fat = Math.min(maxFatG, Math.max(minFatG, rawFatG));

  const carbs = Math.max(60, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { bmr, tdee, calories, protein, carbs, fat };
}

export function calculateBMI(weightKg: number, heightCm: number): { value: number; label: string } {
  const hM = heightCm / 100;
  if (hM <= 0) return { value: 0, label: 'Unknown' };
  const bmi = Number((weightKg / (hM * hM)).toFixed(1));
  // Using Asia-Pacific / Indian adult BMI thresholds alongside standard guidance
  if (bmi < 18.5) return { value: bmi, label: 'Underweight' };
  if (bmi < 23.0) return { value: bmi, label: 'Normal (Asian-Indian range)' };
  if (bmi < 25.0) return { value: bmi, label: 'Overweight Watch' };
  return { value: bmi, label: 'Elevated BMI' };
}

export interface CyclePhaseInfo {
  cycleDay: number;
  phase: 'Menstrual' | 'Follicular' | 'Ovulation' | 'Luteal';
  nextPeriodDate: string;
  daysUntilNext: number;
  nutritionTip: string;
  trainingTip: string;
}

export function getCyclePhaseInfo(entries: CycleEntry[], referenceISO: string): CyclePhaseInfo | null {
  if (!entries.length) return null;
  const sorted = [...entries].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const latest = sorted[0];
  const startMs = new Date(latest.startDate + 'T00:00:00').getTime();
  const refMs = new Date(referenceISO + 'T00:00:00').getTime();
  const diffDays = Math.floor((refMs - startMs) / (1000 * 60 * 60 * 24));
  const cycleLen = latest.cycleLengthDays || 28;
  const periodLen = latest.periodLengthDays || 5;
  const cycleDay = diffDays >= 0 ? (diffDays % cycleLen) + 1 : 1;

  const periodsPassed = diffDays >= 0 ? Math.floor(diffDays / cycleLen) + 1 : 0;
  const nextPeriodDate = offsetDateISO(latest.startDate, periodsPassed * cycleLen);
  const nextMs = new Date(nextPeriodDate + 'T00:00:00').getTime();
  const daysUntilNext = Math.max(0, Math.round((nextMs - refMs) / (1000 * 60 * 60 * 24)));

  if (cycleDay <= periodLen) {
    return {
      cycleDay,
      phase: 'Menstrual',
      nextPeriodDate,
      daysUntilNext,
      nutritionTip: 'Prioritize iron & vitamin C pairings: palak dal with lemon, soaked raisins, black chana, and warm ajwain/ginger water.',
      trainingTip: 'Favor gentle restorative yoga, pranayama, and light walking if cramps or fatigue are present.',
    };
  }
  if (cycleDay <= Math.round(cycleLen * 0.46)) {
    return {
      cycleDay,
      phase: 'Follicular',
      nextPeriodDate,
      daysUntilNext,
      nutritionTip: 'Energy often rises now — support lean recovery with paneer, sprouts, moong chilla, and fermented idli/curd.',
      trainingTip: 'Great window for progressive strength training, brisk cardio, and higher-tempo workouts.',
    };
  }
  if (cycleDay <= Math.round(cycleLen * 0.57)) {
    return {
      cycleDay,
      phase: 'Ovulation',
      nextPeriodDate,
      daysUntilNext,
      nutritionTip: 'Stay hydrated with chaas/coconut water and load up on high-fiber sabzis and antioxidants (amla, pomegranate).',
      trainingTip: 'Peak power window — focus on good form during compound lifts or dynamic sports like badminton.',
    };
  }
  return {
    cycleDay,
    phase: 'Luteal',
    nextPeriodDate,
    daysUntilNext,
    nutritionTip: 'Manage PMS cravings with magnesium-rich pumpkin seeds, roasted makhana, complex jowar/oats carbs, and steady protein.',
    trainingTip: 'Moderate intensity strength, steady-state walking, and sleep hygiene help offset late-luteal water retention.',
  };
}
