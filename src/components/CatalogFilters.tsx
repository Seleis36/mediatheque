import { GENRE_LABELS, GENRES } from "@/domain/book";
import { parseGenre, parseSort, type Filters } from "@/domain/filters";

type Props = {
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
};

export function CatalogFilters({ filters, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-4">
      <label className="grid gap-1">
        Titre
        <input
          type="search"
          className="rounded border px-2 py-1"
          value={filters.q}
          onChange={(event) => onChange({ q: event.target.value })}
        />
      </label>
      <label className="grid gap-1">
        Genre
        <select
          className="rounded border px-2 py-1"
          value={filters.genre}
          onChange={(event) => onChange({ genre: parseGenre(event.target.value) })}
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
          className="rounded border px-2 py-1"
          value={filters.sort}
          onChange={(event) => onChange({ sort: parseSort(event.target.value) })}
        >
          <option value="title">Titre (A → Z)</option>
          <option value="-year">Plus récents</option>
        </select>
      </label>
    </div>
  );
}
