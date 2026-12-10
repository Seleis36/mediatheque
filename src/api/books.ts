import { z } from "zod";
import { BookSchema, type Genre } from "@/domain/book";
import { http } from "./http";

export function fetchBooksByGenre(genre: Genre | "tous") {
  const params = new URLSearchParams({ _sort: "title" });
  if (genre !== "tous") params.set("genre", genre);
  return http(`/books?${params}`, z.array(BookSchema));
}

export function fetchBook(id: string) {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema);
}
