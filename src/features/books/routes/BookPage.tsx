import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { loginPath, useAuthStore } from "@/features/auth";
import { HttpError } from "@/shared/api/http";
import { formatDueIn } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { useBorrowBook } from "../api/mutations";
import { bookQueries } from "../api/queries";
import { Availability } from "../components/Availability";
import { GenreBadge } from "../components/GenreBadge";

const BORROW_ERRORS: Record<string, string> = {
  already_borrowed: "Quelqu'un vient d'emprunter ce livre.",
  loan_limit: "Vous avez déjà 3 emprunts : rendez un livre d'abord.",
};

function borrowErrorMessage(error: unknown): string {
  if (error instanceof HttpError && error.status === 409 && error.code) {
    return BORROW_ERRORS[error.code] ?? "L'emprunt a été refusé.";
  }
  return "L'emprunt a échoué, réessayez.";
}

export function BookPage() {
  const { bookId = "" } = useParams();
  const { data: book } = useSuspenseQuery(bookQueries.detail(bookId));
  const user = useAuthStore((state) => state.user);
  const borrow = useBorrowBook();

  const borrowedByMe = user !== null && book.borrowedBy === user.id;

  return (
    <article className="grid gap-3">
      <Link to="/catalogue" className="text-sm underline">
        &lt;- Retour au catalogue
      </Link>
      <h1 className="text-2xl font-bold">{book.title}</h1>
      <GenreBadge genre={book.genre} />
      <p>
        {book.author}, {book.year}
      </p>
      {borrowedByMe ? (
        <p className="text-emerald-700 dark:text-emerald-400">
          Vous avez emprunté ce livre
          {book.dueDate !== null && ` : à rendre ${formatDueIn(book.dueDate)}`}.
        </p>
      ) : (
        <Availability book={book} />
      )}
      {book.borrowedBy === null &&
        (user ? (
          <Button
            className="w-fit"
            disabled={borrow.isPending}
            onClick={() =>
              borrow.mutate(
                { id: book.id, userId: user.id },
                { onSuccess: () => toast.success(`« ${book.title} » est à vous pour 21 jours.`) },
              )
            }
          >
            {borrow.isPending ? "Emprunt…" : "Emprunter"}
          </Button>
        ) : (
          <Link to={loginPath(`/catalogue/${book.id}`)} className="w-fit underline">
            Se connecter pour emprunter
          </Link>
        ))}
      {borrow.isError && (
        <p role="alert" className="text-destructive">
          {borrowErrorMessage(borrow.error)}
        </p>
      )}
    </article>
  );
}
