import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/AppShell";
import { ApplicationStatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState, ListSkeleton } from "@/components/shared/States";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useAuth } from "@/lib/auth";
import { receivedApplicationsQuery } from "@/lib/queries";
import { timeAgo } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/applications")({ component: Page });

function Page() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery(receivedApplicationsQuery(user?.id));
  return (
    <div>
      <PageHeader title="Applications received" description="Open a gig to accept, reject or complete." />
      {isLoading ? <ListSkeleton /> : !data?.length ? <EmptyState title="No applications yet" /> : (
        <div className="space-y-3">{data.map((a) => (
          <Link key={a.id} to="/client/gigs/$gigId" params={{ gigId: a.gig_id }} className="card-hover flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-soft">
            <div className="flex min-w-0 items-center gap-3"><UserAvatar path={a.student?.avatar_url} name={a.student?.full_name} />
              <div className="min-w-0"><p className="truncate font-medium">{a.student?.full_name}</p><p className="truncate text-xs text-muted-foreground">{a.gig?.title} · {timeAgo(a.created_at)}</p></div></div>
            <ApplicationStatusBadge status={a.status} />
          </Link>
        ))}</div>
      )}
    </div>
  );
}
