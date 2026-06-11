import { z } from 'zod';

// ─── Zod schema for Gemini-generated deck structure ──────────────────────────

const GeneratedElementSchema = z.object({
  slotId: z.enum(['header', 'body', 'footer', 'full']),
  type: z.literal('text'),
  content: z.string(),
  style: z.object({
    fontSize: z.number().int().min(8).max(144),
    bold: z.boolean(),
    italic: z.boolean(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'color must be a 6-digit hex'),
  }),
});

const GeneratedSlideSchema = z.object({
  backgroundColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'backgroundColor must be a 6-digit hex'),
  elements: z.array(GeneratedElementSchema).min(1),
});

export const GeneratedDeckSchema = z.object({
  title: z.string().min(1),
  slides: z.array(GeneratedSlideSchema).min(1),
});

export type GeneratedElement = z.infer<typeof GeneratedElementSchema>;
export type GeneratedSlide = z.infer<typeof GeneratedSlideSchema>;
export type GeneratedDeck = z.infer<typeof GeneratedDeckSchema>;

// ─── Zod schema for the POST /api/ai/generate request body ───────────────────

export const GenerateRequestSchema = z.object({
  prompt: z
    .string()
    .min(10, 'Prompt must be at least 10 characters')
    .max(1000, 'Prompt must be at most 1000 characters'),
});

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;
