import { describe, expect, test } from "vitest";
import { z } from "zod";
import { BookInputSchema, BookSchema, isValidIsbn13 } from "./schemas";

describe("isValidIsbn13", () => {
  test("accepte un ISBN dont la clé est juste", () => {
    expect(isValidIsbn13("9782253063339")).toBe(true);
    expect(isValidIsbn13("9782625276015")).toBe(true);
  });

  test("refuse une clé fausse ou un format invalide", () => {
    expect(isValidIsbn13("9782253063338")).toBe(false);
    expect(isValidIsbn13("978225306333")).toBe(false);
    expect(isValidIsbn13("978225306333X")).toBe(false);
  });
});

const valid = {
  isbn: "9782253063339",
  title: "Les Fourmis",
  author: "Bernard Werber",
  genre: "sf",
  year: 1991,
};

function fieldErrors(input: unknown) {
  const result = BookInputSchema.safeParse(input);
  if (result.success) throw new Error("La saisie aurait dû être refusée");
  return z.flattenError(result.error).fieldErrors;
}

describe("BookInputSchema", () => {
  test("accepte une saisie valide et retire les espaces", () => {
    expect(BookInputSchema.parse({ ...valid, title: "  Les Fourmis " }).title).toBe(
      "Les Fourmis",
    );
  });

  test("donne un message en français pour chaque champ vide", () => {
    expect(fieldErrors({ isbn: "", title: " ", author: "", genre: "poesie", year: NaN })).toEqual(
      {
        isbn: ["L'ISBN compte 13 chiffres"],
        title: ["Titre obligatoire"],
        author: ["Auteur obligatoire"],
        genre: ["Genre inconnu"],
        year: ["Année obligatoire"],
      },
    );
  });

  test("donne les mêmes messages pour des champs absents", () => {
    expect(fieldErrors({})).toMatchObject({
      isbn: ["L'ISBN compte 13 chiffres"],
      title: ["Titre obligatoire"],
      author: ["Auteur obligatoire"],
      year: ["Année obligatoire"],
    });
  });

  test("vérifie la clé de contrôle de l'ISBN", () => {
    expect(fieldErrors({ ...valid, isbn: "9782253063338" })).toEqual({
      isbn: ["Clé de contrôle invalide"],
    });
  });

  test("borne l'année", () => {
    expect(fieldErrors({ ...valid, year: 1449 }).year).toHaveLength(1);
    expect(fieldErrors({ ...valid, year: new Date().getFullYear() + 1 }).year).toHaveLength(1);
    expect(fieldErrors({ ...valid, year: 1991.5 }).year).toHaveLength(1);
  });
});

describe("BookSchema", () => {
  test("valide une réponse de l'API", () => {
    const book = { ...valid, id: "1", borrowedBy: "u2", dueDate: "2026-12-09" };
    expect(BookSchema.parse(book)).toEqual(book);
  });

  test("refuse une date de retour qui n'est pas une date ISO", () => {
    const book = { ...valid, id: "1", borrowedBy: "u2", dueDate: "09/12/2026" };
    expect(BookSchema.safeParse(book).success).toBe(false);
  });
});
