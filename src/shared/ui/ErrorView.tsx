import { Button } from "./button";

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : "Une erreur est survenue.";
  return (
    <div
      role="alert"
      className="grid gap-2 rounded-xl border border-destructive/40 p-4 text-destructive"
    >
      <p>{message}</p>
      {onRetry && (
        <Button variant="outline" className="w-fit" onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}
