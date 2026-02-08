import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

if (!API_KEY) {
    console.warn("Gemini API Key is missing! Check your .env file.");
}

const genAI = new GoogleGenerativeAI(API_KEY);

export const extractPlateData = async (base64Image) => {
    if (!API_KEY) return null;

    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            generationConfig: { temperature: 0.1 }
        });

        const prompt = `
      Analyze this image of a vehicle.
      1. Detect the **License Plate Number**.
         - Ignore country codes (e.g., IND) or small stickers.
         - Distinct between '0' (zero) and 'O' (letter).
         - Standardize format (e.g., remove spaces: 'MH 12 AB 1234' -> 'MH12AB1234').
      2. Detect the **Vehicle Color** and **Type** (Car, Truck, Bike) if visible.
      3. Return a raw JSON object (no markdown) with this structure:
      {
        "plate_number": "MH12AB1234",
        "vehicle_type": "Truck",
        "vehicle_color": "White",
        "confidence": "High"
      }
    `;

        const result = await model.generateContent([
            prompt,
            { inlineData: { data: base64Image, mimeType: "image/jpeg" } },
        ]);

        const response = await result.response;
        const text = response.text();

        // Clean up markdown if Gemini adds it (```json ...)
        const cleanText = text.replace(/```json|```/g, "").trim();
        return JSON.parse(cleanText);
    } catch (error) {
        console.error("Gemini Extraction Error:", error);
        return null;
    }
};
