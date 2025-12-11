import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { GroundingMetadata } from "../types";

// Initialize the client
// NOTE: We assume process.env.API_KEY is available as per instructions.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_NAME = 'gemini-2.5-flash';

const MAX_RETRIES = 3;
const BASE_DELAY = 2000;

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: any;
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      const isRateLimit = error.message?.includes('429') || 
                          error.status === 429 || 
                          error.message?.includes('quota') || 
                          error.message?.includes('RESOURCE_EXHAUSTED');
      
      if (isRateLimit && i < MAX_RETRIES - 1) {
        const waitTime = BASE_DELAY * Math.pow(2, i);
        console.warn(`Rate limit hit. Retrying in ${waitTime}ms...`);
        await delay(waitTime);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export interface GenAIResponse {
  text: string;
  groundingMetadata?: GroundingMetadata;
}

/**
 * specialized function for one-off generation tasks like News Summaries or Fact Checks
 * where we want the full context and sources in one go.
 */
export const generateWithGrounding = async (
  prompt: string,
  systemInstruction?: string
): Promise<GenAIResponse> => {
  try {
    return await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          tools: [{ googleSearch: {} }], // Enable Search Grounding
          temperature: 0.7,
        },
      });

      // Extract text
      const text = response.text || "No content generated.";

      // Extract grounding metadata
      const candidates = response.candidates;
      const groundingMetadata = candidates?.[0]?.groundingMetadata as GroundingMetadata | undefined;

      return {
        text,
        groundingMetadata,
      };
    });
  } catch (error: any) {
    console.error("GenAI Error:", error);
    if (error.message?.includes('429') || error.message?.includes('quota')) {
        throw new Error("High traffic volume (Quota Exceeded). Please wait a moment and try again.");
    }
    throw new Error(error.message || "Failed to generate content");
  }
};

/**
 * Streaming version of generateWithGrounding for faster perceived performance
 */
export const generateWithGroundingStream = async (
  prompt: string,
  systemInstruction: string,
  onChunk: (text: string, metadata?: GroundingMetadata) => void
): Promise<void> => {
  try {
    await withRetry(async () => {
      const response = await ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          tools: [{ googleSearch: {} }],
          temperature: 0.7,
        },
      });

      let fullText = '';
      let fullMetadata: GroundingMetadata | undefined;

      for await (const chunk of response) {
        const c = chunk as GenerateContentResponse;
        const text = c.text || '';
        fullText += text;

        if (c.candidates?.[0]?.groundingMetadata) {
          fullMetadata = c.candidates[0].groundingMetadata as GroundingMetadata;
        }
        
        onChunk(fullText, fullMetadata);
      }
    });
  } catch (error: any) {
    console.error("GenAI Stream Error:", error);
    if (error.message?.includes('429') || error.message?.includes('quota')) {
        throw new Error("High traffic volume (Quota Exceeded). Please wait a moment and try again.");
    }
    throw new Error(error.message || "Failed to generate stream");
  }
};

/**
 * Creates a chat session for continuous discussion
 */
export const createChatSession = (systemInstruction: string) => {
  return ai.chats.create({
    model: MODEL_NAME,
    config: {
      systemInstruction,
      tools: [{ googleSearch: {} }],
    },
  });
};