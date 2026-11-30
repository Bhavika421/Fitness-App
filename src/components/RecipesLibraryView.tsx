import React, { useMemo, useState } from 'react';
import { BookOpen, Calculator, Check, Plus, Trash2 } from 'lucide-react';
import type { CustomRecipe, FoodItem, LoggedFood, MealSlot, RecipeIngredient } from '../types';

interface RecipesLibraryViewProps {
  selectedDate: string;
  allFoods: FoodItem[];
  customFoods: FoodItem[];
  recipes: CustomRecipe[];
  onSaveRecipe: (recipe: CustomRecipe) => void;
  onDeleteRecipe: (id: string) => void;
  onSaveCustomFood: (food: FoodItem) => void;
  onDeleteCustomFood: (id: string) => void;
  onLogFood: (entry: Omit<LoggedFood, 'id' | 'timestamp'>) => void;
}

export const RecipesLibraryView: React.FC<RecipesLibraryViewProps> = ({
  selectedDate,
  allFoods,
  customFoods,
  recipes,
  onSaveRecipe,
  onDeleteRecipe,
  onSaveCustomFood,
  onDeleteCustomFood,
  onLogFood,
}) => {
  const [logSlot, setLogSlot] = useState<MealSlot>('lunch');
  const [loggedId, setLoggedId] = useState<string | null>(null);

  // Homemade Recipe Builder state
  const [recipeName, setRecipeName] = useState('');
  const [servings, setServings] = useState(4);
  const [servingLabel, setServingLabel] = useState('1 katori (~150g)');
  const [cookingNote, setCookingNote] = useState('');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [selectedIngredientId, setSelectedIngredientId] = useState('ing-toor-dal');
  const [ingredientGrams, setIngredientGrams] = useState(150);

  // Personal Custom Food quick creator
  const [customName, setCustomName] = useState('');
  const [customServing, setCustomServing] = useState('1 serving');
  const [customCalories, setCustomCalories] = useState(180);
  const [customProtein, setCustomProtein] = useState(8);
  const [customCarbs, setCustomCarbs] = useState(22);
  const [customFat, setCustomFat] = useState(6);
  const [customFiber, setCustomFiber] = useState(3);
  const [customVeg, setCustomVeg] = useState(true);

  const ingredientCatalog = useMemo(
    () => allFoods.filter((f) => f.category === 'Ingredients' || f.category === 'Dal & Sabzi' || f.category === 'Protein & Dairy'),
    [allFoods]
  );

  const handleAddIngredient = () => {
    const base = allFoods.find((f) => f.id === selectedIngredientId);
    if (!base || ingredientGrams <= 0) return;
    const ratio = ingredientGrams / Math.max(1, base.grams);
    setIngredients((prev) => [
      ...prev,
      {
        foodId: base.id,
        name: base.name,
        grams: ingredientGrams,
        calories: Math.round(base.calories * ratio),
        protein: Number((base.protein * ratio).toFixed(1)),
        carbs: Number((base.carbs * ratio).toFixed(1)),
        fat: Number((base.fat * ratio).toFixed(1)),
        fiber: Number((base.fiber * ratio).toFixed(1)),
      },
    ]);
  };

  const recipeTotals = useMemo(
    () =>
      ingredients.reduce(
        (acc, item) => ({
          calories: acc.calories + item.calories,
          protein: acc.protein + item.protein,
          carbs: acc.carbs + item.carbs,
          fat: acc.fat + item.fat,
          fiber: acc.fiber + item.fiber,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      ),
    [ingredients]
  );

  const perServing = {
    calories: Math.round(recipeTotals.calories / Math.max(1, servings)),
    protein: Number((recipeTotals.protein / Math.max(1, servings)).toFixed(1)),
    carbs: Number((recipeTotals.carbs / Math.max(1, servings)).toFixed(1)),
    fat: Number((recipeTotals.fat / Math.max(1, servings)).toFixed(1)),
    fiber: Number((recipeTotals.fiber / Math.max(1, servings)).toFixed(1)),
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeName.trim() || ingredients.length === 0) return;
    const newRecipe: CustomRecipe = {
      id: `recipe-${Date.now()}`,
      name: recipeName.trim(),
      servings: Math.max(1, servings),
      servingLabel: servingLabel.trim() || '1 serving',
      cookingNote: cookingNote.trim() || 'Homemade recipe',
      ingredients,
      totalCalories: Math.round(recipeTotals.calories),
      totalProtein: Number(recipeTotals.protein.toFixed(1)),
      totalCarbs: Number(recipeTotals.carbs.toFixed(1)),
      totalFat: Number(recipeTotals.fat.toFixed(1)),
      totalFiber: Number(recipeTotals.fiber.toFixed(1)),
      createdAt: selectedDate,
    };
    onSaveRecipe(newRecipe);
    setRecipeName('');
    setCookingNote('');
    setIngredients([]);
  };

  const handleSaveCustomFoodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onSaveCustomFood({
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      category: 'Custom',
      servingLabel: customServing.trim() || '1 serving',
      grams: 100,
      calories: Number(customCalories) || 0,
      protein: Number(customProtein) || 0,
      carbs: Number(customCarbs) || 0,
      fat: Number(customFat) || 0,
      fiber: Number(customFiber) || 0,
      isVegetarian: customVeg,
      isCustom: true,
    });
    setCustomName('');
  };

  const handleLogRecipe = (recipe: CustomRecipe) => {
    const s = Math.max(1, recipe.servings);
    onLogFood({
      date: selectedDate,
      slot: logSlot,
      name: recipe.name,
      servingLabel: recipe.servingLabel,
      multiplier: 1,
      calories: Math.round(recipe.totalCalories / s),
      protein: Number((recipe.totalProtein / s).toFixed(1)),
      carbs: Number((recipe.totalCarbs / s).toFixed(1)),
      fat: Number((recipe.totalFat / s).toFixed(1)),
      fiber: Number((recipe.totalFiber / s).toFixed(1)),
      source: 'recipe',
    });
    setLoggedId(recipe.id);
    window.setTimeout(() => setLoggedId(null), 1300);
  };

  const handleLogCustomFood = (food: FoodItem) => {
    onLogFood({
      date: selectedDate,
      slot: logSlot,
      foodId: food.id,
      name: food.name,
      servingLabel: food.servingLabel,
      multiplier: 1,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber,
      source: 'custom',
    });
    setLoggedId(food.id);
    window.setTimeout(() => setLoggedId(null), 1300);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Homemade Recipe Calculator &amp; Personal Library
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Compute exact per-katori nutrition for home recipes including oil/ghee, and manage your saved foods.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Quick-log to:</span>
          <select
            value={logSlot}
            onChange={(e) => setLogSlot(e.target.value as MealSlot)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="snack">Evening Chai / Snacks</option>
            <option value="dinner">Dinner</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Homemade Recipe Calculator */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Homemade Recipe Nutrition Calculator
            </h3>
          </div>

          <form onSubmit={handleSaveRecipe} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Recipe Name
                </label>
                <input
                  type="text"
                  required
                  value={recipeName}
                  onChange={(e) => setRecipeName(e.target.value)}
                  placeholder="e.g., Ghar ka Rajma Masala"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Total Servings
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value) || 1)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Serving Size Label
                </label>
                <input
                  type="text"
                  value={servingLabel}
                  onChange={(e) => setServingLabel(e.target.value)}
                  placeholder="1 katori (~150g)"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Tadka / Cooking Note
                </label>
                <input
                  type="text"
                  value={cookingNote}
                  onChange={(e) => setCookingNote(e.target.value)}
                  placeholder="1 tbsp mustard oil, pressure cooked"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {/* Add Ingredient Row */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Add Ingredient (raw weight or oil/ghee)
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <select
                  value={selectedIngredientId}
                  onChange={(e) => setSelectedIngredientId(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {ingredientCatalog.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.calories} kcal / {item.grams}g)
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={ingredientGrams}
                    onChange={(e) => setIngredientGrams(Number(e.target.value) || 0)}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">g</span>
                  <button
                    type="button"
                    onClick={handleAddIngredient}
                    className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
                  >
                    + Ingredient
                  </button>
                </div>
              </div>

              {ingredients.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">
                  {ingredients.map((ing, i) => (
                    <li key={`${ing.foodId}-${i}`} className="flex items-center justify-between py-2 text-xs">
                      <span className="text-slate-800 dark:text-slate-200">
                        {ing.name} · <span className="font-mono tabular-nums">{ing.grams}g</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {ing.calories} kcal · P {ing.protein}g
                        </span>
                        <button
                          type="button"
                          onClick={() => setIngredients((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-slate-400 hover:text-red-500"
                          aria-label="Remove ingredient"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Live Per-Serving Preview */}
            <div className="grid grid-cols-5 gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Per Serving</p>
                <p className="font-mono text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                  {perServing.calories} kcal
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Protein</p>
                <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {perServing.protein}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Carbs</p>
                <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {perServing.carbs}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Fat</p>
                <p className="font-mono text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {perServing.fat}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Fiber</p>
                <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {perServing.fiber}g
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={!recipeName.trim() || ingredients.length === 0}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Save Recipe to Personal Library
            </button>
          </form>
        </section>

        {/* Quick Custom Food Entry */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Add Custom Food Item
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Save packaged Indian snacks, tiffin meals, or family favorites directly to your personal library.
          </p>

          <form onSubmit={handleSaveCustomFoodSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Food Name</label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g., Sattu Protein Sharbat"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Serving</label>
                <input
                  type="text"
                  value={customServing}
                  onChange={(e) => setCustomServing(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Calories (kcal)</label>
                <input
                  type="number"
                  min={0}
                  value={customCalories}
                  onChange={(e) => setCustomCalories(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Protein (g)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={customProtein}
                  onChange={(e) => setCustomProtein(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Carbs (g)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Fat (g)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={customFat}
                  onChange={(e) => setCustomFat(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Fiber (g)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={customFiber}
                  onChange={(e) => setCustomFiber(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={customVeg}
                onChange={(e) => setCustomVeg(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Vegetarian item
            </label>

            <button
              type="submit"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#065F46] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Add to Personal Library
            </button>
          </form>
        </section>
      </div>

      {/* Personal Saved Recipes & Custom Foods Library */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Your Saved Recipes &amp; Custom Foods
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {recipes.length} homemade recipes · {customFoods.length} custom foods
        </p>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {recipes.map((r) => {
            const s = Math.max(1, r.servings);
            return (
              <div key={r.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.name}</p>
                  <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Homemade Recipe · {r.servings} servings ({r.servingLabel}) ·{' '}
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {Math.round(r.totalCalories / s)} kcal/serving
                    </strong>{' '}
                    · P {(r.totalProtein / s).toFixed(1)}g · C {(r.totalCarbs / s).toFixed(1)}g · F {(r.totalFat / s).toFixed(1)}g
                  </p>
                  {r.cookingNote && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{r.cookingNote}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLogRecipe(r)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                  >
                    {loggedId === r.id ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {loggedId === r.id ? 'Logged' : 'Log Serving'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecipe(r.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    aria-label={`Delete recipe ${r.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {customFoods.map((food) => (
            <div key={food.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{food.name}</p>
                <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  Custom Food · {food.servingLabel} ·{' '}
                  <strong className="font-mono text-slate-800 dark:text-slate-200">{food.calories} kcal</strong>{' '}
                  · P {food.protein}g · C {food.carbs}g · F {food.fat}g
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleLogCustomFood(food)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                >
                  {loggedId === food.id ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {loggedId === food.id ? 'Logged' : 'Log Item'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomFood(food.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  aria-label={`Delete ${food.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {recipes.length === 0 && customFoods.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No saved recipes or custom foods yet. Use the calculator above to save your favorite homemade dishes.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
