import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/AppShell";
import { GigStatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState, ListSkeleton } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { clientGigsQuery } from "@/lib/queries";
import { formatBudget, formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/gigs/")({ component: Page });

function Page() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery(clientGigsQuery(user?.id));
  return (
    <div>
      <PageHeader title="My gigs" actions={<Button asChild variant="hero"><Link to="/client/gigs/new"><PlusCircle /> Post a gig</Link></Button>} />
      {isLoading ? <ListSkeleton /> : !data?.length ? <EmptyState title="No gigs posted yet" /> : (
        <div className="space-y-3">
          {data.map((g) => (
            <Link key={g.id} to="/client/gigs/$gigId" params={{ gigId: g.id }} className="card-hover flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5 shadow-soft">
              <div><p className="font-semibold">{g.title}</p><p className="text-sm text-muted-foreground">{formatBudget(g.budget, g.project_type)} · due {formatDate(g.deadline)} · {g.applications?.[0]?.count ?? 0} applicants</p></div>
              <GigStatusBadge status={g.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
