import { QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { App } from "@/app/App";
import { createRoutes } from "@/app/router";
import { useAuthStore, type User } from "@/features/auth";

export function renderApp(url: string, { user }: { user?: User } = {}) {
  if (user) useAuthStore.setState({ user });

  // Un client neuf par test : pas de cache partagé, et une erreur s'affiche tout de suite.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(createRoutes(queryClient), { initialEntries: [url] });

  render(<App queryClient={queryClient} router={router} />);
  return { router, queryClient, user: userEvent.setup() };
}
