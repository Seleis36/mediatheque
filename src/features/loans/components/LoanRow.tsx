import { Link } from "react-router";
import { GenreBadge, type Book } from "@/features/books";
import { daysUntil, formatDate, formatDueIn } from "@/shared/lib/format";

type Props = {
  book: Book;
  onReturn: () => void;
};

export function LoanRow({ book, onReturn }: Props) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
      <Link to={`/catalogue/${book.id}`} className="font-semibold underline">
        {book.title}
      </Link>
      <GenreBadge genre={book.genre} />
      {book.dueDate !== null && <DueDate dueDate={book.dueDate} />}
      <button type="button" className="ml-auto rounded border px-3 py-1" onClick={onReturn}>
        Rendre
      </button>
    </li>
  );
}

function DueDate({ dueDate }: { dueDate: string }) {
  const late = daysUntil(dueDate) < 0;
  const label = late ? "En retard :" : "À rendre";
  return (
    <span className={late ? "font-medium text-red-700" : ""}>
      {label} {formatDueIn(dueDate)} ({formatDate(dueDate)})
    </span>
  );
}
