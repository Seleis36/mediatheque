import { GENRE_LABELS, GENRES } from "../api/schemas";
import type { CatalogSearch } from "../search";

export type SearchChanges = Partial<Record<keyof CatalogSearch, string>>;
export type ChangeOptions = { replace?: boolean };

type Props = {
  search: CatalogSearch;
  onChange: (changes: SearchChanges, options?: ChangeOptions) => void;
};

export function CatalogFilters({ search, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-4">
      <label className="grid gap-1">
        Titre
        <input
          type="search"
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={search.q}
          onChange={(event) =>
            onChange({ q: event.target.value, page: "1" }, { replace: true })
          }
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
