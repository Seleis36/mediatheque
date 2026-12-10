import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { CatalogSearch } from "../search";
import { fetchBook, fetchBooks, fetchBorrowedBy } from "./books";

export const bookQueries = {
  all: () => ["books"] as const,
  list: (filters: CatalogSearch) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "list", filters],
      queryFn: () => fetchBooks(filters),
      placeholderData: keepPreviousData,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "detail", id],
      queryFn: () => fetchBook(id),
    }),
  /** B2 : les livres les plus récents, par pages de VITE_PAGE_SIZE, pour une liste infinie. */
  newest: () =>
    infiniteQueryOptions({
      queryKey: [...bookQueries.all(), "newest"],
      queryFn: ({ pageParam }) =>
        fetchBooks({ q: "", genre: "tous", sort: "-year", page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: (lastPage, _pages, lastPageParam) =>
        lastPageParam < lastPage.pages ? lastPageParam + 1 : undefined,
    }),
  borrowedBy: (userId: string) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "borrowedBy", userId],
      queryFn: () => fetchBorrowedBy(userId),
    }),
};
