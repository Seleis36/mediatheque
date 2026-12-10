import { Suspense } from "react";
import { Link, NavLink, Outlet, useNavigation } from "react-router";
import { Spinner } from "@/shared/ui/Spinner";

export function RootLayout() {
  const navigation = useNavigation();

  return (
    <div className="min-h-screen">
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-0 h-0.5 bg-primary ${navigation.state === "loading" ? "" : "invisible"}`}
      />
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center gap-6 p-4">
          <Link to="/" className="text-xl font-bold">
            Médiathèque
          </Link>
          <nav className="flex gap-4">
            <NavLink
              to="/catalogue"
              className={({ isActive }) => (isActive ? "font-semibold underline" : "")}
            >
              Catalogue
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
