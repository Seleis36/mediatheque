import { useState } from "react";
import { BookGrid } from "./components/BookGrid";
import { CatalogFilters } from "./components/CatalogFilters";
import { ErrorView } from "./components/ErrorView";
import { Panel } from "./components/Panel";
import { Spinner } from "./components/Spinner";
import { visibleBooks, type Filters } from "./domain/filters";
import { useBooks } from "./hooks/useBooks";

export default function App() {
  const [filters, setFilters] = useState<Filters>({ q: "", genre: "tous", sort: "title" });
  const { state, retry } = useBooks(filters.genre);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <Panel title="Catalogue">
        <CatalogFilters
          filters={filters}
          onChange={(changes) => setFilters((previous) => ({ ...previous, ...changes }))}
        />
        {state.status === "loading" && <Spinner />}
        {state.status === "error" && <ErrorView error={state.error} onRetry={retry} />}
        {state.status === "success" && <Results books={visibleBooks(state.books, filters)} />}
      </Panel>
    </div>
  );
}

function Results({ books }: { books: Parameters<typeof BookGrid>[0]["books"] }) {
  return (
    <>
      <p>
        {books.length} livre{books.length > 1 ? "s" : ""}
      </p>
      <BookGrid books={books} />
    </>
  );
}
