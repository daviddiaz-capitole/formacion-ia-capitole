import type { Deck, Slide, TextElement, TextStyle } from '@/types/domain';
import type { GeneratedDeck, GeneratedSlide, GeneratedElement } from '@/features/ai/schema';
import { randomId } from '@/lib/utils/id';

/**
 * Maps a GeneratedElement (from Gemini schema) to a TextElement domain entity.
 * The `italic` flag from the AI response is dropped — TextStyle does not include
 * italic (MVP scope). The slot name from the AI response maps directly to the
 * domain `slot` field.
 */
function mapElement(generated: GeneratedElement, _slideId: string): TextElement {
  const style: TextStyle = {
    fontSize: generated.style.fontSize,
    bold: generated.style.bold,
    color: generated.style.color,
    // italic is not in TextStyle (MVP); align defaults to 'left'
    align: 'left',
  };

  return {
    id: randomId(),
    type: 'text',
    slot: generated.slotId,
    content: generated.content,
    style,
  };
}

/**
 * Maps a GeneratedSlide to a domain Slide entity.
 * Layout defaults to 'blank' — the slot system is open and elements address
 * specific slots regardless of the layout variant.
 */
function mapSlide(generated: GeneratedSlide, deckId: string, order: number): Slide {
  const slideId = randomId();
  return {
    id: slideId,
    deckId,
    order,
    layout: 'blank',
    backgroundColor: generated.backgroundColor,
    elements: generated.elements.map((el) => mapElement(el, slideId)),
  };
}

/**
 * Maps a GeneratedDeck (Gemini AI output) to domain Deck + Slide[] entities
 * ready for persistence via DeckRepository and SlideRepository.
 */
export function mapGeneratedDeck(generated: GeneratedDeck): {
  deck: Deck;
  slides: Slide[];
} {
  const now = Date.now();
  const deckId = randomId();

  const slides = generated.slides.map((slide, index) =>
    mapSlide(slide, deckId, index),
  );

  const deck: Deck = {
    id: deckId,
    title: generated.title,
    themeColor: '#1e40af', // default blue theme for AI-generated decks
    createdAt: now,
    updatedAt: now,
    slideIds: slides.map((s) => s.id),
  };

  return { deck, slides };
}
