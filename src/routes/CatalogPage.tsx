import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { bookQueries } from "@/api/queries";
import { BookGrid } from "@/components/BookGrid";
import { CatalogFilters } from "@/components/CatalogFilters";
import { ErrorView } from "@/components/ErrorView";
import { Panel } from "@/components/Panel";
import { Spinner } from "@/components/Spinner";
import type { Book } from "@/domain/book";
import { visibleBooks, type Filters } from "@/domain/filters";

export function CatalogPage() {
  const [filters, setFilters] = useState<Filters>({ q: "", genre: "tous", sort: "title" });
  const query = useQuery(bookQueries.byGenre(filters.genre));

  return (
    <Panel title="Catalogue">
      <CatalogFilters
        filters={filters}
        onChange={(changes) => setFilters((previous) => ({ ...previous, ...changes }))}
      />
      {query.isPending && <Spinner />}
      {query.isError && <ErrorView error={query.error} onRetry={() => void query.refetch()} />}
      {query.isSuccess && <Results books={visibleBooks(query.data, filters)} />}
    </Panel>
  );
}

function Results({ books }: { books: readonly Book[] }) {
  return (
    <>
      <p>
        {books.length} livre{books.length > 1 ? "s" : ""}
      </p>
      <BookGrid books={books} />
    </>
  );
}
