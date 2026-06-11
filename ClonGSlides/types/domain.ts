// Core domain types for ClonGSlides

// ─── Layout ──────────────────────────────────────────────────────────────────

export type LayoutId = 'title' | 'title-body' | 'two-column' | 'blank';

export interface SlotDefinition {
  /** Unique slot identifier within the layout (e.g. "header", "body") */
  id: string;
  /** CSS grid-area name applied to the slot container */
  gridArea: string;
}

export interface Layout {
  id: LayoutId;
  /** Human-readable label */
  label: string;
  /** CSS grid-template-areas value for this layout */
  gridTemplateAreas: string;
  /** Ordered slot definitions */
  slots: SlotDefinition[];
}

// ─── Element model ───────────────────────────────────────────────────────────

export interface TextStyle {
  fontSize: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  color?: string;
}

export interface TextElement {
  id: string;
  type: 'text';
  /** Slot id within the parent slide's layout */
  slot: string;
  content: string;
  style: TextStyle;
}

/**
 * Union of all element types. Extend here when adding image/shape support.
 */
export type SlideElement = TextElement;

// ─── Slide ───────────────────────────────────────────────────────────────────

export interface Slide {
  id: string;
  deckId: string;
  /** Zero-based position within the deck */
  order: number;
  layout: LayoutId;
  backgroundColor: string;
  elements: SlideElement[];
}

// ─── Deck ────────────────────────────────────────────────────────────────────

export interface Deck {
  id: string;
  title: string;
  themeColor: string;
  createdAt: number;
  updatedAt: number;
  /**
   * Ordered slide IDs — kept for fast in-memory ordering.
   * The durable source of truth for order is Slide.order.
   */
  slideIds: string[];
}
