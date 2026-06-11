/**
 * Builds the system and user messages for Gemini deck generation.
 */

export const SYSTEM_PROMPT = `You are a professional presentation designer. Given a topic or description, generate a structured presentation deck.

Return ONLY a valid JSON object — no markdown, no code fences, no explanation — matching this exact schema:

{
  "title": "string",
  "slides": [
    {
      "backgroundColor": "#rrggbb",
      "elements": [
        {
          "slotId": "header" | "body" | "footer" | "full",
          "type": "text",
          "content": "string",
          "style": {
            "fontSize": number,
            "bold": boolean,
            "italic": boolean,
            "color": "#rrggbb"
          }
        }
      ]
    }
  ]
}

Rules:
- Generate between 5 and 8 slides.
- backgroundColor must be a valid 6-digit hex color (e.g. "#1a2b3c").
- style.color must also be a valid 6-digit hex color.
- slotId must be exactly one of: "header", "body", "footer", "full".
- Each slide MUST have at least one element.
- Keep text concise and impactful (titles: max 10 words; body: max 50 words).
- Use varied, visually distinct background colors across slides.
- The first slide should be a title slide with the deck title prominent in the "header" or "full" slot.
- Return ONLY the JSON object. Do not include any other text.`;

export function buildUserMessage(userPrompt: string): string {
  return `Create a presentation deck about: ${userPrompt}`;
}
