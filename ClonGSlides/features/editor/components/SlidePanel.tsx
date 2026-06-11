'use client';

import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { useEditorStore } from '@/features/editor/store/editorStore';
import { SlideRepository } from '@/lib/db/repositories/slide.repository';
import type { Slide } from '@/types/domain';
import { randomId } from '@/lib/utils/id';

const slideRepo = new SlideRepository();

// ─── Individual sortable thumbnail ───────────────────────────────────────────

interface SlideThumbnailProps {
  slide: Slide;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function SlideThumbnail({
  slide,
  index,
  isSelected,
  onSelect,
  onDuplicate,
  onDelete,
}: SlideThumbnailProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: slide.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex cursor-pointer select-none flex-col gap-1 rounded-lg p-1.5 transition-colors ${
        isSelected
          ? 'bg-blue-600/20 ring-1 ring-blue-500'
          : 'hover:bg-gray-700/50'
      }`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
      aria-label={`Slide ${index + 1}`}
      aria-pressed={isSelected}
    >
      {/* Drag handle area — uses dnd-kit listeners */}
      <div
        {...attributes}
        {...listeners}
        className="absolute left-0 top-0 h-full w-4 cursor-grab touch-none rounded-l-lg"
        onClick={(e) => e.stopPropagation()}
        aria-label="Drag to reorder"
      />

      {/* Mini preview */}
      <div
        className="ml-4 h-16 w-full rounded overflow-hidden shadow-sm"
        style={{ backgroundColor: slide.backgroundColor || '#ffffff' }}
        aria-hidden
      >
        {/* Show text element snippets */}
        <div className="flex h-full flex-col justify-center gap-1 px-2 py-1">
          {slide.elements
            .filter((el) => el.type === 'text' && el.content)
            .slice(0, 2)
            .map((el) => (
              <p
                key={el.id}
                className="truncate text-[7px] leading-tight"
                style={{ color: '#333' }}
              >
                {el.content}
              </p>
            ))}
        </div>
      </div>

      {/* Slide number */}
      <span className="ml-4 text-[10px] text-gray-400">{index + 1}</span>

      {/* Action buttons — visible on hover */}
      <div
        className="absolute right-1 top-1 hidden flex-col gap-0.5 group-hover:flex"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onDuplicate}
          className="rounded bg-gray-700 px-1.5 py-0.5 text-[9px] text-gray-300 hover:bg-gray-600"
          title="Duplicate slide"
          tabIndex={-1}
        >
          Dup
        </button>
        <button
          onClick={onDelete}
          className="rounded bg-red-900/70 px-1.5 py-0.5 text-[9px] text-red-300 hover:bg-red-800/70"
          title="Delete slide"
          tabIndex={-1}
        >
          Del
        </button>
      </div>
    </div>
  );
}

// ─── Background color picker (T-21) — lives at the bottom of SlidePanel ─────

function BackgroundColorPicker() {
  const currentSlide = useEditorStore((s) => s.currentSlide);
  const updateSlide = useEditorStore((s) => s.updateSlide);
  const markDirty = useEditorStore((s) => s.markDirty);

  if (!currentSlide) return null;

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    updateSlide(currentSlide!.id, { backgroundColor: e.target.value });
    markDirty();
  }

  return (
    <div className="flex items-center gap-2 border-t border-gray-700 px-3 py-2">
      <label
        htmlFor="slide-bg-color"
        className="text-xs text-gray-400 whitespace-nowrap"
      >
        Background
      </label>
      <input
        id="slide-bg-color"
        type="color"
        value={currentSlide.backgroundColor || '#ffffff'}
        onChange={handleChange}
        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
        title="Slide background color"
      />
    </div>
  );
}

// ─── SlidePanel container ─────────────────────────────────────────────────────

export function SlidePanel() {
  const slides = useEditorStore((s) => s.slides);
  const currentSlide = useEditorStore((s) => s.currentSlide);
  const currentDeck = useEditorStore((s) => s.currentDeck);
  const setCurrentSlide = useEditorStore((s) => s.setCurrentSlide);
  const addSlide = useEditorStore((s) => s.addSlide);
  const deleteSlide = useEditorStore((s) => s.deleteSlide);
  const reorderSlides = useEditorStore((s) => s.reorderSlides);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  );

  function createBlankSlide(order: number): Slide {
    return {
      id: randomId(),
      deckId: currentDeck?.id ?? '',
      order,
      layout: 'title-body',
      backgroundColor: '#ffffff',
      elements: [],
    };
  }

  function handleAddSlide() {
    const insertAfterOrder = currentSlide ? currentSlide.order : slides.length - 1;
    const newOrder = insertAfterOrder + 1;

    // Shift orders for slides after the insertion point
    const reindexed = slides.map((s) =>
      s.order >= newOrder ? { ...s, order: s.order + 1 } : s,
    );

    const newSlide = createBlankSlide(newOrder);

    // Reconstruct sorted array
    const newSlides = [...reindexed, newSlide].sort((a, b) => a.order - b.order);

    // Apply all updates via reorderSlides then add the new slide through store
    // We use addSlide on the new slide and update existing via reorderSlides combo.
    // Simpler: set all slides via reorderSlides then ensure new slide is in the list.
    reorderSlides(newSlides);
    setCurrentSlide(newSlide);
  }

  function handleDuplicate(slide: Slide) {
    const newOrder = slide.order + 1;
    const reindexed = slides.map((s) =>
      s.order >= newOrder ? { ...s, order: s.order + 1 } : s,
    );
    const duplicate: Slide = {
      ...slide,
      id: randomId(),
      order: newOrder,
      // Deep-copy elements with new IDs
      elements: slide.elements.map((el) => ({ ...el, id: randomId() })),
    };
    const newSlides = [...reindexed, duplicate].sort((a, b) => a.order - b.order);
    reorderSlides(newSlides);
    setCurrentSlide(duplicate);
  }

  function handleDelete(slideId: string) {
    deleteSlide(slideId);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = slides.findIndex((s) => s.id === active.id);
    const newIndex = slides.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(slides, oldIndex, newIndex).map((s, i) => ({
      ...s,
      order: i,
    }));

    reorderSlides(reordered);

    // Persist the new order immediately (not waiting for auto-save debounce)
    try {
      await slideRepo.bulkUpsert(reordered);
    } catch (err) {
      console.error('[SlidePanel] reorder persist failed:', err);
    }
  }

  return (
    <aside className="flex w-48 flex-shrink-0 flex-col border-r border-gray-700 bg-gray-800">
      {/* Scrollable slide list */}
      <div className="flex-1 overflow-y-auto p-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={slides.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-1">
              {slides.map((slide, i) => (
                <SlideThumbnail
                  key={slide.id}
                  slide={slide}
                  index={i}
                  isSelected={currentSlide?.id === slide.id}
                  onSelect={() => setCurrentSlide(slide)}
                  onDuplicate={() => handleDuplicate(slide)}
                  onDelete={() => handleDelete(slide.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {slides.length === 0 && (
          <p className="mt-4 text-center text-[10px] text-gray-500">
            No slides yet
          </p>
        )}
      </div>

      {/* Add slide button */}
      <div className="border-t border-gray-700 p-2">
        <button
          onClick={handleAddSlide}
          className="w-full rounded-md bg-gray-700 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:bg-gray-600 active:bg-gray-500"
          aria-label="Add slide"
        >
          + Add slide
        </button>
      </div>

      {/* T-21: Background color picker */}
      <BackgroundColorPicker />
    </aside>
  );
}
