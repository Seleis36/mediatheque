// Un mini json-server en mémoire, avec les mêmes règles métier que server.mjs.
import { http, HttpResponse } from "msw";
import type { User } from "@/features/auth";
import type { Book } from "@/features/books";

export const admin: User = {
  id: "u1",
  email: "admin@mediatheque.fr",
  name: "Camille Admin",
  role: "admin",
};

export const lea: User = {
  id: "u2",
  email: "lea@mediatheque.fr",
  name: "Léa Martin",
  role: "member",
};

const PASSWORDS: Record<string, { user: User; password: string }> = {
  [admin.email]: { user: admin, password: "admin" },
  [lea.email]: { user: lea, password: "lea" },
};

const LOAN_LIMIT = 3;

const SEED: readonly Book[] = [
  {
    id: "11",
    isbn: "9782625276015",
    title: "Dune",
    author: "Frank Herbert",
    genre: "sf",
    year: 1965,
    borrowedBy: "u2",
    dueDate: "2026-12-09",
  },
  {
    id: "12",
    isbn: "9782895559795",
    title: "Fondation",
    author: "Isaac Asimov",
    genre: "sf",
    year: 1951,
    borrowedBy: null,
    dueDate: null,
  },
  {
    id: "17",
    isbn: "9782842684655",
    title: "Le Seigneur des anneaux",
    author: "J. R. R. Tolkien",
    genre: "fantasy",
    year: 1954,
    borrowedBy: "u2",
    dueDate: "2026-11-20",
  },
  {
    id: "25",
    isbn: "9782962459577",
    title: "Le Petit Prince",
    author: "Antoine de Saint-Exupéry",
    genre: "jeunesse",
    year: 1943,
    borrowedBy: null,
    dueDate: null,
  },
];

let books: Book[] = [];
let nextId = 100;

export function resetBooks() {
  books = SEED.map((book) => ({ ...book }));
  nextId = 100;
}
resetBooks();

function compareBy(sort: string) {
  const desc = sort.startsWith("-");
  const field = (desc ? sort.slice(1) : sort) as keyof Book;
  return (a: Book, b: Book) => {
    const x = a[field] ?? "";
    const y = b[field] ?? "";
    const order = x < y ? -1 : x > y ? 1 : 0;
    return desc ? -order : order;
  };
}

export const handlers = [
  http.get("*/api/books", ({ request }) => {
    const params = new URL(request.url).searchParams;
    let result = books.filter((book) => {
      const q = params.get("title:contains");
      const genre = params.get("genre");
      const borrowedBy = params.get("borrowedBy");
      return (
        (q === null || book.title.toLowerCase().includes(q.toLowerCase())) &&
        (genre === null || book.genre === genre) &&
        (borrowedBy === null || book.borrowedBy === borrowedBy)
      );
    });
    const sort = params.get("_sort");
    if (sort) result = result.toSorted(compareBy(sort));

    const page = params.get("_page");
    if (page === null) return HttpResponse.json(result);

    const perPage = Number(params.get("_per_page") ?? 10);
    const pages = Math.max(1, Math.ceil(result.length / perPage));
    const current = Number(page);
    return HttpResponse.json({
      first: 1,
      prev: current > 1 ? current - 1 : null,
      next: current < pages ? current + 1 : null,
      last: pages,
      pages,
      items: result.length,
      data: result.slice((current - 1) * perPage, current * perPage),
    });
  }),

  http.get("*/api/books/:id", ({ params }) => {
    const book = books.find((b) => b.id === params.id);
    return book ? HttpResponse.json(book) : HttpResponse.json({}, { status: 404 });
  }),

  http.post("*/api/books", async ({ request }) => {
    const body = (await request.json()) as Omit<Book, "id" | "borrowedBy" | "dueDate">;
    if (books.some((b) => b.isbn === body.isbn)) {
      return HttpResponse.json({ error: "isbn_taken" }, { status: 409 });
    }
    const book: Book = { ...body, id: String(nextId++), borrowedBy: null, dueDate: null };
    books.push(book);
    return HttpResponse.json(book, { status: 201 });
  }),

  http.patch("*/api/books/:id", async ({ params, request }) => {
    const body = (await request.json()) as Partial<Book>;
    const book = books.find((b) => b.id === params.id);
    if (!book) return HttpResponse.json({ error: "not_found" }, { status: 404 });
    if (body.borrowedBy) {
      if (book.borrowedBy) {
        return HttpResponse.json({ error: "already_borrowed" }, { status: 409 });
      }
      if (books.filter((b) => b.borrowedBy === body.borrowedBy).length >= LOAN_LIMIT) {
        return HttpResponse.json({ error: "loan_limit" }, { status: 409 });
      }
    }
    Object.assign(book, body, { id: book.id });
    return HttpResponse.json(book);
  }),

  http.post("*/api/login", async ({ request }) => {
    const { email, password } = (await request.json()) as { email: string; password: string };
    const account = PASSWORDS[email];
    return account && account.password === password
      ? HttpResponse.json(account.user)
      : HttpResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }),
];
