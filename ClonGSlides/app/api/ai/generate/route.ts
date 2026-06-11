import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { GenerateRequestSchema, GeneratedDeckSchema } from '@/features/ai/schema';
import { SYSTEM_PROMPT, buildUserMessage } from '@/features/ai/prompt';

export async function POST(request: Request) {
  // 1. Validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON in request body' },
      { status: 400 },
    );
  }

  const parsed = GenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid request' },
      { status: 400 },
    );
  }

  // 2. Check API key
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: 'AI generation is not configured. GEMINI_API_KEY is missing.' },
      { status: 503 },
    );
  }

  // 3. Call Gemini
  let rawText: string;
  try {
    const genai = new GoogleGenAI({ apiKey });
    const response = await genai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: [
        {
          role: 'user',
          parts: [{ text: buildUserMessage(parsed.data.prompt) }],
        },
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
      },
    });

    rawText = response.text ?? '';
  } catch (err) {
    console.error('[/api/ai/generate] Gemini API error:', err);
    return NextResponse.json(
      { ok: false, error: 'AI service error. Please try again.' },
      { status: 502 },
    );
  }

  // 4. Parse and validate the JSON response from Gemini
  let parsed2: ReturnType<typeof GeneratedDeckSchema.safeParse>;
  try {
    const json: unknown = JSON.parse(rawText);
    parsed2 = GeneratedDeckSchema.safeParse(json);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'AI returned an unexpected response format. Please try again.' },
      { status: 422 },
    );
  }

  if (!parsed2.success) {
    console.error('[/api/ai/generate] Schema validation failed:', parsed2.error.issues);
    return NextResponse.json(
      {
        ok: false,
        error: 'AI response did not match the expected structure. Please try a different prompt.',
        details: parsed2.error.issues,
      },
      { status: 422 },
    );
  }

  return NextResponse.json({ ok: true, deck: parsed2.data });
}
