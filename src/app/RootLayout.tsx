import { Suspense } from "react";
import { Link, NavLink, Outlet, useNavigation } from "react-router";
import { useAuthStore, UserMenu } from "@/features/auth";
import { LoanCount } from "@/features/loans";
import { ThemeToggle } from "@/features/theme";
import { Spinner } from "@/shared/ui/Spinner";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "font-semibold underline" : "";

export function RootLayout() {
  const navigation = useNavigation();
  const user = useAuthStore((state) => state.user);

  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-0 h-0.5 bg-primary ${navigation.state === "loading" ? "" : "invisible"}`}
      />
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 p-4">
          <Link to="/" className="text-xl font-bold">
            Médiathèque
          </Link>
          <nav className="flex gap-4">
            <NavLink to="/catalogue" className={navLinkClass}>
              Catalogue
            </NavLink>
            {user && (
              <NavLink to="/emprunts" className={navLinkClass}>
                Mes emprunts
                <LoanCount userId={user.id} />
              </NavLink>
            )}
            {user?.role === "admin" && (
              <NavLink to="/admin" className={navLinkClass}>
                Administration
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <UserMenu />
            <ThemeToggle />
          </div>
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
