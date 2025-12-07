import { GoogleGenAI } from "@google/genai";
import { AnalysisType } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

/**
 * Analyzes an image using the Gemini API.
 * @param base64Data The raw base64 string of the image (without data prefix)
 * @param mimeType The mime type of the image
 * @param type The type of analysis to perform
 * @param customPrompt Optional custom prompt from the user
 */
export const analyzeImage = async (
  base64Data: string,
  mimeType: string,
  type: AnalysisType,
  customPrompt?: string
): Promise<string> => {
  try {
    let promptText = "";

    switch (type) {
      case AnalysisType.DESCRIBE:
        promptText = "Descreva esta imagem em detalhes. O que está acontecendo? Qual é o ambiente? Quais são as cores predominantes? Responda em Português do Brasil.";
        break;
      case AnalysisType.OCR:
        promptText = "Transcreva todo o texto visível nesta imagem. Mantenha a formatação original onde possível. Se não houver texto, diga 'Nenhum texto detectado'. Responda em Português do Brasil.";
        break;
      case AnalysisType.OBJECTS:
        promptText = "Liste os principais objetos, pessoas ou elementos visíveis nesta imagem em formato de lista (bullet points). Responda em Português do Brasil.";
        break;
      case AnalysisType.CUSTOM:
        promptText = customPrompt || "O que você vê nesta imagem?";
        break;
    }

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: promptText
          }
        ]
      }
    });

    return response.text || "Não foi possível gerar uma resposta.";

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Falha ao conectar com a IA.");
  }
};

/**
 * Helper to convert File to Base64 (raw data)
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
        const base64Data = reader.result.split(',')[1];
        resolve(base64Data);
      } else {
        reject(new Error("Falha ao ler o arquivo."));
      }
    };
    reader.onerror = error => reject(error);
  });
};