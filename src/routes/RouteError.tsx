import { useRouteError } from "react-router";
import { ErrorView } from "@/components/ErrorView";

export function RouteError() {
  const error = useRouteError();
  return <ErrorView error={error} />;
}
