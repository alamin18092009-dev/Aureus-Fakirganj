import { GoogleGenAI, Type } from "@google/genai";

export interface Issue {
  lineNumber: number;
  error: string;
  suggestion: string;
  explanation: string;
}

export interface ReviewResponse {
  summary: string;
  issues: Issue[];
}

// Assume process.env.API_KEY is available in the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A brief, high-level summary of the code's quality and purpose."
    },
    issues: {
      type: Type.ARRAY,
      description: "An array of issues found in the code.",
      items: {
        type: Type.OBJECT,
        properties: {
          lineNumber: {
            type: Type.INTEGER,
            description: "The 1-based line number where the issue occurs.",
          },
          error: {
            type: Type.STRING,
            description: "A brief, one-sentence description of the issue."
          },
          suggestion: {
            type: Type.STRING,
            description: "A corrected code snippet to replace the problematic line(s)."
          },
          explanation: {
            type: Type.STRING,
            description: "A detailed explanation of why the change is recommended."
          },
        },
        required: ["lineNumber", "error", "suggestion", "explanation"],
      },
    },
  },
  required: ["summary", "issues"],
};


export const reviewCode = async (code: string, language: string): Promise<ReviewResponse> => {
    if (!code.trim()) {
        throw new Error("Code snippet cannot be empty.");
    }

    const model = 'gemini-2.5-pro';

    const prompt = `
    You are an expert code reviewer AI assistant. Your task is to provide a thorough and constructive review of the following code, formatted as a JSON object.

    **Language:** ${language}

    **Code to Review:**
    \`\`\`${language}
    ${code}
    \`\`\`

    **JSON Output Instructions:**
    Analyze the code and identify areas for improvement. For each issue you find, create an object with the following properties:
    - "lineNumber": The 1-based line number where the issue occurs.
    - "error": A brief, one-sentence description of the issue.
    - "suggestion": A corrected code snippet to replace the problematic line(s).
    - "explanation": A detailed explanation of why the change is recommended.

    Return a single JSON object with a "summary" key containing a high-level overview, and an "issues" key containing an array of these issue objects. If there are no issues, return an empty array for "issues".
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema,
            }
        });
        
        // The response text should be a valid JSON string based on the schema
        return JSON.parse(response.text) as ReviewResponse;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        if (error instanceof SyntaxError) {
          throw new Error("Failed to parse the review from Gemini. The response was not valid JSON.");
        }
        if (error instanceof Error && error.message.includes('API key not valid')) {
             throw new Error("The provided API key is not valid. Please check your configuration.");
        }
        throw new Error("Failed to get review from Gemini. Please check the console for more details.");
    }
};
