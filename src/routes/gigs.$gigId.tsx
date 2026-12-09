import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  CalendarClock,
  Clock,
  Hourglass,
  Lock,
  Wallet,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { EmptyState } from "@/components/shared/States";
import { GigStatusBadge, ApplicationStatusBadge } from "@/components/shared/StatusBadge";
import { ApplicationTracker } from "@/components/shared/ApplicationTracker";
import { ApplyForm } from "@/components/gigs/ApplyForm";
import { ReportDialog } from "@/components/gigs/ReportDialog";
import { GigCard } from "@/components/gigs/GigCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { gigQuery, GIG_SELECT, type Gig } from "@/lib/queries";
import { daysLeft, formatBudget, formatDate, timeAgo } from "@/lib/format";
import { useSavedGigs } from "@/hooks/use-saved-gigs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/gigs/$gigId")({
  head: () => ({
    meta: [
      { title: "Gig details — Student Gig" },
      { name: "description", content: "View the full project brief, budget and deadline, and apply as a student freelancer." },
      { property: "og:title", content: "Gig details — Student Gig" },
      { property: "og:description", content: "A freelance project open to college students on Student Gig." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GigDetailPage,
});

function GigDetailPage() {
  const { gigId } = Route.useParams();
  const { data: gig, isLoading } = useQuery(gigQuery(gigId));

  return (
    <PublicLayout>
      <div className="container-page py-8">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/gigs">
            <ArrowLeft /> Back to gigs
          </Link>
        </Button>
        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        ) : !gig ? (
          <EmptyState
            icon={<Briefcase className="size-6" />}
            title="Gig not found"
            description="This gig may have been removed by the client or our moderation team."
            action={
              <Button asChild>
                <Link to="/gigs">Browse open gigs</Link>
              </Button>
            }
          />
        ) : (
          <GigDetail gig={gig} />
        )}
      </div>
    </PublicLayout>
  );
}

function GigDetail({ gig }: { gig: Gig }) {
  const { user, role } = useAuth();
  const { isSaved, toggle } = useSavedGigs();
  const saved = isSaved(gig.id);
  const left = daysLeft(gig.deadline);

  const myApp = useQuery({
    queryKey: ["my-application", gig.id, user?.id],
    enabled: !!user && role === "student",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .eq("gig_id", gig.id)
        .eq("student_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const similar = useQuery({
    queryKey: ["similar-gigs", gig.id],
    enabled: !!gig.category_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gigs")
        .select(GIG_SELECT)
        .eq("status", "open")
        .eq("category_id", gig.category_id!)
        .neq("id", gig.id)
        .limit(3);
      if (error) throw error;
      return data as unknown as Gig[];
    },
  });

  const facts = [
    { icon: Wallet, label: "Budget", value: formatBudget(gig.budget, gig.project_type) },
    { icon: Briefcase, label: "Project type", value: gig.project_type === "hourly" ? "Hourly" : "Fixed price" },
    { icon: CalendarClock, label: "Deadline", value: formatDate(gig.deadline) },
    { icon: Hourglass, label: "Duration", value: gig.duration ?? "Flexible" },
  ];

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        <article className="rounded-2xl border bg-card p-6 shadow-card sm:p-8 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="soft">
              <CategoryIcon name={gig.category?.icon} /> {gig.category?.name ?? "General"}
            </Badge>
            <GigStatusBadge status={gig.status} />
            <span className="text-xs text-muted-foreground">Posted {timeAgo(gig.created_at)}</span>
          </div>
          <h1 className="mt-4 text-2xl font-bold sm:text-3xl">{gig.title}</h1>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-xl bg-muted/60 p-3">
                <f.icon className="size-4 text-primary" />
                <p className="mt-2 text-xs text-muted-foreground">{f.label}</p>
                <p className="text-sm font-semibold">{f.value}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-8 text-lg font-semibold">Project description</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{gig.description}</p>

          <h2 className="mt-8 text-lg font-semibold">Required skills</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {gig.skills.map((s) => (
              <span key={s} className="rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-accent-foreground">
                {s}
              </span>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            {role !== "client" && (
              <Button variant="outline" size="sm" onClick={() => toggle(gig.id)}>
                <Bookmark className={cn(saved && "fill-current text-primary")} /> {saved ? "Saved" : "Save gig"}
              </Button>
            )}
            <ReportDialog gigId={gig.id} />
          </div>
        </article>

        <aside className="space-y-6">
          <div className="rounded-2xl border bg-card p-6 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">About the client</p>
            <div className="mt-4 flex items-center gap-3">
              <UserAvatar path={gig.client?.avatar_url} name={gig.client?.full_name} className="size-12" />
              <div>
                <p className="flex items-center gap-1 font-semibold">
                  {gig.client?.full_name}
                  {gig.client?.is_verified && <BadgeCheck className="size-4 text-brand-blue" />}
                </p>
                <p className="text-sm text-muted-foreground">{gig.client?.company ?? "Independent client"}</p>
              </div>
            </div>
            {left !== null && gig.status === "open" && (
              <p className="mt-4 flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
                <Clock className="size-4" />
                {left < 0 ? "Deadline has passed" : left === 0 ? "Due today" : `${left} days until deadline`}
              </p>
            )}
          </div>

          <ApplyPanel gig={gig} myApp={myApp.data} loading={myApp.isLoading} />
        </aside>
      </div>

      {!!similar.data?.length && (
        <section className="mt-14">
          <h2 className="text-xl font-bold">Similar gigs</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.data.map((g) => (
              <GigCard key={g.id} gig={g} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function ApplyPanel({
  gig,
  myApp,
  loading,
}: {
  gig: Gig;
  myApp: { status: string; created_at: string } | null | undefined;
  loading: boolean;
}) {
  const { user, role, profile } = useAuth();

  if (!user) {
    return (
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <h3 className="text-lg font-semibold">Interested in this gig?</h3>
        <p className="mt-1 text-sm text-muted-foreground">Sign in with your student account to send a proposal.</p>
        <div className="mt-4 flex flex-col gap-2">
          <Button asChild variant="hero">
            <Link to="/auth" search={{ redirect: `/gigs/${gig.id}` }}>
              Sign in to apply
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/register" search={{ role: "student" }}>
              Create a student account
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (role === "client") {
    return gig.client_id === user.id ? (
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <h3 className="text-lg font-semibold">This is your gig</h3>
        <p className="mt-1 text-sm text-muted-foreground">Review applicants and manage the project.</p>
        <Button asChild className="mt-4 w-full">
          <Link to="/client/gigs/$gigId" params={{ gigId: gig.id }}>
            Manage gig
          </Link>
        </Button>
      </div>
    ) : (
      <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground shadow-card">
        You're signed in as a client. Only student accounts can apply to gigs.
      </div>
    );
  }

  if (role === "admin") {
    return (
      <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground shadow-card">
        Admin view — manage this listing from the admin panel.
      </div>
    );
  }

  if (loading) return <Skeleton className="h-64 rounded-2xl" />;

  if (myApp) {
    return (
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Your application</h3>
          <ApplicationStatusBadge status={myApp.status} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Submitted {timeAgo(myApp.created_at)}</p>
        <div className="mt-5">
          <ApplicationTracker status={myApp.status} />
        </div>
        <Button asChild variant="outline" className="mt-5 w-full">
          <Link to="/student/applications">Track all applications</Link>
        </Button>
      </div>
    );
  }

  if (gig.status !== "open") {
    return (
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <Lock className="size-5 text-muted-foreground" />
        <h3 className="mt-2 font-semibold">Applications closed</h3>
        <p className="mt-1 text-sm text-muted-foreground">This gig is no longer accepting new applications.</p>
      </div>
    );
  }

  if (profile?.is_suspended) {
    return (
      <div className="rounded-2xl border border-destructive/20 bg-destructive-soft p-6 text-sm text-destructive">
        Your account is suspended, so you can't apply to gigs right now.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-card">
      <h3 className="text-lg font-semibold">Apply for this gig</h3>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">You can apply once per gig, so make it count.</p>
      <ApplyForm gigId={gig.id} gigSkills={gig.skills} />
    </div>
  );
}
