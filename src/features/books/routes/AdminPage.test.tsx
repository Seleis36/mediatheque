import { screen, waitFor, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { admin, lea } from "@/test/handlers";
import { renderApp } from "@/test/render-app";

async function openForm(user: ReturnType<typeof renderApp>["user"]) {
  await user.click(await screen.findByRole("button", { name: "Nouveau livre" }));
  return screen.findByRole("dialog", { name: "Nouveau livre" });
}

test("un lecteur est redirigé vers le catalogue", async () => {
  const { router } = renderApp("/admin", { user: lea });

  expect(await screen.findByRole("heading", { name: "Catalogue" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/catalogue");
});

test("un formulaire vide affiche les erreurs sur les champs", async () => {
  const { user } = renderApp("/admin", { user: admin });
  const dialog = await openForm(user);

  await user.click(within(dialog).getByRole("button", { name: "Ajouter le livre" }));

  expect(await within(dialog).findByText("Titre obligatoire")).toBeInTheDocument();
  expect(within(dialog).getByText("Auteur obligatoire")).toBeInTheDocument();
  expect(within(dialog).getByText("L'ISBN compte 13 chiffres")).toBeInTheDocument();
  expect(within(dialog).getByText("Année obligatoire")).toBeInTheDocument();
  expect(within(dialog).getByLabelText("Titre")).toHaveAttribute("aria-invalid", "true");
  expect(within(dialog).getByLabelText("Titre")).toHaveAccessibleDescription("Titre obligatoire");
});

async function fillForm(
  user: ReturnType<typeof renderApp>["user"],
  dialog: HTMLElement,
  isbn: string,
) {
  await user.type(within(dialog).getByLabelText("Titre"), "Les Fourmis");
  await user.type(within(dialog).getByLabelText("Auteur"), "Bernard Werber");
  await user.type(within(dialog).getByLabelText("ISBN"), isbn);
  await user.type(within(dialog).getByLabelText("Année"), "1991");
  await user.selectOptions(within(dialog).getByLabelText("Genre"), "sf");
  await user.click(within(dialog).getByRole("button", { name: "Ajouter le livre" }));
}

test("un ISBN déjà présent est signalé sur son champ", async () => {
  const { user } = renderApp("/admin", { user: admin });
  const dialog = await openForm(user);

  await fillForm(user, dialog, "9782625276015"); // l'ISBN de Dune

  expect(await within(dialog).findByText("Cet ISBN est déjà au catalogue")).toBeInTheDocument();
  expect(within(dialog).getByLabelText("ISBN")).toHaveAttribute("aria-invalid", "true");
});

test("la création ferme la modale et ouvre la fiche du livre", async () => {
  const { user, router } = renderApp("/admin", { user: admin });
  const dialog = await openForm(user);

  await fillForm(user, dialog, "9782253063339");

  expect(await screen.findByRole("heading", { name: "Les Fourmis" })).toBeInTheDocument();
  expect(router.state.location.pathname).toMatch(/^\/catalogue\/\d+$/);
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
