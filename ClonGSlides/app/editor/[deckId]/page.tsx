import Link from 'next/link';

interface EditorPageProps {
  params: Promise<{ deckId: string }>;
}

export default async function EditorPage({ params }: EditorPageProps) {
  const { deckId } = await params;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-950 text-gray-100">
      <p className="text-lg font-medium text-gray-400">
        Editor coming in PR-4
      </p>
      <p className="font-mono text-xs text-gray-600">deckId: {deckId}</p>
      <Link
        href="/"
        className="mt-2 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-400 hover:border-gray-500 hover:text-gray-200 transition-colors"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
