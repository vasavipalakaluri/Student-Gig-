import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, ExternalLink, MessageSquare, Star } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { EmptyState, FullPageLoader } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { PortfolioItem } from "@/routes/_authenticated/student.portfolio";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { portfolioQuery, reviewsQuery } from "@/lib/queries";
import { timeAgo } from "@/lib/format";

export const Route = createFileRoute("/students/$studentId")({
  head: () => ({ meta: [
    { title: "Student profile — Student Gig" },
    { name: "description", content: "Skills, portfolio and reviews of a Student Gig freelancer." },
    { property: "og:title", content: "Student profile — Student Gig" },
    { property: "og:description", content: "View this student's portfolio and reviews." },
    { property: "og:type", content: "profile" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Page,
});

function Page() {
  const { studentId } = Route.useParams();
  const { user } = useAuth();
  const profile = useQuery({ queryKey: ["profile", studentId], queryFn: async () => (await supabase.from("profiles").select("*").eq("id", studentId).maybeSingle()).data });
  const pf = useQuery(portfolioQuery(studentId));
  const reviews = useQuery(reviewsQuery(studentId));
  const completed = useQuery({ queryKey: ["completed-count", studentId], queryFn: async () => (await supabase.from("applications").select("*", { count: "exact", head: true }).eq("student_id", studentId).eq("status", "completed")).count ?? 0 });
  if (profile.isLoading) return <PublicLayout><FullPageLoader /></PublicLayout>;
  const p = profile.data;
  if (!p) return <PublicLayout><div className="container-page py-12"><EmptyState title="Profile not found" /></div></PublicLayout>;
  const r = reviews.data ?? [];
  const avg = r.length ? (r.reduce((s, x) => s + x.rating, 0) / r.length).toFixed(1) : null;
  const done = completed.data ?? r.length;

  return (
    <PublicLayout>
      <div className="container-page space-y-8 py-10">
        <div className="flex flex-col gap-6 rounded-3xl border bg-card p-6 shadow-card sm:flex-row sm:items-center">
          <UserAvatar path={p.avatar_url} name={p.full_name} className="size-24 text-2xl" />
          <div className="flex-1">
            <h1 className="flex items-center gap-2 text-2xl font-bold">{p.full_name}{p.is_verified && <BadgeCheck className="size-5 text-brand-blue" />}</h1>
            {p.headline && <p className="text-muted-foreground">{p.headline}</p>}
            <p className="mt-1 text-sm text-muted-foreground">{[p.college, p.course, p.academic_year, p.company].filter(Boolean).join(" · ")}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <span><b>{done}</b> completed gigs</span>
              <span className="flex items-center gap-1"><Star className="size-4 fill-current text-warning" /> {avg ?? "No ratings"} {avg && `(${r.length})`}</span>
            </div>
          </div>
          {user && user.id !== p.id && <Button asChild variant="outline"><Link to="/messages" search={{ to: p.id }}><MessageSquare /> Message</Link></Button>}
        </div>
        {p.bio && <section><h2 className="text-lg font-bold">About</h2><p className="mt-2 whitespace-pre-line text-muted-foreground">{p.bio}</p></section>}
        {p.skills.length > 0 && <section><h2 className="text-lg font-bold">Skills</h2><div className="mt-2 flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className="rounded-full bg-primary-soft px-3 py-1 text-sm text-accent-foreground">{s}</span>)}</div></section>}
        {p.portfolio_links.length > 0 && <section><h2 className="text-lg font-bold">Links</h2><ul className="mt-2 space-y-1">{p.portfolio_links.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{l} <ExternalLink className="inline size-3" /></a></li>)}</ul></section>}
        <section><h2 className="mb-3 text-lg font-bold">Portfolio</h2>
          {!pf.data?.length ? <p className="text-sm text-muted-foreground">No projects yet.</p> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{pf.data.map((x) => <PortfolioItem key={x.id} item={x} />)}</div>}
        </section>
        <section><h2 className="mb-3 text-lg font-bold">Reviews</h2>
          {!r.length ? <p className="text-sm text-muted-foreground">No reviews yet.</p> : <div className="space-y-3">{r.map((x) => (
            <div key={x.id} className="rounded-2xl border bg-card p-4">
              <div className="flex gap-0.5 text-warning">{Array.from({ length: x.rating }).map((_, i) => <Star key={i} className="size-4 fill-current" />)}</div>
              {x.comment && <p className="mt-2 text-sm">{x.comment}</p>}
              <p className="mt-2 text-xs text-muted-foreground">{(x.reviewer as { full_name: string } | null)?.full_name} · {(x.gig as { title: string } | null)?.title} · {timeAgo(x.created_at)}</p>
            </div>
          ))}</div>}
        </section>
      </div>
    </PublicLayout>
  );
}
