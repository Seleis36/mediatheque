import type { Book } from "@/domain/book";
import { Availability } from "./Availability";
import { GenreBadge } from "./GenreBadge";

export function BookCard({ book }: { book: Book }) {
  return (
    <article className="grid gap-2 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">{book.title}</h2>
      <GenreBadge genre={book.genre} />
      <p>{book.author}</p>
      <Availability book={book} />
    </article>
  );
}
