import React, { useRef, useState } from 'react';
import { Loader2, Send, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import type { ChatMessage, LoggedFood, UserProfile, WaterLog, WorkoutLog } from '../types';
import { getCyclePhaseInfo } from '../utils/calculations';
import type { CycleEntry } from '../types';

interface DrAICoachViewProps {
  selectedDate: string;
  profile: UserProfile;
  dayFoods: LoggedFood[];
  dayWorkouts: WorkoutLog[];
  dayWater: WaterLog;
  cycleEntries: CycleEntry[];
  history: ChatMessage[];
  onAppendMessages: (msgs: ChatMessage[]) => void;
  onClearHistory: () => void;
}

const SUGGESTED_PROMPTS = [
  'Review my calories and protein logged today and suggest dinner.',
  'Give me 5 high-protein vegetarian Indian dinner swaps under 450 kcal.',
  'How do I manage calories at an Indian wedding or family dinner?',
  'Replace evening tea biscuits with healthier Indian snacks.',
];

export const DrAICoachView: React.FC<DrAICoachViewProps> = ({
  selectedDate,
  profile,
  dayFoods,
  dayWorkouts,
  dayWater,
  cycleEntries,
  history,
  onAppendMessages,
  onClearHistory,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const totals = dayFoods.reduce(
    (acc, f) => ({
      calories: acc.calories + f.calories,
      protein: acc.protein + f.protein,
      carbs: acc.carbs + f.carbs,
      fat: acc.fat + f.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const burned = dayWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
  const cyclePhase = profile.enableCycleTracking
    ? getCyclePhaseInfo(cycleEntries, selectedDate)
    : null;

  const sendMessage = async (textToSend?: string) => {
    const msg = (textToSend ?? input).trim();
    if (!msg || loading) return;

    setInput('');
    setError(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: msg,
      timestamp: new Date().toISOString(),
    };
    onAppendMessages([userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: history.slice(-8).map((h) => ({ role: h.role, text: h.text })),
          context: {
            date: selectedDate,
            name: profile.name.trim() || 'User',
            goal: profile.goal,
            dietPreference: profile.dietPreference,
            regionPreference: profile.regionPreference,
            currentWeightKg: profile.currentWeightKg,
            targetWeightKg: profile.targetWeightKg,
            dailyCalorieTarget: profile.dailyCalorieTarget,
            proteinTargetG: profile.proteinTargetG,
            eatenToday: Math.round(totals.calories),
            proteinTodayG: Number(totals.protein.toFixed(1)),
            carbsTodayG: Number(totals.carbs.toFixed(1)),
            fatTodayG: Number(totals.fat.toFixed(1)),
            burnedTodayKcal: burned,
            waterTodayMl: dayWater.amountMl,
            waterTargetMl: profile.waterTargetMl,
            cyclePhase: cyclePhase ? `${cyclePhase.phase} (Day ${cyclePhase.cycleDay})` : 'disabled',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Dr. AI Coach could not respond right now.');
      }

      const botMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      onAppendMessages([botMsg]);
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Dr. AI Coach.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dr. AI Coach
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Personalized Indian nutrition &amp; fitness guidance synced to your daily diary.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 sm:self-auto dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" />
          New Chat
        </button>
      </div>

      {/* Live Context Strip (Clean unboxed metadata) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-slate-200 py-2.5 text-xs tabular-nums text-slate-600 dark:border-slate-800 dark:text-slate-300">
        <span>
          Intake: <strong className="font-mono text-slate-900 dark:text-white">{Math.round(totals.calories)} / {profile.dailyCalorieTarget} kcal</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Protein: <strong className="font-mono text-emerald-700 dark:text-emerald-400">{totals.protein.toFixed(0)} / {profile.proteinTargetG}g</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Water: <strong className="font-mono text-slate-900 dark:text-white">{dayWater.amountMl} ml</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span className="capitalize">Diet: {profile.dietPreference}</span>
      </div>

      {/* Wellness Non-Medical Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p>
          <strong>Wellness Guidance Only:</strong> Dr. AI Coach and Dr.WeightLoss are wellness and nutrition tracking tools, not licensed medical practitioners or a substitute for professional medical advice.
        </p>
      </div>

      {/* Chat Transcript */}
      <section className="flex h-[480px] flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {history.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#065F46] text-white dark:bg-emerald-700'
                    : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100'
                }`}
              >
                {msg.role === 'model' && (
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    Dr. AI Coach
                  </div>
                )}
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                Dr. AI Coach is thinking...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggested Prompts */}
        <div className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2.5 dark:border-slate-800">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              disabled={loading}
              className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-emerald-400"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Dr. AI Coach about Indian meals, protein, chai swaps, or workouts..."
            className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#10B981] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
};
