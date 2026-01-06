import { GoogleGenAI } from "@google/genai";
import { LoveLetterParams } from '../types';

// Initialize the Gemini API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateLoveLetter = async (params: LoveLetterParams): Promise<string> => {
  const { partnerName, yourName, occasion, tone } = params;

  let toneInstruction = '';
  switch (tone) {
    case 'funny':
      toneInstruction = 'humorous, witty, and lighthearted, maybe a polite joke about habits';
      break;
    case 'poetic':
      toneInstruction = 'lyrical, using metaphors and beautiful imagery, like a classic poem';
      break;
    case 'passionate':
      toneInstruction = 'intense, deep, and full of burning emotion';
      break;
    case 'romantic':
    default:
      toneInstruction = 'sweet, sincere, and heartwarming';
      break;
  }

  const prompt = `
    Write a short, ${toneInstruction} love message (max 100 words).
    
    From: ${yourName}
    To: ${partnerName}
    Occasion: ${occasion}
    
    Make it feel personal and special. Do not include markdown formatting like bolding or titles. Just the raw text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are a modern romantic poet and expert in expressing love.",
        temperature: 0.8,
      }
    });

    return response.text || "My love for you is beyond words (and the API is taking a nap).";
  } catch (error) {
    console.error("Error generating love letter:", error);
    return "I tried to ask the stars to write for you, but they said my love for you shines too bright to describe.";
  }
};