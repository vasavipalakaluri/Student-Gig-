import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, MessageSquare, Pencil, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/AppShell";
import { ApplicationStatusBadge, GigStatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState, FullPageLoader } from "@/components/shared/States";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { APP_SELECT_FOR_CLIENT, gigQuery, type ClientApplication } from "@/lib/queries";
import { formatBudget, formatDate, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/gigs/$gigId/")({ component: Page });

function Page() {
  const { gigId } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const gig = useQuery(gigQuery(gigId));
  const apps = useQuery({
    queryKey: ["gig-applications", gigId],
    queryFn: async () => {
      const { data, error } = await supabase.from("applications").select(APP_SELECT_FOR_CLIENT).eq("gig_id", gigId).order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ClientApplication[];
    },
  });
  const reviews = useQuery({
    queryKey: ["gig-reviews", gigId],
    queryFn: async () => (await supabase.from("reviews").select("student_id").eq("gig_id", gigId)).data ?? [],
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["gig-applications", gigId] }); qc.invalidateQueries({ queryKey: ["gig", gigId] }); qc.invalidateQueries({ queryKey: ["gig-reviews", gigId] }); };

  const setStatus = async (id: string, status: "accepted" | "rejected" | "completed") => {
    const { error } = await supabase.from("applications").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Application ${status}`); refresh();
  };
  const setGigStatus = async (status: "open" | "closed") => {
    const { error } = await supabase.from("gigs").update({ status }).eq("id", gigId);
    if (error) { toast.error(error.message); return; }
    toast.success(status === "open" ? "Gig reopened" : "Gig closed"); refresh();
  };
  const remove = async () => {
    if (!confirm("Delete this gig and all its applications?")) return;
    const { error } = await supabase.from("gigs").delete().eq("id", gigId);
    if (error) { toast.error(error.message); return; }
    toast.success("Gig deleted"); qc.invalidateQueries(); navigate({ to: "/client/gigs" });
  };

  if (gig.isLoading) return <FullPageLoader />;
  const g = gig.data;
  if (!g) return <EmptyState title="Gig not found" />;
  const reviewed = new Set((reviews.data ?? []).map((r) => r.student_id));

  return (
    <div>
      <PageHeader title={g.title} description={`${formatBudget(g.budget, g.project_type)} · due ${formatDate(g.deadline)} · ${g.duration ?? ""}`}
        actions={<>
          <GigStatusBadge status={g.status} />
          <Button asChild variant="outline" size="sm"><Link to="/client/gigs/$gigId/edit" params={{ gigId }}><Pencil /> Edit</Link></Button>
          {g.status === "open" ? <Button variant="outline" size="sm" onClick={() => setGigStatus("closed")}>Close</Button>
            : g.status === "closed" && <Button variant="outline" size="sm" onClick={() => setGigStatus("open")}>Reopen</Button>}
          <Button variant="destructive" size="sm" onClick={remove}><Trash2 /> Delete</Button>
        </>} />
      <h2 className="mb-3 text-lg font-bold">Applicants ({apps.data?.length ?? 0})</h2>
      {!apps.data?.length ? <EmptyState title="No applicants yet" description="Students will appear here when they apply." /> : (
        <div className="space-y-4">
          {apps.data.map((a) => (
            <div key={a.id} className="rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <UserAvatar path={a.student?.avatar_url} name={a.student?.full_name} />
                  <div>
                    <Link to="/students/$studentId" params={{ studentId: a.student_id }} className="font-semibold hover:text-primary">{a.student?.full_name}</Link>
                    <p className="text-xs text-muted-foreground">{a.student?.college} · {a.student?.course} {a.student?.academic_year} · {timeAgo(a.created_at)}</p>
                  </div>
                </div>
                <ApplicationStatusBadge status={a.status} />
              </div>
              <p className="mt-4 whitespace-pre-line text-sm">{a.cover_letter}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{a.skills.map((s) => <span key={s} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">{s}</span>)}</div>
              <p className="mt-3 text-xs text-muted-foreground">Expected time: {a.expected_time}
                {a.portfolio_link && <> · <a href={a.portfolio_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Portfolio <ExternalLink className="inline size-3" /></a></>}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {a.status === "pending" && <><Button size="sm" variant="success" onClick={() => setStatus(a.id, "accepted")}><Check /> Accept</Button>
                  <Button size="sm" variant="outline" onClick={() => setStatus(a.id, "rejected")}><X /> Reject</Button></>}
                {a.status === "accepted" && <Button size="sm" onClick={() => setStatus(a.id, "completed")}><Check /> Mark completed</Button>}
                <Button asChild size="sm" variant="ghost"><Link to="/messages" search={{ to: a.student_id }}><MessageSquare /> Message</Link></Button>
              </div>
              {a.status === "completed" && !reviewed.has(a.student_id) && <ReviewBox gigId={gigId} studentId={a.student_id} onDone={refresh} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewBox({ gigId, studentId, onDone }: { gigId: string; studentId: string; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const submit = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("reviews").insert({ gig_id: gigId, student_id: studentId, reviewer_id: u.user.id, rating, comment: comment.trim().slice(0, 1000) || null });
    if (error) { toast.error(error.message); return; }
    toast.success("Review submitted"); onDone();
  };
  return (
    <div className="mt-4 rounded-xl bg-muted/60 p-4">
      <p className="text-sm font-semibold">Leave a review</p>
      <div className="mt-2 flex gap-1">{[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}><Star className={n <= rating ? "size-5 fill-current text-warning" : "size-5 text-muted-foreground"} /></button>
      ))}</div>
      <Textarea className="mt-2" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was working with this student?" />
      <Button size="sm" className="mt-2" onClick={submit}>Submit review</Button>
    </div>
  );
}
