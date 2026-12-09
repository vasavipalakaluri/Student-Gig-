import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, FileText, GraduationCap, Users } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader, StatCard } from "@/components/layout/AppShell";
import { GigStatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin")({ component: () => <AppShell requireRole="admin"><Page /></AppShell> });

const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

function Page() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => ({
      students: await count(supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "student")),
      clients: await count(supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "client")),
      gigs: await count(supabase.from("gigs").select("*", { count: "exact", head: true })),
      apps: await count(supabase.from("applications").select("*", { count: "exact", head: true })),
    }),
  });
  const users = useQuery({ queryKey: ["admin-users"], queryFn: async () => { const { data, error } = await supabase.rpc("admin_list_users"); if (error) throw error; return data; } });
  const gigs = useQuery({ queryKey: ["admin-gigs"], queryFn: async () => (await supabase.from("gigs").select("id,title,status,created_at,client:profiles!gigs_client_id_fkey(full_name)").order("created_at", { ascending: false })).data ?? [] });
  const reports = useQuery({ queryKey: ["admin-reports"], queryFn: async () => (await supabase.from("reports").select("*, gig:gigs(id,title)").order("created_at", { ascending: false })).data ?? [] });
  const verifs = useQuery({ queryKey: ["admin-verifs"], queryFn: async () => (await supabase.from("verification_requests").select("*, user:profiles(full_name)").eq("status", "pending")).data ?? [] });
  const refresh = () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("admin") });
  const act = async (p: PromiseLike<{ error: { message: string } | null }>, msg: string) => { const { error } = await p; if (error) { toast.error(error.message); return; } toast.success(msg); refresh(); };

  const s = stats.data;
  const filtered = (users.data ?? []).filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="space-y-6">
      <PageHeader title="Admin overview" description="Manage users, gigs and reports." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Students" value={s?.students ?? "–"} icon={GraduationCap} />
        <StatCard label="Clients" value={s?.clients ?? "–"} icon={Users} tone="blue" />
        <StatCard label="Gigs" value={s?.gigs ?? "–"} icon={Briefcase} tone="success" />
        <StatCard label="Applications" value={s?.apps ?? "–"} icon={FileText} tone="warning" />
      </div>
      <Tabs defaultValue="users">
        <TabsList><TabsTrigger value="users">Users</TabsTrigger><TabsTrigger value="gigs">Gigs</TabsTrigger>
          <TabsTrigger value="reports">Reports ({reports.data?.filter((r) => r.status === "open").length ?? 0})</TabsTrigger>
          <TabsTrigger value="verify">Verifications ({verifs.data?.length ?? 0})</TabsTrigger></TabsList>
        <TabsContent value="users" className="space-y-3">
          <Input placeholder="Search users…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
          <div className="overflow-hidden rounded-2xl border bg-card">{filtered.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 border-b p-4 last:border-0">
              <div><p className="font-medium">{u.full_name} {u.is_suspended && <Badge variant="destructive">Suspended</Badge>}</p><p className="text-xs text-muted-foreground">{u.email ?? "demo account"} · <span className="capitalize">{u.role}</span></p></div>
              <Button size="sm" variant={u.is_suspended ? "outline" : "destructive"} onClick={() => act(supabase.from("profiles").update({ is_suspended: !u.is_suspended }).eq("id", u.id), u.is_suspended ? "Account restored" : "Account suspended")}>{u.is_suspended ? "Unsuspend" : "Suspend"}</Button>
            </div>
          ))}</div>
        </TabsContent>
        <TabsContent value="gigs">
          <div className="overflow-hidden rounded-2xl border bg-card">{(gigs.data ?? []).map((g) => (
            <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-b p-4 last:border-0">
              <div><Link to="/gigs/$gigId" params={{ gigId: g.id }} className="font-medium hover:text-primary">{g.title}</Link><p className="text-xs text-muted-foreground">{(g.client as { full_name: string } | null)?.full_name} · {timeAgo(g.created_at)}</p></div>
              <div className="flex items-center gap-2"><GigStatusBadge status={g.status} />
                <Button size="sm" variant="destructive" onClick={() => confirm("Remove this gig?") && act(supabase.from("gigs").delete().eq("id", g.id), "Gig removed")}>Remove</Button></div>
            </div>
          ))}</div>
        </TabsContent>
        <TabsContent value="reports">
          {!reports.data?.length ? <p className="text-sm text-muted-foreground">No reports.</p> : <div className="overflow-hidden rounded-2xl border bg-card">{reports.data.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b p-4 last:border-0">
              <div><p className="font-medium">{r.reason} <Badge variant={r.status === "open" ? "warning" : "muted"}>{r.status}</Badge></p><p className="text-xs text-muted-foreground">{(r.gig as { title: string } | null)?.title} · {r.details} · {timeAgo(r.created_at)}</p></div>
              {r.status === "open" && <div className="flex gap-2">
                <Button size="sm" variant="destructive" onClick={() => act(supabase.from("gigs").delete().eq("id", r.gig_id), "Gig removed")}>Remove gig</Button>
                <Button size="sm" variant="outline" onClick={() => act(supabase.from("reports").update({ status: "dismissed" }).eq("id", r.id), "Report dismissed")}>Dismiss</Button></div>}
            </div>
          ))}</div>}
        </TabsContent>
        <TabsContent value="verify">
          {!verifs.data?.length ? <p className="text-sm text-muted-foreground">No pending requests.</p> : <div className="overflow-hidden rounded-2xl border bg-card">{verifs.data.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 border-b p-4 last:border-0">
              <div><p className="font-medium">{(v.user as { full_name: string } | null)?.full_name}</p><p className="text-xs text-muted-foreground">{v.college_email}</p></div>
              <div className="flex gap-2">
                <Button size="sm" variant="success" onClick={() => act(supabase.from("verification_requests").update({ status: "approved" }).eq("id", v.id), "Approved")}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => act(supabase.from("verification_requests").update({ status: "rejected" }).eq("id", v.id), "Rejected")}>Reject</Button></div>
            </div>
          ))}</div>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
