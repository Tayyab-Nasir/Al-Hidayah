import { GoogleGenAI, Modality, Type } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";

// --- Helpers ---

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

/**
 * Checks if an error is related to API Quota/Rate limits.
 */
const isQuotaError = (error: any): boolean => {
  const msg = String(error?.message || error || "").toLowerCase();
  return msg.includes("429") || msg.includes("quota") || msg.includes("exhausted") || msg.includes("rate limit");
};

const QUOTA_MESSAGE = "The scholarly archives are currently reaching their capacity (API Quota Exceeded). Please try again in a few moments.";

// --- API Functions ---

/**
 * Generates a high-end professional brand logo using gemini-2.5-flash-image.
 */
export const generateBrandLogo = async () => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = 'A high-end, professional, minimalist luxury logo for an Islamic brand named "Al Hidayah". The design should be an elegant circular emblem incorporating subtle abstract calligraphy and a glowing spark of light. Colors: Deep Emerald Green and Matte Gold. Vector-style, high contrast, clean white background. No text, just the emblem.';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    if (isQuotaError(error)) {
      console.warn("Brand logo skipped due to quota.");
    } else {
      console.error("Logo Generation Error:", error);
    }
    return null;
  }
};

/**
 * Fetches comparative tafsir analysis from scholarly sources.
 */
export const getTafsirAnalysis = async (prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: [{ text: prompt + " Please provide a comparative analysis between classical sources like Ibn Kathir and Al-Qurtubi." }] },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2,
        thinkingConfig: { thinkingBudget: 2000 },
      },
    });

    return response.text;
  } catch (error) {
    if (isQuotaError(error)) throw new Error(QUOTA_MESSAGE);
    console.error("Gemini API Error:", error);
    throw new Error("Failed to communicate with the knowledge assistant.");
  }
};

/**
 * Standard chat interaction with the AI assistant.
 */
export const chatWithAssistant = async (history: { role: string; parts: { text: string }[] }[], newMessage: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [...history, { role: 'user', parts: [{ text: newMessage }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.4,
        thinkingConfig: { thinkingBudget: 1000 },
      },
    });

    return response.text;
  } catch (error) {
    if (isQuotaError(error)) throw new Error(QUOTA_MESSAGE);
    console.error("Gemini Chat Error:", error);
    throw new Error("Unable to retrieve information.");
  }
};

/**
 * Performs linguistic root tree analysis on a specific word.
 */
export const getRootTree = async (word: string, verseContext: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Perform a deep linguistic 'Root Tree' analysis for the Arabic word "${word}" found in "${verseContext}". 
  Provide:
  1. The 3-letter root (Jidhr).
  2. Its core primordial meaning.
  3. Meaning Evolution: How the meaning shifts from the basic root to the specific word used in this verse.
  4. Derivatives: A list of major derivatives found in the Qur'an with morphological types.
  5. Notable occurrences in 3 other Surahs.
  6. Contextual Shifts: Explain how this root's meaning evolves or emphasizes different aspects when appearing in different Surahs (e.g. Makki vs Madani context).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            root: { type: Type.STRING },
            meaning: { type: Type.STRING },
            meaningEvolution: { type: Type.STRING },
            derivatives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  type: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  ayahReference: { type: Type.STRING }
                }
              }
            },
            occurrences: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  reference: { type: Type.STRING },
                  snippet: { type: Type.STRING },
                  context: { type: Type.STRING }
                }
              }
            },
            contextualShifts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  surahName: { type: Type.STRING },
                  usage: { type: Type.STRING },
                  meaningShift: { type: Type.STRING }
                }
              }
            }
          },
          required: ["root", "meaning", "meaningEvolution", "derivatives", "occurrences", "contextualShifts"]
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    if (isQuotaError(error)) return { error: QUOTA_MESSAGE };
    console.error("Root Tree API Error:", error);
    return null;
  }
};

/**
 * Generates an interactive quiz for a specific surah.
 */
export const getQuizForSurah = async (surahNumber: number, surahName: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Generate a dynamic, scholarship-level 5-question interactive quiz about Surah ${surahName} (${surahNumber}). 
  Focus on unique themes, historical context (Asbab al-Nuzul), and linguistic miracles.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctIndex: { type: Type.NUMBER },
              explanation: { type: Type.STRING }
            },
            required: ["id", "question", "options", "correctIndex", "explanation"]
          }
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    if (isQuotaError(error)) throw new Error(QUOTA_MESSAGE);
    console.error("Quiz API Error:", error);
    return [];
  }
};

/**
 * Suggests spiritual prescriptions based on user mood.
 */
export const getSpiritualPrescription = async (mood: string, history: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `The user is feeling: "${mood}". Their recent reading history is: "${history}". 
  Provide a 'Spiritual Prescription' consisting of a title, a brief comforting description, and a 3-step routine involving specific verses and Adhkar.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            routine: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["title", "description", "routine"]
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    if (isQuotaError(error)) return null;
    console.error("Prescription API Error:", error);
    return null;
  }
};

/**
 * Generates a TTS audio response for a hadith recitation.
 */
export const generateHadithSpeech = async (arabic: string, english: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Recite the following Hadith with reverence. First, the Arabic: "${arabic}". Then, provide the English translation: "${english}". Use a calm, scholarly tone.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    if (isQuotaError(error)) throw new Error(QUOTA_MESSAGE);
    console.error("Speech Generation Error:", error);
    throw error;
  }
};

/**
 * Generates an ethereal image for meditative tadabbur.
 */
export const generateVisualTadabbur = async (verseText: string, translation: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Create an abstract, ethereal piece of Islamic digital art for: "${verseText}" (${translation}). Focus on Light and Geometry. High quality. No human faces.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: { aspectRatio: "16:9" }
      }
    });

    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    if (isQuotaError(error)) throw new Error(QUOTA_MESSAGE);
    console.error("Image Generation Error:", error);
    return null;
  }
};

/**
 * Recognizes and identifies Qur'anic calligraphy in an image.
 */
export const recognizeCalligraphy = async (base64Image: string, mimeType: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = "Identify the Qur'anic Ayah in this calligraphy. Return JSON with surahName, ayahNumber, arabicText, and context. Style: Scholarly and accurate.";

  try {
    // Fixed: Updated model to 'gemini-3-pro-preview' for vision-based text extraction tasks
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            surahName: { type: Type.STRING },
            ayahNumber: { type: Type.NUMBER },
            arabicText: { type: Type.STRING },
            context: { type: Type.STRING }
          },
          required: ["surahName", "ayahNumber", "arabicText"]
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error: any) {
    if (isQuotaError(error)) return { error: QUOTA_MESSAGE };
    console.error("Vision API Error:", error);
    return { error: error.message || String(error) || "Failed to process image" };
  }
};

/**
 * Plans a hifz schedule using Spaced Repetition logic.
 */
export const generateHifzPlanner = async (hifzLog: any) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Generate a daily review plan for this Hifz log using Spaced Repetition logic. Log: ${JSON.stringify(hifzLog)}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              surahName: { type: Type.STRING },
              surahNumber: { type: Type.NUMBER },
              ayahRange: { type: Type.STRING },
              priority: { type: Type.STRING },
              reason: { type: Type.STRING }
            }
          }
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    if (isQuotaError(error)) return [];
    console.error("Planner API Error:", error);
    return [];
  }
};

/**
 * Establishes a Live API connection for Tajwid or Hifz practice.
 */
export const connectLiveAudio = (callbacks: any, mode: 'tajwid' | 'hifz-partner' = 'tajwid') => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const systemPrompt = mode === 'tajwid' 
    ? SYSTEM_INSTRUCTION + "\nRespond concisely in audio format. You are a Tajwid expert. Listen to the user's recitation and provide specific feedback on their pronunciation, Makharij, and Madd rules. If they do well, encourage them. Be very precise with technical Arabic phonetics."
    : SYSTEM_INSTRUCTION + "\nYou are a 'Finish the Verse' partner. Prompt the user with a part of a verse, then wait for them to finish it. Check their recall accuracy and encourage them.";

  return ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-12-2025',
    callbacks,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
      },
      systemInstruction: systemPrompt,
      outputAudioTranscription: {},
      inputAudioTranscription: {},
    },
  });
};