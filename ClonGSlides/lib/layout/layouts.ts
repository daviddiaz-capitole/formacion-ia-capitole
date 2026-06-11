import type { Layout, LayoutId } from '@/types/domain';

/**
 * Registry of all supported slide layouts.
 * Each layout defines a CSS grid-template-areas string and the matching slots.
 */
export const LAYOUTS: Record<LayoutId, Layout> = {
  title: {
    id: 'title',
    label: 'Title',
    gridTemplateAreas: '"header" "footer"',
    slots: [
      { id: 'header', gridArea: 'header' },
      { id: 'footer', gridArea: 'footer' },
    ],
  },
  'title-body': {
    id: 'title-body',
    label: 'Title + Body',
    gridTemplateAreas: '"header" "body"',
    slots: [
      { id: 'header', gridArea: 'header' },
      { id: 'body', gridArea: 'body' },
    ],
  },
  'two-column': {
    id: 'two-column',
    label: 'Two Column',
    gridTemplateAreas: '"header header" "body footer"',
    slots: [
      { id: 'header', gridArea: 'header' },
      { id: 'body', gridArea: 'body' },
      { id: 'footer', gridArea: 'footer' },
    ],
  },
  blank: {
    id: 'blank',
    label: 'Blank',
    gridTemplateAreas: '"full"',
    slots: [{ id: 'full', gridArea: 'full' }],
  },
};

export function getLayout(id: LayoutId): Layout {
  return LAYOUTS[id];
}
