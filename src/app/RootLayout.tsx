import { Link, NavLink, Outlet } from "react-router";

export function RootLayout() {
  return (
    <div className="min-h-screen">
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
        <Outlet />
      </main>
    </div>
  );
}
