import { GoogleGenerativeAI } from '@google/generative-ai';
import { IMAGE_ANALYSIS_PROMPT, TEXT_ANALYSIS_PROMPT, COMBINED_ANALYSIS_PROMPT } from '../config/prompts.js';

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-3.5-flash-lite' });
  }

  // Parse AI response - extract JSON from text
  parseResponse(text) {
    // Try to extract JSON from code blocks first
    const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const candidate = codeBlock ? codeBlock[1].trim() : text.trim();
    try {
      return JSON.parse(candidate);
    } catch (e) {
      // Try to find JSON object in the text
      const jsonMatch = candidate.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0]);
        } catch (e2) {
          throw new Error('Failed to parse structured JSON from AI output.');
        }
      }
      throw new Error('Failed to parse structured JSON from AI output.');
    }
  }

  // Analyze food from image
  async analyzeImage(imageBuffer, mimeType) {
    const imagePart = {
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType
      }
    };

    const result = await this.model.generateContent([IMAGE_ANALYSIS_PROMPT, imagePart]);
    const parsed = this.parseResponse(result.response.text());
    parsed.sourceType = 'image';
    return parsed;
  }

  // Analyze food from text description
  async analyzeText(description) {
    const prompt = TEXT_ANALYSIS_PROMPT + description;
    const result = await this.model.generateContent(prompt);
    const parsed = this.parseResponse(result.response.text());
    parsed.sourceType = 'text';
    parsed.originalDescription = description;
    return parsed;
  }

  // Analyze food from both image and text
  async analyzeCombined(imageBuffer, mimeType, description) {
    const imagePart = {
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType
      }
    };

    const prompt = COMBINED_ANALYSIS_PROMPT + description;
    const result = await this.model.generateContent([prompt, imagePart]);
    const parsed = this.parseResponse(result.response.text());
    parsed.sourceType = 'combined';
    parsed.originalDescription = description;
    return parsed;
  }

  // Batch analyze multiple text descriptions
  async analyzeBatch(descriptions) {
    const results = [];
    for (const desc of descriptions) {
      try {
        const result = await this.analyzeText(desc);
        result.sourceType = 'batch';
        results.push({ success: true, data: result });
      } catch (error) {
        results.push({ success: false, error: error.message, description: desc });
      }
    }
    return results;
  }

  // Real-time chat - conversational AI for cooking help
  async chat(messages) {
    const systemPrompt = `You are a friendly, expert cooking assistant inside the AI Smart Food & Recipe Cataloger app. 
You help users with:
- Cooking questions and troubleshooting (e.g. "my paneer is too hard", "how do I know when it's done")
- Recipe modifications and substitutions
- Nutritional advice
- Meal planning suggestions
- Ingredient alternatives

Keep responses concise, practical, and encouraging. Use emojis sparingly. If the user describes a problem while cooking, give actionable advice immediately.`;

    const chatHistory = messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    const chat = this.model.startChat({
      history: [
        { role: 'user', parts: [{ text: 'Hi, I need cooking help.' }] },
        { role: 'model', parts: [{ text: systemPrompt }] },
        ...chatHistory.slice(0, -1)
      ]
    });

    const lastMessage = messages[messages.length - 1];
    const result = await chat.sendMessage(lastMessage.content);
    return result.response.text();
  }
}

export default new GeminiService();
