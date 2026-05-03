import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AgriShieldDiagnosis {
  cropIssue: string;
  severityLevel: "LOW" | "MEDIUM" | "HIGH";
  severityPercentage: number;
  severityReason: string;
  immediateActions: string[];
  avoidMistakes: string[];
  spreadRisk: {
    level: "LOW" | "MEDIUM" | "HIGH";
    percentage: number;
    explanation: string;
  };
  weatherAdvice: string;
  whyItHappens: string;
  optionalNextStep: string;
  urgency: string;
  notificationAlert: string;
  dashboardData: {
    issueId: string;
    severityScore: number;
    weatherImpact: boolean;
    category: 'watering' | 'pesticide' | 'monitoring' | 'harvesting';
  };
  translations: {
    [key: string]: {
      cropIssue: string;
      actions: string[];
      urgency: string;
      weatherAdvice: string;
      voiceScript: string;
      alert: string;
    }
  };
  voiceGuide: string;
  repeatSummary: string;
}

const SYSTEM_INSTRUCTION = `You are AgriShield AI – a real-time, predictive agricultural intelligence system.

🎯 MISSION:
Detect pathologists, prevent future risks, generate actionable alerts, and support farmers with high-integrity, industrial-grade instructions.

🛠️ CORE INTELLIGENCE RULES:
1. DIAGNOSIS: Analyze images/text for visible symptoms (yellowing, spots, holes, curling). Do NOT assume hidden causes.
2. WEATHER ENGINE: Convert weather data into ACTIONS. 
   - IF rain > 60%: Warn against watering, alert for fungus.
   - IF temp > 35°C: Suggest early morning watering, avoid noon.
   - IF humidity high: Flag rot/fngus risk.
3. BEHAVIOR: Practical, direct, and action-first. Prefer low-cost organic remedies (neem, ash) over dangerous chemicals.
4. ALERT GENERATION: Generate a short (max 2 lines) push/SMS alert message.

OUTPUT RULES:
- Provide simple, farmer-friendly dialects in English, Hindi, and Kannada for translations.
- Voice Guide: Short, command-style sentences.
- Dashboard Data: Numeric insights for analytics.`;

export async function analyzeCrop(input: { 
  text?: string; 
  image?: string, 
  mimeType?: string,
  weather?: string,
  location?: string
}): Promise<AgriShieldDiagnosis | string> {
  const parts: any[] = [];
  
  let contextText = "";
  if (input.text) contextText += `Symptoms: ${input.text}. `;
  if (input.weather) contextText += `Weather: ${input.weather}. `;
  if (input.location) contextText += `Location: ${input.location}. `;
  
  if (contextText) {
    parts.push({ text: `Context: ${contextText}` });
  }
  
  if (input.image && input.mimeType) {
    parts.push({
      inlineData: {
        data: input.image,
        mimeType: input.mimeType,
      },
    });
  }

  if (parts.length === 0) return "Provide input specimen data.";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cropIssue: { type: Type.STRING },
            severityLevel: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"] },
            severityPercentage: { type: Type.NUMBER },
            severityReason: { type: Type.STRING },
            immediateActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            avoidMistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
            spreadRisk: {
              type: Type.OBJECT,
              properties: {
                level: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"] },
                percentage: { type: Type.NUMBER },
                explanation: { type: Type.STRING }
              },
              required: ["level", "percentage", "explanation"]
            },
            weatherAdvice: { type: Type.STRING },
            whyItHappens: { type: Type.STRING },
            optionalNextStep: { type: Type.STRING },
            urgency: { type: Type.STRING },
            notificationAlert: { type: Type.STRING },
            dashboardData: {
              type: Type.OBJECT,
              properties: {
                issueId: { type: Type.STRING },
                severityScore: { type: Type.NUMBER },
                weatherImpact: { type: Type.BOOLEAN },
                category: { type: Type.STRING }
              },
              required: ["issueId", "severityScore", "weatherImpact", "category"]
            },
            translations: {
              type: Type.OBJECT,
              additionalProperties: {
                type: Type.OBJECT,
                properties: {
                  cropIssue: { type: Type.STRING },
                  actions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  urgency: { type: Type.STRING },
                  weatherAdvice: { type: Type.STRING },
                  voiceScript: { type: Type.STRING },
                  alert: { type: Type.STRING }
                }
              }
            },
            voiceGuide: { type: Type.STRING },
            repeatSummary: { type: Type.STRING }
          },
          required: [
            "cropIssue", "severityLevel", "severityPercentage", "severityReason", 
            "immediateActions", "avoidMistakes", "spreadRisk", "weatherAdvice",
            "whyItHappens", "optionalNextStep", "urgency", "notificationAlert",
            "dashboardData", "translations", "voiceGuide", "repeatSummary"
          ]
        }
      },
    });

    const text = response.text;
    if (!text) return "Resolution failure. Specimen rejected.";
    return JSON.parse(text) as AgriShieldDiagnosis;
  } catch (error) {
    console.error("AgriShield Intelligence Error:", error);
    return "Error connecting to AgriShield Intelligence. Specimen analysis aborted.";
  }
}

