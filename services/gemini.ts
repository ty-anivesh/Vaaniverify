
import { GoogleGenAI, Type } from "@google/genai";
// Removed references to Type, Modality, AnalysisResult as they are no longer used by core functions in this file.

// Initializing the Google GenAI SDK with the API key from environment variables.
export const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes a transcript snippet using the Gemini API to determine if the speaker's intent
 * is a fraudulent request or a fraud prevention warning.
 * @param text The transcript snippet to analyze.
 * @returns A Promise that resolves to an object indicating the intent and a reason, or null on error.
 */
export async function checkTranscriptIntent(text: string): Promise<{ isFraudulentAttempt: boolean; reason: string } | null> {
  if (!text.trim()) {
    return null;
  }

  try {
    // Re-create GoogleGenAI instance right before the call to ensure the latest API key is used.
    const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview", // Suitable for text classification tasks
      contents: [{
        parts: [{
          text: `Analyze the following transcript snippet to determine the speaker's primary intent.
          Is the speaker attempting to *induce* fraudulent actions (e.g., asking for OTP, money transfer for suspicious reasons, threatening legal action, impersonating authorities, creating urgency for financial gain)?
          Or are they *advising against* fraudulent actions (e.g., warning not to share OTP, informing about common scams, providing security tips)?

          Consider any mention of:
          - Impersonation of authorities (police, bank, government officials).
          - Threats of legal action (FIR, arrest, case becoming serious).
          - Urgent demands for money, transfers, or sensitive information (OTP, bank details, login credentials).
          - Phrases that create panic or pressure (e.g., "urgent," "immediate," "jaldī se," "10 minute").
          - Any direct instruction to "send money" or "provide OTP" is a strong indicator of a fraudulent attempt, even if mixed with words that sound like a warning.

          Return a JSON object with two fields:
          1.  \`isFraudulentAttempt\`: a boolean, \`true\` if it's a fraudulent attempt, \`false\` if it's a genuine fraud prevention warning or neutral.
          2.  \`reason\`: a brief string explaining your decision, highlighting key phrases.

          Transcript snippet: "${text}"`
        }]
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isFraudulentAttempt: {
              type: Type.BOOLEAN,
              description: "True if the speaker is making a fraudulent request or threat, false if warning against fraud."
            },
            reason: {
              type: Type.STRING,
              description: "Brief explanation for the decision."
            }
          },
          required: ["isFraudulentAttempt", "reason"]
        },
        temperature: 0.1 // Lower temperature for more deterministic classification
      },
    });

    const jsonStr = response.text?.trim();
    if (jsonStr) {
      return JSON.parse(jsonStr);
    }
    return null;

  } catch (error) {
    console.error("Error during semantic intent check with Gemini:", error);
    // Gracefully handle API errors, perhaps return a default neutral or log it.
    return null;
  }
}
// The following functions (`generateVoice`, `analyzeVoiceAuthenticity`) have been
// removed as they are specific to the previous VaaniVerify features
// and are not part of the new real-time voice scam detection core functionality.
// The `ai` instance remains available if other general AI tasks were to be added
// to the application in the future.
