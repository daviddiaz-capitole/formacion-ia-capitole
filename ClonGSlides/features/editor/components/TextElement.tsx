'use client';

import { useRef, useState } from 'react';
import type { TextElement as TextElementType } from '@/types/domain';

interface TextElementProps {
  element: TextElementType;
  onUpdate: (patch: Partial<Pick<TextElementType, 'content'>>) => void;
}

export function TextElement({ element, onUpdate }: TextElementProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(element.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleClick() {
    setDraft(element.content);
    setEditing(true);
    // Focus is set via autoFocus on the textarea
  }

  function handleBlur() {
    setEditing(false);
    if (draft !== element.content) {
      onUpdate({ content: draft });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Escape cancels edit without saving
    if (e.key === 'Escape') {
      setDraft(element.content);
      setEditing(false);
    }
    // Enter without Shift confirms edit
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      textareaRef.current?.blur();
    }
  }

  const isEmpty = !element.content.trim();

  const textStyle: React.CSSProperties = {
    fontSize: element.style.fontSize ?? 16,
    fontWeight: element.style.bold ? 700 : 400,
    textAlign: element.style.align ?? 'left',
    color: element.style.color ?? 'inherit',
  };

  if (editing) {
    return (
      <textarea
        ref={textareaRef}
        className="h-full w-full resize-none bg-transparent outline-none ring-1 ring-blue-400/60 rounded px-1 leading-relaxed"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        style={textStyle}
        autoFocus
        aria-label="Edit text"
      />
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      className={`h-full w-full cursor-text rounded px-1 leading-relaxed hover:ring-1 hover:ring-blue-400/40 transition-shadow ${
        isEmpty ? 'text-gray-400/50 italic' : ''
      }`}
      style={textStyle}
      aria-label={isEmpty ? 'Click to add text' : element.content}
    >
      {isEmpty ? 'Click to add text' : element.content}
    </div>
  );
}
