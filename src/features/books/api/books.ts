import { z } from "zod";
import { BookSchema } from "./schemas";
import type { CatalogSearch } from "../search";
import { http } from "@/shared/api/http";

export const BookPageSchema = z.object({
  data: z.array(BookSchema),
  items: z.number(),
  pages: z.number(),
});

export function fetchBooks({ q, genre, sort, page }: CatalogSearch) {
  const params = new URLSearchParams({
    _page: String(page),
    _per_page: import.meta.env.VITE_PAGE_SIZE,
    _sort: sort,
  });
  if (q !== "") params.set("title:contains", q);
  if (genre !== "tous") params.set("genre", genre);
  return http(`/books?${params}`, BookPageSchema);
}

export function fetchBook(id: string) {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema);
}
