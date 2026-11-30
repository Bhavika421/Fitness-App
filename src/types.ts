export type ThemeMode = 'light' | 'dark';

export type TabId =
  | 'dashboard'
  | 'food'
  | 'recipes'
  | 'meal-plan'
  | 'workouts'
  | 'progress'
  | 'cycle'
  | 'coach'
  | 'settings';

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type DietPreference = 'vegetarian' | 'eggetarian' | 'non-veg' | 'vegan' | 'jain';

export type RegionPreference = 'balanced' | 'north-indian' | 'south-indian' | 'west-indian' | 'east-indian';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very-active';

export interface UserProfile {
  name: string;
  age: number;
  gender: 'female' | 'male' | 'other';
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  dietPreference: DietPreference;
  regionPreference: RegionPreference;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
  enableCycleTracking: boolean;
  autoCalculateTargets?: boolean;
}

export type FoodCategory =
  | 'Roti & Rice'
  | 'Dal & Sabzi'
  | 'Breakfast & Tiffin'
  | 'Protein & Dairy'
  | 'Snacks & Chai'
  | 'Sweets & Street'
  | 'Ingredients'
  | 'Custom';

export interface FoodItem {
  id: string;
  name: string;
  regionalName?: string;
  category: FoodCategory;
  servingLabel: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  isVegetarian: boolean;
  isCustom?: boolean;
}

export interface LoggedFood {
  id: string;
  date: string; // YYYY-MM-DD
  slot: MealSlot;
  foodId?: string;
  name: string;
  servingLabel: string;
  multiplier: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  source: 'database' | 'ai-scan' | 'recipe' | 'custom' | 'meal-plan';
  timestamp: string;
}

export interface RecipeIngredient {
  foodId: string;
  name: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface CustomRecipe {
  id: string;
  name: string;
  servings: number;
  servingLabel: string;
  cookingNote: string;
  ingredients: RecipeIngredient[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  createdAt: string;
}

export interface WorkoutLog {
  id: string;
  date: string;
  name: string;
  category: 'Strength' | 'Cardio' | 'Yoga & Mobility' | 'Sports & Steps';
  durationMin: number;
  caloriesBurned: number;
  sets?: number;
  reps?: string;
  weightKg?: number;
  notes?: string;
  timestamp: string;
}

export interface WaterLog {
  date: string;
  amountMl: number;
  entries: Array<{ id: string; label: string; ml: number; time: string }>;
}

export interface WeightEntry {
  date: string;
  weightKg: number;
}

export interface BodyMeasurement {
  id: string;
  date: string;
  waistCm: number;
  hipCm: number;
  chestCm: number;
  armCm: number;
  thighCm: number;
}

export interface CycleEntry {
  id: string;
  startDate: string; // YYYY-MM-DD
  periodLengthDays: number;
  cycleLengthDays: number;
  symptoms: string[];
  flowLevel: 'light' | 'moderate' | 'heavy';
  notes?: string;
}

export interface PlannedMealItem {
  slot: string;
  dishName: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  prepTip?: string;
}

export interface DayMealPlan {
  day: string;
  planTitle: string;
  coachNote: string;
  meals: PlannedMealItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface AppState {
  profile: UserProfile;
  foodLogs: LoggedFood[];
  customFoods: FoodItem[];
  recipes: CustomRecipe[];
  workouts: WorkoutLog[];
  waterLogs: Record<string, WaterLog>;
  weightHistory: WeightEntry[];
  measurements: BodyMeasurement[];
  cycleEntries: CycleEntry[];
  mealPlans: Record<string, DayMealPlan>; // key: Mon..Sun or AI Custom
  coachHistory: ChatMessage[];
}
