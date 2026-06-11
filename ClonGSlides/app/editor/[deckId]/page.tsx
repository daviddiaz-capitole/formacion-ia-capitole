import { DeckEditor } from '@/features/editor/components/DeckEditor';

interface EditorPageProps {
  params: Promise<{ deckId: string }>;
}

export default async function EditorPage({ params }: EditorPageProps) {
  const { deckId } = await params;
  return <DeckEditor deckId={deckId} />;
}
