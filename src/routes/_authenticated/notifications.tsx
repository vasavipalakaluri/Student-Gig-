import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { AppShell, PageHeader } from "@/components/layout/AppShell";
import { EmptyState, ListSkeleton } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { notificationsQuery } from "@/lib/queries";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({ component: () => <AppShell><Page /></AppShell> });

function Page() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(notificationsQuery(user?.id, 100));
  const markAll = async () => {
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", user!.id).eq("is_read", false);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };
  return (
    <div className="max-w-3xl">
      <PageHeader title="Notifications" actions={<Button variant="outline" size="sm" onClick={markAll}>Mark all as read</Button>} />
      {isLoading ? <ListSkeleton /> : !data?.length ? <EmptyState icon={<Bell className="size-6" />} title="No notifications yet" /> : (
        <div className="overflow-hidden rounded-2xl border bg-card">{data.map((n) => (
          <a key={n.id} href={n.link ?? "#"} className={cn("block border-b p-4 last:border-0 hover:bg-muted", !n.is_read && "bg-primary-soft/50")}>
            <p className="font-medium">{n.title}</p>{n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
            <p className="mt-1 text-xs text-muted-foreground">{timeAgo(n.created_at)}</p>
          </a>
        ))}</div>
      )}
    </div>
  );
}
