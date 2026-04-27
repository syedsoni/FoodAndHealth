import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const port = process.env.PORT || 8080;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Google Generative AI
// Using a dummy string as fallback if env variable is missing to prevent crash on startup
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'MISSING_API_KEY');

app.post('/api/analyze', async (req, res) => {
  try {
    const { input, goal, age, weight, diet, activity, allergies, medications } = req.body;
    
    if (!input) {
      return res.status(400).json({ error: 'Input is required' });
    }

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MISSING_API_KEY') {
      // ---------------------------------------------------------
      // ADVANCED DYNAMIC MOCK GENERATOR (For Hackathon Demos)
      // ---------------------------------------------------------
      const lowerInput = input.toLowerCase();
      let score = 6;
      let analysis = `**MOCK RESPONSE (NO API KEY)**\n\nBased on your profile (Age: ${age || 'N/A'}, Weight: ${weight || 'N/A'}kg, Diet: ${diet || 'none'}, Activity: ${activity || 'sedentary'}), your meal provides an okay baseline, but there's room to optimize for your goal of **${goal}**.`;
      let unhealthy = "Some ingredients might be highly processed or lack sufficient micronutrients.";
      let alternatives = "Focus on whole foods, lean proteins, and complex carbohydrates.";
      let habit = "Try tracking your water intake along with your meals.";

      // Medication / Allergy mock warnings
      if (allergies && allergies.toLowerCase() !== 'none' && allergies.length > 2) {
        unhealthy += `\n\n**ALLERGY ALERT:** Please ensure none of these ingredients contain ${allergies}.`;
      }
      if (medications && medications.toLowerCase() !== 'none' && medications.length > 2) {
        analysis += `\n\n*Note on Medications:* Since you are taking ${medications}, please ensure you consult your doctor about potential food interactions.`;
      }

      // Junk food detection
      if (/(pizza|burger|soda|fries|cake|candy|chips|junk|fast food|ice cream)/i.test(lowerInput)) {
        score = Math.max(1, score - 3);
        analysis = `**MOCK RESPONSE**\n\nI noticed you had some highly processed or fast food. While it's okay occasionally, this can slow down your progress towards **${goal}**, especially with a ${activity} lifestyle.`;
        unhealthy = "High sodium, saturated fats, and refined carbohydrates which spike blood sugar.";
        alternatives = "Try a homemade wrap, a leaner protein burger with a side salad, or air-fried sweet potato wedges.";
        habit = "Whenever you crave fast food, try drinking a large glass of water first and waiting 10 minutes.";
      } 
      
      // Healthy food detection
      if (/(salad|chicken|broccoli|spinach|fruit|veg|quinoa|fish|salmon|avocado)/i.test(lowerInput)) {
        score = Math.min(10, score + 3);
        analysis = `**MOCK RESPONSE**\n\nExcellent choice! This is exactly the kind of nutrient-dense meal that will help you achieve your goal of **${goal}**. It fits well with your ${activity} profile.`;
        unhealthy = "Nothing major! Just watch out for heavy dressings or hidden oils.";
        alternatives = "You're doing great. To mix it up, try adding different colorful vegetables like bell peppers or purple cabbage.";
        habit = "Keep tracking these healthy meals to build momentum. Consistency is key!";
      }

      // Goal specific tweaking
      if (goal === 'muscle gain') {
        alternatives += "\n\n**Pro Tip:** Make sure you're hitting at least 1.6g of protein per kg of bodyweight.";
        if (!/(chicken|beef|fish|protein|eggs|tofu|lentils)/i.test(lowerInput)) {
          unhealthy += "\n\nIt looks like this meal might be a bit low in protein, which is crucial for muscle hypertrophy.";
        }
      } else if (goal === 'weight loss') {
        alternatives += "\n\n**Pro Tip:** Focus on volume eating—foods high in water and fiber to keep you full.";
      }

      return res.json({
        health_score: score,
        health_analysis: analysis,
        what_is_unhealthy: unhealthy,
        better_alternatives: alternatives,
        next_meal_suggestion: diet === 'vegan' || diet === 'vegetarian' ? "A hearty lentil and vegetable stew with a side of mixed greens." : "Grilled chicken breast with quinoa and steamed broccoli.",
        habit_improvement_tip: habit
      });
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-pro',
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const prompt = `You are a professional, empathetic, and highly knowledgeable medical nutrition coach.
    
Client Profile:
- Age: ${age || 'Not specified'}
- Weight: ${weight ? weight + 'kg' : 'Not specified'}
- Activity Level: ${activity || 'Not specified'}
- Dietary Restrictions: ${diet || 'None'}
- Allergies: ${allergies || 'None'}
- Current Medications/Conditions: ${medications || 'None'}
- Primary Goal: "${goal || 'healthy lifestyle'}"

Client says: "${input}"

Provide highly structured, practical, and personalized advice. 
Contextual Instructions:
- VERY IMPORTANT: If they listed medications or conditions, check for known dangerous food-drug interactions based on their meal input.
- If they listed allergies, explicitly confirm their meal seems safe or warn them if they mentioned a dangerous food.
- Heavily tailor all suggestions and alternatives to their specific goal, age, weight, and activity level.

Return a JSON object with exactly these keys (use markdown for the string values):
- health_score (number: a score from 1 to 10 evaluating the nutritional quality of their input)
- health_analysis (string: empathetic overall analysis, adapting tone based on food quality)
- what_is_unhealthy (string: gently identify unhealthy aspects, OR list critical medication/allergy interactions if any exist)
- better_alternatives (string: specific healthier options or substitutions tailored to their profile)
- next_meal_suggestion (string: a concrete, healthy next meal idea adhering to their diet and allergies)
- habit_improvement_tip (string: one powerful, actionable habit to build starting today)`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Parse the JSON response
    let jsonResponse;
    try {
        jsonResponse = JSON.parse(responseText);
    } catch (e) {
        // Fallback cleanup if the model included markdown blocks
        const cleanText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        jsonResponse = JSON.parse(cleanText);
    }

    res.json(jsonResponse);
  } catch (error) {
    console.error('Error generating AI response:', error);
    res.status(500).json({ error: 'Failed to generate analysis. Please try again later.' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
