import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
export const Route = createFileRoute("/_authenticated/student")({
  component: () => <AppShell requireRole="student"><Outlet /></AppShell>,
});
