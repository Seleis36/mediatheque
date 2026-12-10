import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { ErrorView } from "@/shared/ui/ErrorView";

export function RouteError() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <div className="grid gap-2">
        <h1 className="text-2xl font-bold">Page introuvable</h1>
        <p>{String(error.data)}</p>
        <Link to="/catalogue" className="underline">
          Retour au catalogue
        </Link>
      </div>
    );
  }
  return <ErrorView error={error} />;
}
