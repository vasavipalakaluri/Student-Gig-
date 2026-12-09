import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
export const Route = createFileRoute("/_authenticated/client")({
  component: () => <AppShell requireRole="client"><Outlet /></AppShell>,
});
