import type { AppState, LoggedFood, WaterLog, WeightEntry, WorkoutLog } from '../types';
import { calculateRecommendedTargets, getTodayISO, offsetDateISO } from '../utils/calculations';
import { DEFAULT_WEEKLY_MEAL_PLANS } from './indianFoods';

export const STORAGE_KEY = 'drweightloss_state_v1';

export function createInitialAppState(): AppState {
  const today = getTodayISO();

  // Generate 29 past days + today for realistic Weekly & Monthly Analytics
  const foodLogs: LoggedFood[] = [];
  const workouts: WorkoutLog[] = [];
  const waterLogs: Record<string, WaterLog> = {};
  const weightHistory: WeightEntry[] = [];

  for (let i = 29; i >= 1; i--) {
    const date = offsetDateISO(today, -i);
    // Gradual healthy downward weight trend from 73.4 kg to 71.2 kg
    const trendWeight = Number((73.4 - ((29 - i) * 2.2) / 29 + Math.sin(i * 0.9) * 0.25).toFixed(1));
    weightHistory.push({ date, weightKg: trendWeight });

    // Historical summary meal logs so 7D and 30D charts have real data
    const dailyCal = 1620 + Math.round(Math.sin(i * 1.3) * 180);
    const protein = Math.round((dailyCal * 0.24) / 4);
    const carbs = Math.round((dailyCal * 0.49) / 4);
    const fat = Math.round((dailyCal * 0.27) / 9);

    foodLogs.push(
      {
        id: `seed-bf-${date}`,
        date,
        slot: 'breakfast',
        name: i % 2 === 0 ? 'Kanda Poha + Masala Chai' : 'Moong Dal Chilla (2 pcs)',
        servingLabel: '1 serving',
        multiplier: 1,
        calories: Math.round(dailyCal * 0.25),
        protein: Math.round(protein * 0.25),
        carbs: Math.round(carbs * 0.27),
        fat: Math.round(fat * 0.22),
        fiber: 5,
        source: 'database',
        timestamp: `${date}T08:30:00`,
      },
      {
        id: `seed-ln-${date}`,
        date,
        slot: 'lunch',
        name: i % 3 === 0 ? '2 Phulkas + Rajma + Curd' : '2 Phulkas + Yellow Dal Tadka + Bhindi',
        servingLabel: '1 thali',
        multiplier: 1,
        calories: Math.round(dailyCal * 0.4),
        protein: Math.round(protein * 0.4),
        carbs: Math.round(carbs * 0.42),
        fat: Math.round(fat * 0.38),
        fiber: 11,
        source: 'database',
        timestamp: `${date}T13:15:00`,
      },
      {
        id: `seed-dn-${date}`,
        date,
        slot: 'dinner',
        name: 'Paneer Bhurji + 1 Jowar Bhakri + Salad',
        servingLabel: '1 meal',
        multiplier: 1,
        calories: Math.round(dailyCal * 0.35),
        protein: Math.round(protein * 0.35),
        carbs: Math.round(carbs * 0.31),
        fat: Math.round(fat * 0.4),
        fiber: 7,
        source: 'database',
        timestamp: `${date}T20:10:00`,
      }
    );

    if (i % 2 === 0 || i % 3 === 0) {
      workouts.push({
        id: `seed-wk-${date}`,
        date,
        name: i % 2 === 0 ? 'Brisk Morning Walk' : 'Gym Compound Strength Training',
        category: i % 2 === 0 ? 'Cardio' : 'Strength',
        durationMin: i % 2 === 0 ? 40 : 45,
        caloriesBurned: i % 2 === 0 ? 215 : 290,
        sets: i % 2 === 0 ? undefined : 4,
        reps: i % 2 === 0 ? undefined : '10-12',
        timestamp: `${date}T07:15:00`,
      });
    }

    const ml = 2000 + ((i * 250) % 1000);
    waterLogs[date] = {
      date,
      amountMl: ml,
      entries: [{ id: `seed-w-${date}`, label: 'Daily hydration total', ml, time: '20:00' }],
    };
  }

  // Today's live entries so user sees an active day right away
  weightHistory.push({ date: today, weightKg: 71.2 });

  foodLogs.push(
    {
      id: `today-bf-1`,
      date: today,
      slot: 'breakfast',
      foodId: 'kanda-poha',
      name: 'Kanda Poha with Peanuts',
      servingLabel: '1 bowl (180g)',
      multiplier: 1,
      calories: 255,
      protein: 5.4,
      carbs: 42.0,
      fat: 7.2,
      fiber: 3.0,
      source: 'database',
      timestamp: `${today}T08:40:00`,
    },
    {
      id: `today-bf-2`,
      date: today,
      slot: 'breakfast',
      foodId: 'masala-chai-low-sugar',
      name: 'Masala Chai (Toned Milk, 1 tsp Sugar)',
      servingLabel: '1 cup (150ml)',
      multiplier: 1,
      calories: 78,
      protein: 2.6,
      carbs: 10.5,
      fat: 2.6,
      fiber: 0,
      source: 'database',
      timestamp: `${today}T08:45:00`,
    },
    {
      id: `today-ln-1`,
      date: today,
      slot: 'lunch',
      foodId: 'phulka-roti',
      name: 'Whole Wheat Phulka (No Ghee)',
      servingLabel: '2 medium phulkas',
      multiplier: 2,
      calories: 170,
      protein: 5.6,
      carbs: 35.0,
      fat: 1.0,
      fiber: 5.2,
      source: 'database',
      timestamp: `${today}T13:15:00`,
    },
    {
      id: `today-ln-2`,
      date: today,
      slot: 'lunch',
      foodId: 'yellow-dal-tadka',
      name: 'Yellow Toor Dal Tadka (Light Oil)',
      servingLabel: '1 katori (150g)',
      multiplier: 1,
      calories: 165,
      protein: 8.6,
      carbs: 22.0,
      fat: 4.6,
      fiber: 4.8,
      source: 'database',
      timestamp: `${today}T13:16:00`,
    },
    {
      id: `today-ln-3`,
      date: today,
      slot: 'lunch',
      foodId: 'palak-paneer',
      name: 'Palak Paneer (Home-style)',
      servingLabel: '1 katori (160g)',
      multiplier: 1,
      calories: 245,
      protein: 13.5,
      carbs: 9.0,
      fat: 17.0,
      fiber: 3.4,
      source: 'database',
      timestamp: `${today}T13:18:00`,
    }
  );

  waterLogs[today] = {
    date: today,
    amountMl: 1250,
    entries: [
      { id: 'tw-1', label: 'Warm Jeera Water', ml: 250, time: '07:05' },
      { id: 'tw-2', label: 'Morning Bottle', ml: 500, time: '10:30' },
      { id: 'tw-3', label: 'Post-Lunch Glass', ml: 250, time: '13:45' },
      { id: 'tw-4', label: 'Jeera Chaas / Water', ml: 250, time: '15:30' },
    ],
  };

  workouts.push({
    id: `today-wk-1`,
    date: today,
    name: 'Surya Namaskar & Vinyasa Flow',
    category: 'Yoga & Mobility',
    durationMin: 30,
    caloriesBurned: 142,
    notes: '12 rounds + 10 min Pranayama',
    timestamp: `${today}T07:20:00`,
  });

  const initialBody = {
    age: 29,
    gender: 'male' as const,
    heightCm: 174,
    currentWeightKg: 71.2,
    activityLevel: 'moderate' as const,
    goal: 'lose' as const,
  };
  const initialTargets = calculateRecommendedTargets(initialBody);

  return {
    profile: {
      name: '',
      ...initialBody,
      targetWeightKg: 66.0,
      dietPreference: 'vegetarian',
      regionPreference: 'balanced',
      dailyCalorieTarget: initialTargets.calories,
      proteinTargetG: initialTargets.protein,
      carbsTargetG: initialTargets.carbs,
      fatTargetG: initialTargets.fat,
      waterTargetMl: 3000,
      enableCycleTracking: false,
      autoCalculateTargets: true,
    },
    foodLogs,
    customFoods: [],
    recipes: [
      {
        id: 'recipe-home-moong-tadka',
        name: "Ghar ka Moong Dal Tadka",
        servings: 4,
        servingLabel: '1 katori (~150g)',
        cookingNote: 'Pressure cooked with 1 tsp desi ghee tadka, jeera, hing, and fresh tomato.',
        ingredients: [
          { foodId: 'ing-moong-dal', name: 'Yellow Moong Dal (Raw)', grams: 180, calories: 626, protein: 44.1, carbs: 107.8, fat: 2.2, fiber: 14.8 },
          { foodId: 'ing-tomato', name: 'Tomato (Raw)', grams: 100, calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2 },
          { foodId: 'ing-onion', name: 'Onion (Raw)', grams: 80, calories: 32, protein: 0.9, carbs: 7.4, fat: 0.1, fiber: 1.4 },
          { foodId: 'ing-desi-ghee', name: 'Pure Desi Ghee', grams: 10, calories: 90, protein: 0, carbs: 0, fat: 10, fiber: 0 },
        ],
        totalCalories: 766,
        totalProtein: 45.9,
        totalCarbs: 119.1,
        totalFat: 12.5,
        totalFiber: 17.4,
        createdAt: offsetDateISO(today, -5),
      },
    ],
    workouts,
    waterLogs,
    weightHistory,
    measurements: [
      {
        id: 'meas-1',
        date: offsetDateISO(today, -28),
        waistCm: 88.5,
        hipCm: 99.0,
        chestCm: 98.0,
        armCm: 33.5,
        thighCm: 56.0,
      },
      {
        id: 'meas-2',
        date: offsetDateISO(today, -14),
        waistCm: 86.8,
        hipCm: 98.0,
        chestCm: 97.5,
        armCm: 33.4,
        thighCm: 55.2,
      },
      {
        id: 'meas-3',
        date: today,
        waistCm: 85.2,
        hipCm: 97.2,
        chestCm: 97.0,
        armCm: 33.2,
        thighCm: 54.5,
      },
    ],
    cycleEntries: [
      {
        id: 'cycle-seed-1',
        startDate: offsetDateISO(today, -11),
        periodLengthDays: 5,
        cycleLengthDays: 28,
        symptoms: ['Mild fatigue'],
        flowLevel: 'moderate',
        notes: 'Regular cycle',
      },
    ],
    mealPlans: DEFAULT_WEEKLY_MEAL_PLANS,
    coachHistory: [
      {
        id: 'coach-welcome',
        role: 'model',
        text: "Namaste! I'm **Dr. AI Coach**, your personal Indian nutrition and wellness companion on Dr.WeightLoss.\n\nI can help you balance home-cooked roti/dal/rice portions, boost vegetarian or non-veg protein, plan Indian meals around your work schedule, or adapt healthy swaps for family dinners and festivals.\n\n*Wellness note: I provide nutrition and lifestyle coaching, not medical diagnosis or clinical treatment.*",
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialAppState();
    return {
      ...defaults,
      ...parsed,
      profile: { ...defaults.profile, ...(parsed.profile ?? {}) },
      mealPlans: { ...defaults.mealPlans, ...(parsed.mealPlans ?? {}) },
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
