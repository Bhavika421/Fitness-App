import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { FoodCategory, FoodItem, LoggedFood, MealSlot } from '../types';

interface RecognizedFoodItem {
  name: string;
  regionalNote?: string;
  servingLabel: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  isVegetarian: boolean;
  healthierSwapTip?: string;
}

interface RecognitionResult {
  mealSummary: string;
  confidenceNote: string;
  items: RecognizedFoodItem[];
}

interface FoodScannerAndDBViewProps {
  selectedDate: string;
  defaultSlot: MealSlot;
  allFoods: FoodItem[];
  onLogFood: (entry: Omit<LoggedFood, 'id' | 'timestamp'>) => void;
  onSaveCustomFood: (food: FoodItem) => void;
}

const CATEGORIES: Array<'All' | FoodCategory> = [
  'All',
  'Roti & Rice',
  'Dal & Sabzi',
  'Breakfast & Tiffin',
  'Protein & Dairy',
  'Snacks & Chai',
  'Sweets & Street',
  'Custom',
];

const SAMPLE_MEALS = [
  {
    id: 'thali',
    title: 'Home-Cooked Thali',
    subtitle: '2 Phulkas, Dal Tadka, Palak Paneer, Salad, Curd',
    src: '/src/assets/images/sample_indian_thali_1796024967754.jpg',
  },
  {
    id: 'idli',
    title: 'South Indian Idli Sambar',
    subtitle: '3 Steamed Idlis, Vegetable Sambar, Coconut Chutney',
    src: '/src/assets/images/sample_idli_sambar_1796024967587.jpg',
  },
  {
    id: 'poha',
    title: 'Kanda Poha & Chai',
    subtitle: 'Poha with Peanuts, Pomegranate & Masala Chai',
    src: '/src/assets/images/sample_poha_breakfast_1796024968300.jpg',
  },
];

export const FoodScannerAndDBView: React.FC<FoodScannerAndDBViewProps> = ({
  selectedDate,
  defaultSlot,
  allFoods,
  onLogFood,
  onSaveCustomFood,
}) => {
  const [activeSlot, setActiveSlot] = useState<MealSlot>(defaultSlot);
  const [subTab, setSubTab] = useState<'scanner' | 'database'>('scanner');

  // Scanner state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [mealDescription, setMealDescription] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<RecognitionResult | null>(null);
  const [loggedIndices, setLoggedIndices] = useState<Record<number, boolean>>({});

  // Database state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | FoodCategory>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [multipliers, setMultipliers] = useState<Record<string, number>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl);
      setScanError(null);
    };
    reader.readAsDataURL(file);
  };

  const loadSampleMeal = async (sample: (typeof SAMPLE_MEALS)[number]) => {
    setScanError(null);
    setScanResult(null);
    setLoggedIndices({});
    setPreviewUrl(sample.src);
    setMealDescription(sample.subtitle);
    try {
      const res = await fetch(sample.src);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        setImageBase64(String(reader.result));
        setImageMime(blob.type || 'image/jpeg');
      };
      reader.readAsDataURL(blob);
    } catch {
      setImageBase64(null);
    }
  };

  const runRecognition = async () => {
    if (!imageBase64 && !mealDescription.trim()) {
      setScanError('Upload a meal photo, select a sample thali, or type what you ate.');
      return;
    }
    setScanning(true);
    setScanError(null);
    setScanResult(null);
    setLoggedIndices({});
    try {
      const res = await fetch('/api/ai/recognize-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageBase64 ?? undefined,
          mimeType: imageMime,
          description: mealDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze this meal.');
      }
      setScanResult(data as RecognitionResult);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to analyze meal right now.');
    } finally {
      setScanning(false);
    }
  };

  const handleLogRecognizedItem = (item: RecognizedFoodItem, index: number) => {
    onLogFood({
      date: selectedDate,
      slot: activeSlot,
      name: item.name,
      servingLabel: item.servingLabel,
      multiplier: 1,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      fiber: item.fiber,
      source: 'ai-scan',
    });
    setLoggedIndices((prev) => ({ ...prev, [index]: true }));
  };

  const handleLogAllRecognized = () => {
    if (!scanResult) return;
    scanResult.items.forEach((item, idx) => {
      if (!loggedIndices[idx]) {
        handleLogRecognizedItem(item, idx);
      }
    });
  };

  const handleSaveScanItemToLibrary = (item: RecognizedFoodItem) => {
    onSaveCustomFood({
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      regionalName: item.regionalNote,
      category: 'Custom',
      servingLabel: item.servingLabel,
      grams: item.grams || 100,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      fiber: item.fiber,
      isVegetarian: item.isVegetarian,
      isCustom: true,
    });
  };

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allFoods
      .filter((f) => f.category !== 'Ingredients')
      .filter((f) => (selectedCategory === 'All' ? true : f.category === selectedCategory))
      .filter((f) => (vegOnly ? f.isVegetarian : true))
      .filter((f) =>
        !q
          ? true
          : f.name.toLowerCase().includes(q) ||
            (f.regionalName?.toLowerCase().includes(q) ?? false) ||
            f.category.toLowerCase().includes(q)
      );
  }, [allFoods, searchQuery, selectedCategory, vegOnly]);

  const handleLogDatabaseFood = (food: FoodItem) => {
    const mult = multipliers[food.id] ?? 1;
    onLogFood({
      date: selectedDate,
      slot: activeSlot,
      foodId: food.id,
      name: food.name,
      servingLabel: mult === 1 ? food.servingLabel : `${mult}× ${food.servingLabel}`,
      multiplier: mult,
      calories: Math.round(food.calories * mult),
      protein: Number((food.protein * mult).toFixed(1)),
      carbs: Number((food.carbs * mult).toFixed(1)),
      fat: Number((food.fat * mult).toFixed(1)),
      fiber: Number((food.fiber * mult).toFixed(1)),
      source: food.isCustom ? 'custom' : 'database',
    });
    setJustAddedId(food.id);
    window.setTimeout(() => setJustAddedId(null), 1300);
  };

  return (
    <div className="space-y-6">
      {/* Header & Meal Slot Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Food Scanner &amp; Indian Database
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Analyze home-cooked Indian thalis via photo/text or browse 75+ ICMR-aligned foods.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="meal-slot-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Logging to:
          </label>
          <select
            id="meal-slot-select"
            value={activeSlot}
            onChange={(e) => setActiveSlot(e.target.value as MealSlot)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="snack">Evening Chai / Snacks</option>
            <option value="dinner">Dinner</option>
          </select>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setSubTab('scanner')}
          className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            subTab === 'scanner'
              ? 'bg-[#10B981] text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          <Camera className="h-4 w-4" />
          AI Food Recognition
        </button>
        <button
          type="button"
          onClick={() => setSubTab('database')}
          className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            subTab === 'database'
              ? 'bg-[#10B981] text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          <Search className="h-4 w-4" />
          Indian Food Database
        </button>
      </div>

      {subTab === 'scanner' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Input Panel */}
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Snap or Describe Your Plate
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Supports Indian katoris, rotis, thalis, tiffin plates, and Hinglish descriptions.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                <img
                  src={previewUrl}
                  alt="Meal preview for AI recognition"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Photo ready for analysis
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewUrl(null);
                      setImageBase64(null);
                    }}
                    className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                  >
                    Clear photo
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-emerald-500 hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-emerald-500"
              >
                <Upload className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                <span className="mt-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Upload or Capture Meal Photo
                </span>
                <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  JPG, PNG, or phone camera
                </span>
              </button>
            )}

            {/* Sample Indian Meals */}
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Or test with a sample Indian meal:
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SAMPLE_MEALS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => loadSampleMeal(sample)}
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left transition-colors hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-700">
                      <img
                        src={sample.src}
                        alt={sample.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <p className="truncate px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {sample.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="meal-desc"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Describe meal or add portion notes (optional)
              </label>
              <textarea
                id="meal-desc"
                rows={3}
                value={mealDescription}
                onChange={(e) => setMealDescription(e.target.value)}
                placeholder="e.g., 2 medium phulkas with little ghee, 1 katori rajma, cucumber salad, 1 glass chaas"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {scanError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                {scanError}
              </div>
            )}

            <button
              type="button"
              onClick={runRecognition}
              disabled={scanning}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60"
            >
              {scanning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Indian portions &amp; macros...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Meal Nutrition
                </>
              )}
            </button>
          </section>

          {/* Recognition Output Panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            {!scanResult && !scanning && (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  AI Plate Breakdown Appears Here
                </h3>
                <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
                  Upload a photo or describe your meal in natural Indian English to see per-item calories, katori portions, macros, and smart swaps.
                </p>
              </div>
            )}

            {scanning && (
              <div className="space-y-4">
                <div className="h-6 w-2/3 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-4 w-1/2 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="space-y-3 pt-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                  ))}
                </div>
              </div>
            )}

            {scanResult && !scanning && (
              <div className="space-y-5">
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {scanResult.mealSummary}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {scanResult.confidenceNote}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogAllRecognized}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Log Entire Meal
                  </button>
                </div>

                {/* Totals Row */}
                {(() => {
                  const sum = scanResult.items.reduce(
                    (acc, it) => ({
                      cal: acc.cal + it.calories,
                      p: acc.p + it.protein,
                      c: acc.c + it.carbs,
                      f: acc.f + it.fat,
                    }),
                    { cal: 0, p: 0, c: 0, f: 0 }
                  );
                  return (
                    <div className="grid grid-cols-4 gap-3 rounded-xl bg-slate-50 p-3.5 text-center dark:bg-slate-800/70">
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Calories</p>
                        <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                          {Math.round(sum.cal)} kcal
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Protein</p>
                        <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {sum.p.toFixed(1)}g
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Carbs</p>
                        <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                          {sum.c.toFixed(1)}g
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Fat</p>
                        <p className="font-mono text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
                          {sum.f.toFixed(1)}g
                        </p>
                      </div>
                    </div>
                  );
                })()}

                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {scanResult.items.map((item, idx) => (
                    <li key={`${item.name}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                              {item.name}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              · {item.isVegetarian ? 'Veg' : 'Non-Veg'}
                            </span>
                          </div>
                          <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {item.servingLabel} ({item.grams}g) ·{' '}
                            <strong className="font-mono text-slate-800 dark:text-slate-200">{Math.round(item.calories)} kcal</strong>{' '}
                            · P {item.protein.toFixed(1)}g · C {item.carbs.toFixed(1)}g · F {item.fat.toFixed(1)}g · Fiber {item.fiber.toFixed(1)}g
                          </p>
                          {item.healthierSwapTip && (
                            <p className="text-xs text-emerald-700 dark:text-emerald-400">
                              Coach tip: {item.healthierSwapTip}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSaveScanItemToLibrary(item)}
                            className="min-h-[36px] whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLogRecognizedItem(item, idx)}
                            disabled={!!loggedIndices[idx]}
                            className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:bg-emerald-800"
                          >
                            {loggedIndices[idx] ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Logged
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                Add
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Comprehensive Indian Food Database */
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dal, roti, idli, poha, paneer, chaas..."
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Vegetarian only
            </label>
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#065F46] text-white dark:bg-emerald-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Food Table / List */}
          <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredFoods.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No matching Indian foods found. Try searching another dish or create a custom food in Recipes &amp; Library.
              </p>
            ) : (
              filteredFoods.map((food) => {
                const mult = multipliers[food.id] ?? 1;
                const kcal = Math.round(food.calories * mult);
                const p = (food.protein * mult).toFixed(1);
                const c = (food.carbs * mult).toFixed(1);
                const f = (food.fat * mult).toFixed(1);
                const isAdded = justAddedId === food.id;

                return (
                  <div
                    key={food.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {food.name}
                        </p>
                        {food.regionalName && (
                          <span className="hidden truncate text-xs text-slate-400 sm:inline">
                            · {food.regionalName}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {food.category} · {food.servingLabel} · P {p}g · C {c}g · F {f}g · {food.isVegetarian ? 'Veg' : 'Non-Veg'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <select
                        aria-label={`Portion multiplier for ${food.name}`}
                        value={mult}
                        onChange={(e) =>
                          setMultipliers((prev) => ({
                            ...prev,
                            [food.id]: Number(e.target.value),
                          }))
                        }
                        className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <option value={0.5}>0.5×</option>
                        <option value={1}>1×</option>
                        <option value={1.5}>1.5×</option>
                        <option value={2}>2×</option>
                        <option value={3}>3×</option>
                      </select>

                      <span className="w-20 text-right font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {kcal} kcal
                      </span>

                      <button
                        type="button"
                        onClick={() => handleLogDatabaseFood(food)}
                        className="inline-flex min-h-[38px] min-w-[78px] items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Log
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}
    </div>
  );
};
