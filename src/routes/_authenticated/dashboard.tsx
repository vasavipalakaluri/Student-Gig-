import { createFileRoute, Navigate } from "@tanstack/react-router";
import { FullPageLoader } from "@/components/shared/States";
import { dashboardPath, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Page });

function Page() {
  const { loading, role } = useAuth();
  if (loading || !role) return <FullPageLoader />;
  return <Navigate to={dashboardPath(role)} replace />;
}
