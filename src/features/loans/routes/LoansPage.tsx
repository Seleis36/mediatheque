import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCurrentUser } from "@/features/auth";
import { bookQueries, useReturnBook } from "@/features/books";
import { Panel } from "@/shared/ui/Panel";
import { LoanRow } from "../components/LoanRow";

export function LoansPage() {
  const user = useCurrentUser();
  const { data: books } = useSuspenseQuery(bookQueries.borrowedBy(user.id));
  const returnBook = useReturnBook(user.id);

  return (
    <Panel title="Mes emprunts">
      {returnBook.isError && (
        <p role="alert" className="text-destructive">
          Le retour a échoué : le livre est revenu dans la liste.
        </p>
      )}
      {books.length === 0 ? (
        <p>Vous n'avez aucun emprunt en cours.</p>
      ) : (
        <ul className="grid gap-3">
          {books.map((book) => (
            <LoanRow key={book.id} book={book} onReturn={() =>
                returnBook.mutate(book.id, {
                  onSuccess: () => toast.success(`« ${book.title} » a bien été rendu.`),
                })
              } />
          ))}
        </ul>
      )}
    </Panel>
  );
}
