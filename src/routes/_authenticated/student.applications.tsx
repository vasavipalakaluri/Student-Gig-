import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/AppShell";
import { EmptyState, ListSkeleton } from "@/components/shared/States";
import { ApplicationStatusBadge } from "@/components/shared/StatusBadge";
import { ApplicationTracker } from "@/components/shared/ApplicationTracker";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { myApplicationsQuery } from "@/lib/queries";
import { formatBudget, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/student/applications")({ component: Page });

function Page() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(myApplicationsQuery(user?.id));
  const withdraw = async (id: string) => {
    if (!confirm("Withdraw this application?")) return;
    const { error } = await supabase.from("applications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Application withdrawn");
    qc.invalidateQueries({ queryKey: ["my-applications"] });
  };
  return (
    <div>
      <PageHeader title="My applications" description="Track the status of every gig you've applied to." />
      {isLoading ? <ListSkeleton /> : !data?.length ? (
        <EmptyState icon={<FileText className="size-6" />} title="No applications yet" action={<Button asChild><Link to="/gigs">Explore gigs</Link></Button>} />
      ) : (
        <div className="space-y-4">
          {data.map((a) => (
            <div key={a.id} className="rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link to="/gigs/$gigId" params={{ gigId: a.gig_id }} className="font-semibold hover:text-primary">{a.gig?.title}</Link>
                  <p className="text-sm text-muted-foreground">{a.gig?.client?.company || a.gig?.client?.full_name} · {a.gig && formatBudget(a.gig.budget, a.gig.project_type)} · applied {timeAgo(a.created_at)}</p>
                </div>
                <ApplicationStatusBadge status={a.status} />
              </div>
              <div className="mt-4"><ApplicationTracker status={a.status} /></div>
              <div className="mt-4 flex gap-2">
                {a.gig?.client_id && <Button asChild size="sm" variant="outline"><Link to="/messages" search={{ to: a.gig.client_id }}><MessageSquare /> Message client</Link></Button>}
                {a.status === "pending" && <Button size="sm" variant="ghost" onClick={() => withdraw(a.id)}>Withdraw</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
