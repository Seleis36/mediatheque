import { Link } from "react-router";
import { GenreBadge, type Book } from "@/features/books";
import { daysUntil, formatDate, formatDueIn } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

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
      <Button variant="outline" className="ml-auto" onClick={onReturn}>
        Rendre
      </Button>
    </li>
  );
}

function DueDate({ dueDate }: { dueDate: string }) {
  const late = daysUntil(dueDate) < 0;
  return (
    <span className={cn("text-muted-foreground", late && "font-medium text-destructive")}>
      {late ? "En retard :" : "À rendre"} {formatDueIn(dueDate)} ({formatDate(dueDate)})
    </span>
  );
}
