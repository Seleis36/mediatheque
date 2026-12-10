import { Navigate, Outlet, useLocation } from "react-router";
import type { User } from "../api";
import { loginPath } from "../redirect";
import { useAuthStore } from "../store";

export function RequireAuth({ role }: { role?: User["role"] }) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to="/catalogue" replace />;
  }
  return <Outlet />;
}
