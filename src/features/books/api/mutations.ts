import { useMutation, useQueryClient } from "@tanstack/react-query";
import { borrowBook, createBook, returnBook } from "./books";
import { bookQueries } from "./queries";

export function useBorrowBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) => borrowBook(id, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() }),
  });
}

/** Retour optimiste : le livre quitte la liste des emprunts avant la réponse du serveur. */
export function useReturnBook(userId: string) {
  const queryClient = useQueryClient();
  const { queryKey } = bookQueries.borrowedBy(userId);

  return useMutation({
    mutationFn: (id: string) => returnBook(id),
    onMutate: async (id) => {
      // Une requête en vol ne doit pas écraser la mise à jour optimiste en arrivant.
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (books) => books?.filter((book) => book.id !== id));
      return { previous };
    },
    onError: (_error, _id, result) => {
      if (result?.previous) queryClient.setQueryData(queryKey, result.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() }),
  });
}

export function useCreateBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBook,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() }),
  });
}
