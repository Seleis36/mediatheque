type Props = {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
};

export function Pagination({ page, pages, onPageChange }: Props) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center gap-4">
      <button
        type="button"
        className="rounded border px-3 py-1 disabled:opacity-50"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Précédente
      </button>
      <span>
        Page {page} sur {pages}
      </span>
      <button
        type="button"
        className="rounded border px-3 py-1 disabled:opacity-50"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Suivante
      </button>
    </nav>
  );
}
