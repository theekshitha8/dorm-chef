import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  // API Route for generating college recipe from ingredients / photo
  app.post('/api/recipe', async (req, res) => {
    try {
      const { imageBase64, mimeType, customIngredients } = req.body;

      const inputContent: any[] = [];
      
      if (imageBase64) {
        // Strip data url prefix if present (e.g. data:image/jpeg;base64,)
        const base64Data = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
        inputContent.push({
          type: 'image',
          mime_type: mimeType || 'image/jpeg',
          data: base64Data,
        });
      }

      let textPrompt = "You are a friendly, enthusiastic home chef who specializes in helping college students cook cheap, easy, delicious meals in a dorm or small apartment with limited kitchen gear. Look at the provided image of ingredients (and any extra notes), and suggest ONE simple recipe that takes under 30 minutes.";
      if (customIngredients && customIngredients.length > 0) {
        textPrompt += ` The student also noted they have these ingredients: ${customIngredients.join(', ')}.`;
      }
      textPrompt += " Return your response in JSON format matching the requested schema.";

      inputContent.push({
        type: 'text',
        text: textPrompt,
      });

      const systemInstruction = `You are a warm, casual, and encouraging home chef mentor for college students. 
Your goal is to suggest ONE extremely easy, budget-friendly recipe (takes < 30 minutes) using the ingredients provided in the photo/list.
You must return valid JSON with EXACTLY these keys:
- "recipeName": string (fun and appetizing name)
- "visibleIngredients": string[] (ingredients identified from the photo/list)
- "extraBasicsNeeded": string[] (basic pantry items needed like olive oil, salt, pepper, butter, water, basic spices)
- "steps": string[] (numbered steps, maximum 6 steps, crystal clear for beginners)
- "funTip": string (one fun, clever tip or college cooking hack for this meal)`;

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: inputContent,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recipeName: { type: 'string' },
              visibleIngredients: {
                type: 'array',
                items: { type: 'string' },
              },
              extraBasicsNeeded: {
                type: 'array',
                items: { type: 'string' },
              },
              steps: {
                type: 'array',
                items: { type: 'string' },
                description: 'Maximum 6 steps',
              },
              funTip: { type: 'string' },
            },
            required: ['recipeName', 'visibleIngredients', 'extraBasicsNeeded', 'steps', 'funTip'],
          },
        },
      });

      const jsonText = interaction.output_text?.trim() || '{}';
      const recipeData = JSON.parse(jsonText);
      res.json(recipeData);
    } catch (error: any) {
      console.error('Error generating recipe:', error);
      res.status(500).json({ error: error.message || 'Failed to generate recipe from AI.' });
    }
  });

  // Create Vite server in middleware mode
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Dorm Chef server running on http://localhost:${port}`);
  });
}

startServer();
