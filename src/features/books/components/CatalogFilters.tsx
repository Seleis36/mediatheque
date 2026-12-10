import { useEffect, useState } from "react";
import { GENRE_LABELS, GENRES } from "../api/schemas";
import type { CatalogSearch } from "../search";

export type SearchChanges = Partial<Record<keyof CatalogSearch, string>>;
export type ChangeOptions = { replace?: boolean };

type Props = {
  search: CatalogSearch;
  onChange: (changes: SearchChanges, options?: ChangeOptions) => void;
};

/** Délai sans frappe avant d'écrire la recherche dans l'URL (et donc d'envoyer la requête). */
export const SEARCH_DEBOUNCE_MS = 300;

export function CatalogFilters({ search, onChange }: Props) {
  // B1 : la saisie vit dans un state local, l'URL n'est écrite qu'après 300 ms sans frappe.
  const [draft, setDraft] = useState(search.q);
  const [syncedQ, setSyncedQ] = useState(search.q);

  // L'URL a changé sans nous (précédent / suivant, lien) : la saisie la suit.
  // Ajustement pendant le rendu, sans effet : https://react.dev/learn/you-might-not-need-an-effect
  if (search.q !== syncedQ) {
    setSyncedQ(search.q);
    setDraft(search.q);
  }

  // Le minuteur est relancé à chaque frappe, et à chaque nouveau onChange : il appelle
  // toujours la version à jour (un onChange capturé avant un changement de genre
  // réécrirait l'ancien genre dans l'URL).
  useEffect(() => {
    if (draft === search.q) return;
    const timer = window.setTimeout(
      () => onChange({ q: draft, page: "1" }, { replace: true }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [draft, search.q, onChange]);

  return (
    <div className="flex flex-wrap gap-4">
      <label className="grid gap-1">
        Titre
        <input
          type="search"
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <label className="grid gap-1">
        Genre
        <select
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={search.genre}
          onChange={(event) => onChange({ genre: event.target.value, page: "1" })}
        >
          <option value="tous">Tous les genres</option>
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {GENRE_LABELS[genre]}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        Tri
        <select
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={search.sort}
          onChange={(event) => onChange({ sort: event.target.value, page: "1" })}
        >
          <option value="title">Titre (A → Z)</option>
          <option value="-year">Plus récents</option>
        </select>
      </label>
    </div>
  );
}
