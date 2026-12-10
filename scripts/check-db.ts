// Valide les livres d'un fichier json-server : node scripts/check-db.ts [fichier]
import { readFileSync } from "node:fs";
import { z } from "zod";
import { BookSchema } from "../src/features/books/api/schemas.ts";

const file = process.argv[2] ?? "db.json";
const db = JSON.parse(readFileSync(file, "utf8")) as { books?: unknown[] };
const books = db.books ?? [];

let refused = 0;
books.forEach((book, index) => {
  const result = BookSchema.safeParse(book);
  if (!result.success) {
    refused++;
    const id =
      typeof book === "object" && book !== null && "id" in book ? book.id : "?";
    console.log(`\nLivre n°${index + 1} (id ${String(id)}) refusé :`);
    console.log(z.prettifyError(result.error));
  }
});

const valid = books.length - refused;
console.log(`\n${file} : ${valid} livres valides, ${refused} refusés.`);
process.exitCode = refused > 0 ? 1 : 0;
