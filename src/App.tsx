import { useState } from "react";
import { BookGrid } from "./components/BookGrid";
import { CatalogFilters } from "./components/CatalogFilters";
import { Panel } from "./components/Panel";
import { SAMPLE_BOOKS } from "./data/sample";
import { visibleBooks, type Filters } from "./domain/filters";

export default function App() {
  const [filters, setFilters] = useState<Filters>({ q: "", genre: "tous", sort: "title" });

  const books = visibleBooks(SAMPLE_BOOKS, filters);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <Panel title="Catalogue">
        <CatalogFilters
          filters={filters}
          onChange={(changes) => setFilters((previous) => ({ ...previous, ...changes }))}
        />
        <p>
          {books.length} livre{books.length > 1 ? "s" : ""}
        </p>
        <BookGrid books={books} />
      </Panel>
    </div>
  );
}
