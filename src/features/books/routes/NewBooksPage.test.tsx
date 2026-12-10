import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { renderApp } from "@/test/render-app";

test("charge les nouveautés par paquets, du plus récent au plus ancien", async () => {
  vi.stubEnv("VITE_PAGE_SIZE", "3");
  const { user } = renderApp("/nouveautes");

  expect(await screen.findByText("3 livres affichés sur 4")).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
    "Dune",
    "Le Seigneur des anneaux",
    "Fondation",
  ]);

  await user.click(screen.getByRole("button", { name: "Charger plus" }));

  expect(await screen.findByText("4 livres affichés sur 4")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Le Petit Prince" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Charger plus" })).not.toBeInTheDocument();
  vi.unstubAllEnvs();
});
