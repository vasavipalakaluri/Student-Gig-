import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, FileText, Loader, PlusCircle } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/AppShell";
import { ApplicationStatusBadge, GigStatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState, ListSkeleton } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { clientGigsQuery, receivedApplicationsQuery } from "@/lib/queries";
import { formatBudget, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/")({ component: Page });

function Page() {
  const { user, profile } = useAuth();
  const gigs = useQuery(clientGigsQuery(user?.id));
  const apps = useQuery(receivedApplicationsQuery(user?.id));
  const g = gigs.data ?? [];
  const a = apps.data ?? [];
  return (
    <div className="space-y-8">
      <PageHeader title={`Welcome, ${profile?.full_name?.split(" ")[0] ?? ""}`} description="Manage your gigs and applicants."
        actions={<Button asChild variant="hero"><Link to="/client/gigs/new"><PlusCircle /> Post a gig</Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Posted gigs" value={g.length} icon={Briefcase} />
        <StatCard label="Open gigs" value={g.filter((x) => x.status === "open").length} icon={Briefcase} tone="success" />
        <StatCard label="Active projects" value={g.filter((x) => x.status === "in_progress").length} icon={Loader} tone="blue" />
        <StatCard label="Applications received" value={a.length} icon={FileText} tone="warning" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="mb-3 font-bold">Recent applications</h2>
          {apps.isLoading ? <ListSkeleton rows={3} /> : a.length === 0 ? <p className="text-sm text-muted-foreground">No applications yet.</p> : a.slice(0, 6).map((x) => (
            <Link key={x.id} to="/client/gigs/$gigId" params={{ gigId: x.gig_id }} className="flex items-center justify-between border-b py-3 last:border-0 hover:text-primary">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{x.student?.full_name}</p><p className="truncate text-xs text-muted-foreground">{x.gig?.title} · {timeAgo(x.created_at)}</p></div>
              <ApplicationStatusBadge status={x.status} />
            </Link>
          ))}
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="mb-3 font-bold">Your gigs</h2>
          {gigs.isLoading ? <ListSkeleton rows={3} /> : g.length === 0 ? <EmptyState title="No gigs yet" action={<Button asChild><Link to="/client/gigs/new">Post your first gig</Link></Button>} /> : g.slice(0, 6).map((x) => (
            <Link key={x.id} to="/client/gigs/$gigId" params={{ gigId: x.id }} className="flex items-center justify-between border-b py-3 last:border-0 hover:text-primary">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{x.title}</p><p className="text-xs text-muted-foreground">{formatBudget(x.budget, x.project_type)} · {x.applications?.[0]?.count ?? 0} applicants</p></div>
              <GigStatusBadge status={x.status} />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
