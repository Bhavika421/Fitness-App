import 'dotenv/config';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'AI service key is not configured yet. Please set GEMINI_API_KEY in environment variables.',
    };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403') || msg.includes('401')) {
    return {
      status: 403,
      message: 'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a few moments and try again.',
    };
  }
  return {
    status: 500,
    message: msg || 'Unable to complete the AI request right now.',
  };
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Dr.WeightLoss' });
  });

  // 1. AI-Powered Indian Food Recognition (Image and/or Text Description)
  app.post('/api/ai/recognize-food', async (req, res) => {
    try {
      const { imageBase64, mimeType, description } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        description?: string;
      };

      if (!imageBase64 && (!description || !description.trim())) {
        res.status(400).json({ error: 'Please provide a meal photo or a meal description.' });
        return;
      }

      const ai = getAIClient();
      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];

      if (imageBase64) {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/jpeg',
            data: cleanBase64,
          },
        });
      }

      const promptText = description?.trim()
        ? `Analyze this Indian meal (photo and/or user description: "${description.trim()}"). Identify every individual food item, estimate realistic Indian household portions (e.g., katori, phulka, piece, cup, tbsp, grams), and estimate calories, protein, carbs, fat, and fiber accurately including typical home-cooked tadka/oil/ghee.`
        : `Analyze this meal photo. Identify every individual Indian or everyday food item visible on the plate/bowl, estimate realistic Indian household portions (e.g., katori, phulka, idli, tbsp, grams), and estimate calories, protein, carbs, fat, and fiber accurately including typical home-cooked oil or ghee.`;

      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'You are an expert Indian clinical nutritionist and culinary portion analyst for Dr.WeightLoss. Return accurate, practical Indian nutrition estimates using standard ICMR-NIN / IFCT reference values. Never exaggerate or invent unrealistic macros.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mealSummary: { type: Type.STRING, description: 'Concise 1-sentence summary of the recognized meal.' },
              confidenceNote: { type: Type.STRING, description: 'Practical note on oil/ghee or portion assumptions.' },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    regionalNote: { type: Type.STRING },
                    servingLabel: { type: Type.STRING },
                    grams: { type: Type.NUMBER },
                    calories: { type: Type.NUMBER },
                    protein: { type: Type.NUMBER },
                    carbs: { type: Type.NUMBER },
                    fat: { type: Type.NUMBER },
                    fiber: { type: Type.NUMBER },
                    isVegetarian: { type: Type.BOOLEAN },
                    healthierSwapTip: { type: Type.STRING },
                  },
                  required: ['name', 'servingLabel', 'grams', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'isVegetarian'],
                },
              },
            },
            required: ['mealSummary', 'confidenceNote', 'items'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Dr. AI Coach Conversational Guidance
  app.post('/api/ai/coach', async (req, res) => {
    try {
      const { message, history, context } = req.body as {
        message: string;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
        context?: Record<string, unknown>;
      };

      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Please enter a message for Dr. AI Coach.' });
        return;
      }

      const ai = getAIClient();
      const contextSnippet = context ? JSON.stringify(context) : '{}';

      const systemInstruction = `You are Dr. AI Coach, the personalized nutrition, fitness, and wellness coach inside Dr.WeightLoss ("Eat Smarter. Live Healthier.").
You specialize in Indian lifestyles, home cooking (roti, dal, sabzi, rice, idli/dosa, poha, paneer, curd, chai, festive foods), practical portion control (katori/spoon/roti sizes), sustainable fat loss, strength/yoga habits, and hydration.
Use the user's live tracking snapshot below to give specific, empathetic, actionable advice. Keep answers clear, structured, and concise (under 220 words unless a full recipe or plan is requested).
IMPORTANT BOUNDARY: You are a wellness and nutrition tracking assistant, NOT a licensed medical doctor. Never diagnose conditions or prescribe medication. When users ask about medical conditions (PCOS, diabetes, thyroid, hypertension, pregnancy, eating disorders), remind them gently to consult a qualified physician or registered clinical dietitian alongside lifestyle tracking.

User Snapshot: ${contextSnippet}`;

      const contents = [
        ...(Array.isArray(history)
          ? history.slice(-10).map((turn) => ({
              role: turn.role,
              parts: [{ text: turn.text }],
            }))
          : []),
        { role: 'user', parts: [{ text: message.trim() }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
        },
      });

      res.json({ reply: response.text ?? 'I could not generate a response right now. Please try again.' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Personalized Indian Meal Plan Generator
  app.post('/api/ai/meal-plan', async (req, res) => {
    try {
      const { targetCalories, proteinTarget, dietPreference, regionPreference, goal, notes } = req.body as {
        targetCalories: number;
        proteinTarget: number;
        dietPreference: string;
        regionPreference: string;
        goal: string;
        notes?: string;
      };

      const ai = getAIClient();
      const prompt = `Create a practical 1-day balanced Indian meal plan for someone with:
- Daily calorie target: ${targetCalories} kcal
- Protein target: ${proteinTarget}g
- Dietary preference: ${dietPreference}
- Regional preference: ${regionPreference}
- Goal: ${goal}
${notes ? `- Additional notes: ${notes}` : ''}

Include 5 meal slots: Early Morning, Breakfast, Lunch, Evening Chai/Snack, Dinner. Use realistic home-cooked Indian dishes with household measurements (katori, phulka, piece, glass) and accurate macros whose sum is close to ${targetCalories} kcal.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are Dr. AI Coach designing realistic, affordable, home-cooked Indian meal plans for Dr.WeightLoss.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planTitle: { type: Type.STRING },
              coachNote: { type: Type.STRING },
              meals: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slot: { type: Type.STRING },
                    dishName: { type: Type.STRING },
                    portion: { type: Type.STRING },
                    calories: { type: Type.NUMBER },
                    protein: { type: Type.NUMBER },
                    carbs: { type: Type.NUMBER },
                    fat: { type: Type.NUMBER },
                    fiber: { type: Type.NUMBER },
                    prepTip: { type: Type.STRING },
                  },
                  required: ['slot', 'dishName', 'portion', 'calories', 'protein', 'carbs', 'fat', 'fiber'],
                },
              },
            },
            required: ['planTitle', 'coachNote', 'meals'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  return app;
}
