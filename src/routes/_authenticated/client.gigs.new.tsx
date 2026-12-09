import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/layout/AppShell";
import { GigForm } from "@/components/client/GigForm";
export const Route = createFileRoute("/_authenticated/client/gigs/new")({
  component: () => (<div><PageHeader title="Post a new gig" description="Describe your project to attract the right students." /><GigForm /></div>),
});
