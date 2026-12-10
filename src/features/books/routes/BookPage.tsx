import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { bookQueries } from "../api/queries";
import { Availability } from "../components/Availability";
import { GenreBadge } from "../components/GenreBadge";

export function BookPage() {
  const { bookId = "" } = useParams();
  const { data: book } = useSuspenseQuery(bookQueries.detail(bookId));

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
