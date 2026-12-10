import { copyFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// server.mjs relit db.json à chaque requête : on repart des données d'origine.
test.beforeEach(() => copyFileSync("db.seed.json", "db.json"));
test.afterAll(() => copyFileSync("db.seed.json", "db.json"));

test("Tom emprunte Fondation, le retrouve dans ses emprunts, puis le rend", async ({ page }) => {
  await page.goto("/emprunts");
  await expect(page).toHaveURL("/login?redirect=%2Femprunts");

  await page.getByLabel("E-mail").fill("tom@mediatheque.fr");
  await page.getByLabel("Mot de passe").fill("tom");
  await page.getByRole("button", { name: "Se connecter" }).click();

  await expect(page.getByRole("heading", { name: "Mes emprunts" })).toBeVisible();
  const loansLink = page.getByRole("link", { name: /Mes emprunts/ });
  await expect(loansLink).toHaveText("Mes emprunts2");

  await page.getByRole("link", { name: "Catalogue" }).click();
  await page.getByRole("searchbox", { name: "Titre" }).fill("fondation");
  await expect(page.getByText("1 livre", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Voir la fiche" }).click();

  await expect(page.getByRole("heading", { name: "Fondation" })).toBeVisible();
  await page.getByRole("button", { name: "Emprunter" }).click();
  await expect(
    page.getByText("Vous avez emprunté ce livre : à rendre dans 21 jours."),
  ).toBeVisible();
  await expect(loansLink).toHaveText("Mes emprunts3");

  await loansLink.click();
  const row = page.getByRole("main").getByRole("listitem").filter({ hasText: "Fondation" });
  await expect(row).toContainText("À rendre dans 21 jours");
  await row.getByRole("button", { name: "Rendre" }).click();

  await expect(page.getByRole("main").getByRole("link", { name: "Fondation" })).toHaveCount(0);
  await expect(page.getByText("« Fondation » a bien été rendu.")).toBeVisible();
  await expect(loansLink).toHaveText("Mes emprunts2");
});

test("le catalogue est paginé et filtré par le serveur", async ({ page }) => {
  await page.goto("/catalogue?genre=sf&sort=-year");
  await expect(page.getByText("6 livres")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Neuromancien");

  await page.goto("/catalogue");
  await expect(page.getByText("Page 1 sur 4")).toBeVisible();
  await page.getByRole("button", { name: "Suivante" }).click();
  await expect(page).toHaveURL("/catalogue?page=2");
  await expect(page.getByText("Page 2 sur 4")).toBeVisible();
});

test("l'administratrice ajoute un livre", async ({ page }) => {
  await page.goto("/login?redirect=/admin");
  await page.getByLabel("E-mail").fill("admin@mediatheque.fr");
  await page.getByLabel("Mot de passe").fill("admin");
  await page.getByRole("button", { name: "Se connecter" }).click();

  await page.getByRole("button", { name: "Nouveau livre" }).click();
  const dialog = page.getByRole("dialog", { name: "Nouveau livre" });
  await dialog.getByLabel("Titre").fill("Les Fourmis");
  await dialog.getByLabel("Auteur").fill("Bernard Werber");
  await dialog.getByLabel("ISBN").fill("9782253063339");
  await dialog.getByLabel("Année").fill("1991");
  await dialog.getByLabel("Genre").selectOption("sf");
  await dialog.getByRole("button", { name: "Ajouter le livre" }).click();

  await expect(page.getByRole("heading", { name: "Les Fourmis" })).toBeVisible();
  await expect(dialog).toBeHidden();
});
