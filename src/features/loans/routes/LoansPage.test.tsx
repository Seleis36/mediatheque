import { screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { lea } from "@/test/handlers";
import { renderApp } from "@/test/render-app";
import { server } from "@/test/server";

function loanRow(title: string) {
  const row = screen.getByRole("link", { name: title }).closest("li");
  if (!row) throw new Error(`Ligne introuvable : ${title}`);
  return row;
}

test("liste les emprunts, dont un en retard", async () => {
  renderApp("/emprunts", { user: lea });

  expect(await screen.findByRole("link", { name: "Dune" })).toBeInTheDocument();
  expect(within(loanRow("Le Seigneur des anneaux")).getByText(/En retard/)).toBeInTheDocument();
});

test("le retour est optimiste : le livre disparaît avant la réponse du serveur", async () => {
  server.use(
    http.patch("*/api/books/:id", async () => {
      await delay("infinite");
    }),
  );
  const { user } = renderApp("/emprunts", { user: lea });
  await screen.findByRole("link", { name: "Dune" });

  await user.click(within(loanRow("Dune")).getByRole("button", { name: "Rendre" }));

  expect(screen.queryByRole("link", { name: "Dune" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Le Seigneur des anneaux" })).toBeInTheDocument();
});

test("si le retour échoue, le livre revient dans la liste", async () => {
  server.use(
    http.patch("*/api/books/:id", () =>
      HttpResponse.json({ error: "server_error" }, { status: 500 }),
    ),
  );
  const { user } = renderApp("/emprunts", { user: lea });
  await screen.findByRole("link", { name: "Dune" });

  await user.click(within(loanRow("Dune")).getByRole("button", { name: "Rendre" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Le retour a échoué : le livre est revenu dans la liste.",
  );
  expect(screen.getByRole("link", { name: "Dune" })).toBeInTheDocument();
});
