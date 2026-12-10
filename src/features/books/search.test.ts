import { describe, expect, test } from "vitest";
import { DEFAULT_PARAMS, parseCatalogSearch } from "./search";

const parse = (query: string) => parseCatalogSearch(new URLSearchParams(query));

describe("parseCatalogSearch", () => {
  test("une URL vide donne les valeurs par défaut", () => {
    expect(parse("")).toEqual({ q: "", genre: "tous", sort: "title", page: 1 });
  });

  test("lit des paramètres valides", () => {
    expect(parse("q=%20dune%20&genre=sf&sort=-year&page=2")).toEqual({
      q: "dune",
      genre: "sf",
      sort: "-year",
      page: 2,
    });
  });

  test("remplace les valeurs invalides par les valeurs par défaut", () => {
    expect(parse("genre=poesie&page=-3&sort=prix")).toEqual({
      q: "",
      genre: "tous",
      sort: "title",
      page: 1,
    });
  });

  test("convertit la page en entier positif", () => {
    expect(parse("page=3").page).toBe(3);
    expect(parse("page=abc").page).toBe(1);
    expect(parse("page=1.5").page).toBe(1);
    expect(parse("page=0").page).toBe(1);
  });

  test("ignore les paramètres inconnus", () => {
    expect(parse("utm_source=mail")).toEqual(parse(""));
  });
});

test("DEFAULT_PARAMS contient les valeurs par défaut en chaînes", () => {
  expect(DEFAULT_PARAMS).toEqual({ q: "", genre: "tous", sort: "title", page: "1" });
});
