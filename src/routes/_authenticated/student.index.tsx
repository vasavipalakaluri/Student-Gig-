import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, FileText, ThumbsUp, Wallet } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/AppShell";
import { GigCard } from "@/components/gigs/GigCard";
import { EmptyState, ListSkeleton } from "@/components/shared/States";
import { ApplicationStatusBadge } from "@/components/shared/StatusBadge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { latestGigsQuery, myApplicationsQuery, notificationsQuery, portfolioQuery } from "@/lib/queries";
import { profileCompletion, recommendGigs } from "@/lib/profile";
import { formatMoney, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/student/")({ component: Page });

function Page() {
  const { user, profile } = useAuth();
  const apps = useQuery(myApplicationsQuery(user?.id));
  const gigs = useQuery(latestGigsQuery(60));
  const pf = useQuery(portfolioQuery(user?.id));
  const notes = useQuery(notificationsQuery(user?.id, 6));
  const list = apps.data ?? [];
  const applied = new Set(list.map((a) => a.gig_id));
  const open = (gigs.data ?? []).filter((g) => !applied.has(g.id));
  const recommended = recommendGigs(open, profile?.skills ?? [], 3);
  const completed = list.filter((a) => a.status === "completed");
  const earnings = completed.reduce((s, a) => s + Number(a.gig?.budget ?? 0), 0);
  const { percent, missing } = profileCompletion({ ...profile, portfolioCount: pf.data?.length ?? 0 });

  return (
    <div className="space-y-8">
      <PageHeader title={`Welcome back, ${profile?.full_name?.split(" ")[0] ?? "there"} 👋`} description="Here's what's happening with your gigs." />
      <div className="rounded-2xl border bg-card p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <p className="font-semibold">Profile completion</p>
          <span className="font-display text-xl font-bold text-primary">{percent}%</span>
        </div>
        <Progress value={percent} className="mt-3" />
        {missing.length > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">Next: {missing.slice(0, 3).join(" · ")}{" "}
            <Link to="/student/profile" className="font-medium text-primary hover:underline">Complete profile</Link></p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total applications" value={list.length} icon={FileText} />
        <StatCard label="Accepted" value={list.filter((a) => a.status === "accepted").length} icon={ThumbsUp} tone="blue" />
        <StatCard label="Completed projects" value={completed.length} icon={CheckCircle2} tone="success" />
        <StatCard label="Total earnings" value={formatMoney(earnings)} icon={Wallet} tone="warning" />
      </div>
      <section>
        <h2 className="mb-4 text-xl font-bold">Recommended for your skills</h2>
        {gigs.isLoading ? <ListSkeleton rows={2} /> : recommended.length ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{recommended.map((g) => <GigCard key={g.id} gig={g} />)}</div>
        ) : <EmptyState title="No matches yet" description="Add more skills to your profile to get recommendations." action={<Button asChild variant="outline"><Link to="/student/profile">Add skills</Link></Button>} />}
      </section>
      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Available gigs</h2><Button asChild variant="ghost" size="sm"><Link to="/gigs">See all</Link></Button></div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{open.slice(0, 3).map((g) => <GigCard key={g.id} gig={g} />)}</div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="mb-3 font-bold">Recent applications</h2>
          {list.length === 0 ? <p className="text-sm text-muted-foreground">You haven't applied yet.</p> : list.slice(0, 5).map((a) => (
            <div key={a.id} className="flex items-center justify-between border-b py-3 last:border-0">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{a.gig?.title}</p><p className="text-xs text-muted-foreground">{timeAgo(a.created_at)}</p></div>
              <ApplicationStatusBadge status={a.status} />
            </div>
          ))}
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="mb-3 font-bold">Recent activity</h2>
          {(notes.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No activity yet.</p> : notes.data!.map((n) => (
            <div key={n.id} className="border-b py-3 last:border-0"><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.body} · {timeAgo(n.created_at)}</p></div>
          ))}
        </section>
      </div>
    </div>
  );
}
