// API publique de la feature « books » : le reste de l'application n'importe que d'ici.
export { bookQueries } from "./api/queries";
export type { Book } from "./api/schemas";
export { GenreBadge } from "./components/GenreBadge";
export { BookPage } from "./routes/BookPage";
export { CatalogPage } from "./routes/CatalogPage";
export { NewBooksPage } from "./routes/NewBooksPage";
export { bookLoader } from "./routes/book-loader";
export { useReturnBook } from "./api/mutations";
export const loadAdminPage = () => import("./routes/AdminPage");
