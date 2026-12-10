import { useInfiniteQuery } from "@tanstack/react-query";
import { formatCount } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { ErrorView } from "@/shared/ui/ErrorView";
import { Panel } from "@/shared/ui/Panel";
import { Spinner } from "@/shared/ui/Spinner";
import { bookQueries } from "../api/queries";
import { BookGrid } from "../components/BookGrid";

export function NewBooksPage() {
  const query = useInfiniteQuery(bookQueries.newest());

  if (query.isPending) return <Spinner />;
  if (query.isError) {
    return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  }

  const books = query.data.pages.flatMap((page) => page.data);
  const total = query.data.pages[0]?.items ?? 0;

  return (
    <Panel title="Nouveautés">
      <p>
        {formatCount(books.length, { one: "livre affiché", other: "livres affichés" })} sur{" "}
        {total}
      </p>
      <BookGrid books={books} />
      {query.hasNextPage && (
        <Button
          variant="outline"
          className="w-fit"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Chargement…" : "Charger plus"}
        </Button>
      )}
    </Panel>
  );
}
