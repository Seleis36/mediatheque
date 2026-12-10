import { cn } from "@/shared/lib/utils";
import { GENRE_LABELS, type Genre } from "../api/schemas";

const GENRE_COLORS = {
  roman: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  policier: "bg-slate-200 text-slate-900 dark:bg-slate-700/60 dark:text-slate-100",
  sf: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100",
  fantasy: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100",
  bd: "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-100",
  jeunesse: "bg-lime-100 text-lime-900 dark:bg-lime-900/40 dark:text-lime-100",
  essai: "bg-teal-100 text-teal-900 dark:bg-teal-900/40 dark:text-teal-100",
} satisfies Record<Genre, string>;

export function GenreBadge({ genre, className }: { genre: Genre; className?: string }) {
  return (
    <span
      className={cn(
        "w-fit rounded-full px-2 py-0.5 text-xs font-medium",
        GENRE_COLORS[genre],
        className,
      )}
    >
      {GENRE_LABELS[genre]}
    </span>
  );
}
