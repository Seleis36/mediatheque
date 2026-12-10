export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : "Une erreur est survenue.";
  return (
    <div role="alert" className="grid gap-2 rounded-xl border border-red-300 p-4 text-red-800">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="w-fit rounded border px-3 py-1" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}
