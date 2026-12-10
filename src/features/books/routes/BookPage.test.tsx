import { act, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { lea } from "@/test/handlers";
import { renderApp } from "@/test/render-app";

test("un visiteur est invité à se connecter pour emprunter", async () => {
  renderApp("/catalogue/12");

  expect(await screen.findByRole("heading", { name: "Fondation" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Se connecter pour emprunter" })).toHaveAttribute(
    "href",
    "/login?redirect=%2Fcatalogue%2F12",
  );
});

test("un lecteur emprunte un livre disponible", async () => {
  const { user } = renderApp("/catalogue/12", { user: lea });
  await screen.findByRole("heading", { name: "Fondation" });

  await user.click(screen.getByRole("button", { name: "Emprunter" }));

  expect(
    await screen.findByText("Vous avez emprunté ce livre : à rendre dans 21 jours."),
  ).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Emprunter" })).not.toBeInTheDocument();
  expect(await screen.findByText("« Fondation » est à vous pour 21 jours.")).toBeInTheDocument();
});

test("le serveur refuse un 4e emprunt", async () => {
  const { user, router } = renderApp("/catalogue/12", { user: lea });
  await screen.findByRole("heading", { name: "Fondation" });
  await user.click(screen.getByRole("button", { name: "Emprunter" }));
  await screen.findByText(/Vous avez emprunté ce livre/);

  await act(() => router.navigate("/catalogue/25"));
  await screen.findByRole("heading", { name: "Le Petit Prince" });
  await user.click(screen.getByRole("button", { name: "Emprunter" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Vous avez déjà 3 emprunts : rendez un livre d'abord.",
  );
});
