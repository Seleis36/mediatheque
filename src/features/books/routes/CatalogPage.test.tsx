import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp } from "@/test/render-app";
import { server } from "@/test/server";

test("affiche le catalogue", async () => {
  const { router } = renderApp("/");

  expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
  expect(screen.getByText("4 livres")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Le Petit Prince" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/catalogue");
});

test("filtre par genre et écrit le filtre dans l'URL", async () => {
  const { user, router } = renderApp("/catalogue");
  await screen.findByRole("heading", { name: "Dune" });

  await user.selectOptions(screen.getByLabelText("Genre"), "sf");

  expect(await screen.findByText("2 livres")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Le Petit Prince" })).not.toBeInTheDocument();
  expect(router.state.location.search).toBe("?genre=sf");
});

test("relit le filtre depuis l'URL", async () => {
  renderApp("/catalogue?genre=jeunesse&sort=-year");

  expect(await screen.findByText("1 livre")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Le Petit Prince" })).toBeInTheDocument();
  expect(screen.getByLabelText("Genre")).toHaveValue("jeunesse");
  expect(screen.getByLabelText("Tri")).toHaveValue("-year");
});

test("cherche par titre, sans écrire les valeurs par défaut dans l'URL", async () => {
  const { user, router } = renderApp("/catalogue?genre=sf");
  await screen.findByText("2 livres");

  await user.type(screen.getByLabelText("Titre"), "fond");
  await user.selectOptions(screen.getByLabelText("Genre"), "tous");

  expect(await screen.findByText("1 livre")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Fondation" })).toBeInTheDocument();
  expect(router.state.location.search).toBe("?q=fond");
});

test("affiche une erreur 500 et permet de réessayer", async () => {
  server.use(
    http.get("*/api/books", () => HttpResponse.json({ error: "server_error" }, { status: 500 }), {
      once: true,
    }),
  );
  const { user } = renderApp("/catalogue");

  expect(await screen.findByRole("alert")).toHaveTextContent("500");

  await user.click(screen.getByRole("button", { name: "Réessayer" }));
  expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
});

test("une fiche inexistante affiche une page 404 sous l'en-tête", async () => {
  renderApp("/catalogue/999");

  expect(await screen.findByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
  expect(screen.getByText("Ce livre n'existe pas.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Médiathèque" })).toBeInTheDocument();
});

test("une adresse inconnue affiche une page 404", async () => {
  renderApp("/nimportequoi");

  expect(await screen.findByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
  expect(screen.getByText("Cette adresse ne mène nulle part.")).toBeInTheDocument();
});

test("la recherche n'envoie qu'une requête après la saisie (debounce)", async () => {
  const titles: string[] = [];
  server.events.on("request:start", ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname === "/api/books") titles.push(url.searchParams.get("title:contains") ?? "");
  });
  const { user, router } = renderApp("/catalogue");
  await screen.findByText("4 livres");

  await user.type(screen.getByLabelText("Titre"), "fondation");

  expect(await screen.findByText("1 livre")).toBeInTheDocument();
  expect(router.state.location.search).toBe("?q=fondation");
  expect(titles).toEqual(["", "fondation"]);
  server.events.removeAllListeners();
});
