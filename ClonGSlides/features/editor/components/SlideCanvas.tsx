'use client';

import { useEditorStore } from '@/features/editor/store/editorStore';
import { getLayout } from '@/lib/layout/layouts';
import { getElementEntry } from '@/features/editor/elements/registry';
import { TextElement } from './TextElement';
import type { SlideElement, TextElement as TextElementType } from '@/types/domain';

// Ensure element registry entries are registered
import '@/features/editor/elements/registry';

// Canvas dimensions — 16:9 at 960px wide
const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 540;

export function SlideCanvas() {
  const currentSlide = useEditorStore((s) => s.currentSlide);
  const updateSlide = useEditorStore((s) => s.updateSlide);
  const updateElement = useEditorStore((s) => s.updateElement);
  const markDirty = useEditorStore((s) => s.markDirty);

  if (!currentSlide) {
    return (
      <div className="flex flex-1 items-center justify-center bg-gray-900">
        <p className="text-sm text-gray-500">No slide selected</p>
      </div>
    );
  }

  const layout = getLayout(currentSlide.layout);

  function getElementForSlot(slotId: string): SlideElement | undefined {
    return currentSlide!.elements.find((el) => el.slot === slotId);
  }

  function handleSlotClick(slotId: string) {
    // Only add if slot is empty
    const existing = getElementForSlot(slotId);
    if (existing) return;

    const entry = getElementEntry('text');
    if (!entry) return;

    const newElement = entry.createDefault(slotId);
    const updatedElements = [...currentSlide!.elements, newElement];
    updateSlide(currentSlide!.id, { elements: updatedElements });
    markDirty();
  }

  function handleElementUpdate(
    elementId: string,
    patch: Partial<SlideElement>,
  ) {
    updateElement(currentSlide!.id, elementId, patch);
    markDirty();
  }

  // Build the CSS grid template from the layout
  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateAreas: layout.gridTemplateAreas,
    gridTemplateRows: `repeat(${layout.slots.length}, 1fr)`,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    backgroundColor: currentSlide.backgroundColor || '#ffffff',
  };

  return (
    <div className="flex flex-1 items-center justify-center overflow-auto bg-gray-900 p-8">
      {/* Outer wrapper keeps the 16:9 canvas centred and adds visual polish */}
      <div
        className="relative rounded shadow-2xl ring-1 ring-white/10 overflow-hidden select-none"
        style={gridStyle}
        aria-label="Slide canvas"
      >
        {layout.slots.map((slot) => {
          const element = getElementForSlot(slot.id);

          return (
            <div
              key={slot.id}
              style={{ gridArea: slot.gridArea }}
              className="relative min-h-0 overflow-hidden p-4"
              onClick={() => !element && handleSlotClick(slot.id)}
              role={!element ? 'button' : undefined}
              tabIndex={!element ? 0 : undefined}
              onKeyDown={
                !element
                  ? (e) => e.key === 'Enter' && handleSlotClick(slot.id)
                  : undefined
              }
              aria-label={!element ? `Add text to ${slot.id} slot` : undefined}
            >
              {element ? (
                element.type === 'text' ? (
                  <TextElement
                    element={element as TextElementType}
                    onUpdate={(patch) =>
                      handleElementUpdate(element.id, patch)
                    }
                  />
                ) : null
              ) : (
                /* Empty slot hint */
                <div className="pointer-events-none flex h-full items-center justify-center">
                  <span className="rounded border border-dashed border-gray-300/20 px-3 py-1 text-xs text-gray-400/40">
                    Click to add text
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
