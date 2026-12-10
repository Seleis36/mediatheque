import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { renderApp } from "@/test/render-app";

test("page privée -> connexion -> retour à la page demandée", async () => {
  const { user, router } = renderApp("/emprunts");

  expect(await screen.findByRole("heading", { name: "Connexion" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/login");
  expect(router.state.location.search).toBe("?redirect=%2Femprunts");

  await user.type(screen.getByLabelText("E-mail"), "lea@mediatheque.fr");
  await user.type(screen.getByLabelText("Mot de passe"), "lea");
  await user.click(screen.getByRole("button", { name: "Se connecter" }));

  expect(await screen.findByRole("heading", { name: "Mes emprunts" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/emprunts");
  expect(await screen.findByRole("link", { name: "Dune" })).toBeInTheDocument();
  expect(screen.getByText("Léa Martin")).toBeInTheDocument();
});

test("mauvais mot de passe : message d'erreur et e-mail conservé", async () => {
  const { user, router } = renderApp("/login");

  await user.type(await screen.findByLabelText("E-mail"), "lea@mediatheque.fr");
  await user.type(screen.getByLabelText("Mot de passe"), "faux");
  await user.click(screen.getByRole("button", { name: "Se connecter" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou mot de passe incorrect.");
  expect(screen.getByLabelText("E-mail")).toHaveValue("lea@mediatheque.fr");
  expect(router.state.location.pathname).toBe("/login");
});

test("refuse une redirection vers un autre site", async () => {
  const { user, router } = renderApp("/login?redirect=https://example.com");

  await user.type(await screen.findByLabelText("E-mail"), "lea@mediatheque.fr");
  await user.type(screen.getByLabelText("Mot de passe"), "lea");
  await user.click(screen.getByRole("button", { name: "Se connecter" }));

  expect(await screen.findByRole("heading", { name: "Catalogue" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/catalogue");
});
