import { useQuery } from "@tanstack/react-query";
import { bookQueries } from "@/features/books";

export function LoanCount({ userId }: { userId: string }) {
  const { data } = useQuery(bookQueries.borrowedBy(userId));
  if (data === undefined) return null;
  return (
    <span className="ml-1 rounded-full bg-neutral-200 px-1.5 text-xs text-neutral-900">
      {data.length}
    </span>
  );
}
