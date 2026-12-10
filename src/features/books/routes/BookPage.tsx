import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { HttpError } from "@/shared/api/http";
import { bookQueries } from "../api/queries";
import { Availability } from "../components/Availability";
import { ErrorView } from "@/shared/ui/ErrorView";
import { GenreBadge } from "../components/GenreBadge";
import { Spinner } from "@/shared/ui/Spinner";

export function BookPage() {
  const { bookId = "" } = useParams();
  const query = useQuery(bookQueries.detail(bookId));

  if (query.isPending) return <Spinner label="Chargement du livre…" />;
  if (query.isError) {
    if (query.error instanceof HttpError && query.error.status === 404) {
      return <p>Ce livre n'existe pas.</p>;
    }
    return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  }

  const book = query.data;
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
      <Availability book={book} />
    </article>
  );
}
