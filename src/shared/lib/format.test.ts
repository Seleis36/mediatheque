import { describe, expect, test } from "vitest";
import { addDays, daysUntil, formatCount, formatDate, formatDueIn, toIsoDate } from "./format";

const today = new Date(2026, 11, 10, 15, 0); // 10 décembre 2026, 15 h (heure de Paris)

describe("formatDate", () => {
  test("écrit une date ISO en français", () => {
    expect(formatDate("2026-12-09")).toBe("9 décembre 2026");
    expect(formatDate("2027-01-01")).toBe("1 janvier 2027");
  });
});

describe("daysUntil", () => {
  test("compte les jours à venir et passés", () => {
    expect(daysUntil("2026-12-24", today)).toBe(14);
    expect(daysUntil("2026-12-05", today)).toBe(-5);
    expect(daysUntil("2026-12-10", today)).toBe(0);
  });

  test("ignore l'heure de la journée", () => {
    expect(daysUntil("2026-12-11", new Date(2026, 11, 10, 0, 5))).toBe(1);
    expect(daysUntil("2026-12-11", new Date(2026, 11, 10, 23, 55))).toBe(1);
  });
});

describe("formatDueIn", () => {
  test("formule le délai en français", () => {
    expect(formatDueIn("2026-12-11", today)).toBe("demain");
    expect(formatDueIn("2026-12-24", today)).toBe("dans 14 jours");
    expect(formatDueIn("2026-12-07", today)).toBe("il y a 3 jours");
  });
});

describe("addDays", () => {
  test("renvoie une nouvelle date sans modifier celle reçue", () => {
    const date = new Date(2026, 11, 10);
    const later = addDays(date, 21);
    expect(later).not.toBe(date);
    expect(date).toEqual(new Date(2026, 11, 10));
    expect(toIsoDate(later)).toBe("2026-12-31");
  });

  test("traverse le passage à l'heure d'été", () => {
    expect(toIsoDate(addDays(new Date(2026, 2, 28), 2))).toBe("2026-03-30");
  });
});

describe("toIsoDate", () => {
  test("utilise les composantes locales, même à 0 h 30", () => {
    expect(toIsoDate(new Date(2026, 0, 1, 0, 30))).toBe("2026-01-01");
  });
});

describe("formatCount", () => {
  const forms = { one: "livre", other: "livres" };

  test("suit les règles du pluriel français", () => {
    expect(formatCount(0, forms)).toBe("0 livre");
    expect(formatCount(1, forms)).toBe("1 livre");
    expect(formatCount(2, forms)).toBe("2 livres");
    expect(formatCount(1_000_000, forms)).toBe("1000000 livres");
  });

  test("en anglais, 0 est au pluriel", () => {
    expect(new Intl.PluralRules("fr").select(0)).toBe("one");
    expect(new Intl.PluralRules("en").select(0)).toBe("other");
  });
});
