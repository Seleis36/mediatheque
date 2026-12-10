import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { bookQueries } from "../api/queries";
import type { Book } from "../api/schemas";
import { Availability } from "./Availability";
import { GenreBadge } from "./GenreBadge";

export function BookCard({ book }: { book: Book }) {
  const [showDetails, setShowDetails] = useState(false);
  const queryClient = useQueryClient();
  // Précharge la fiche dès l'intention (survol ou focus du lien).
  const prefetch = () => void queryClient.prefetchQuery(bookQueries.detail(book.id));

  return (
    <article className="grid gap-2 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">{book.title}</h2>
      <GenreBadge genre={book.genre} />
      <p>{book.author}</p>
      <Availability book={book} />
      <Link
        to={`/catalogue/${book.id}`}
        className="w-fit text-sm font-medium underline"
        onMouseEnter={prefetch}
        onFocus={prefetch}
      >
        Voir la fiche
      </Link>
      <button
        type="button"
        className="w-fit text-sm underline"
        aria-expanded={showDetails}
        onClick={() => setShowDetails((shown) => !shown)}
      >
        {showDetails ? "Moins d'infos" : "Plus d'infos"}
      </button>
      {showDetails && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
          <dt>Année</dt>
          <dd>{book.year}</dd>
          <dt>ISBN</dt>
          <dd>{book.isbn}</dd>
        </dl>
      )}
    </article>
  );
}
