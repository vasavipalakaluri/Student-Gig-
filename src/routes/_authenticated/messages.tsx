import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/shared/States";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { messageSchema } from "@/lib/validation";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/messages")({
  validateSearch: (s: Record<string, unknown>): { to?: string } => ({ to: typeof s.to === "string" ? s.to : undefined }),
  component: () => <AppShell><Page /></AppShell>,
});

type Contact = { id: string; full_name: string; avatar_url: string | null };

function Page() {
  const { to } = Route.useSearch();
  const navigate = useNavigate({ from: "/messages" });
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id;

  const all = useQuery({
    queryKey: ["messages", uid], enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from("messages").select("*").or(`sender_id.eq.${uid},recipient_id.eq.${uid}`).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const contacts = useQuery({
    queryKey: ["contacts", uid, role, all.data?.length, to], enabled: !!uid,
    queryFn: async () => {
      const ids = new Set<string>();
      all.data?.forEach((m) => ids.add(m.sender_id === uid ? m.recipient_id : m.sender_id));
      if (to) ids.add(to);
      if (role === "student") {
        const { data } = await supabase.from("applications").select("gig:gigs(client_id)").eq("student_id", uid!);
        (data as unknown as { gig: { client_id: string } | null }[] | null)?.forEach((a) => a.gig && ids.add(a.gig.client_id));
      } else if (role === "client") {
        const { data: g } = await supabase.from("gigs").select("id").eq("client_id", uid!);
        if (g?.length) {
          const { data } = await supabase.from("applications").select("student_id").in("gig_id", g.map((x) => x.id));
          data?.forEach((a) => ids.add(a.student_id));
        }
      }
      ids.delete(uid!);
      if (!ids.size) return [] as Contact[];
      const { data } = await supabase.from("profiles").select("id,full_name,avatar_url").in("id", [...ids]);
      return (data ?? []) as Contact[];
    },
  });

  useEffect(() => {
    if (!uid) return;
    const ch = supabase.channel(`msgs-${uid}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${uid}` }, () => qc.invalidateQueries({ queryKey: ["messages", uid] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [uid, qc]);

  const active = to ?? contacts.data?.[0]?.id;
  const thread = useMemo(() => (all.data ?? []).filter((m) => m.sender_id === active || m.recipient_id === active), [all.data, active]);
  const partner = contacts.data?.find((c) => c.id === active);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [thread.length]);

  useEffect(() => {
    const unread = thread.filter((m) => m.recipient_id === uid && !m.is_read).map((m) => m.id);
    if (unread.length) supabase.from("messages").update({ is_read: true }).in("id", unread).then(() => {});
  }, [thread, uid]);

  const [text, setText] = useState("");
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const p = messageSchema.safeParse(text);
    if (!p.success || !active || !uid) return;
    const { error } = await supabase.from("messages").insert({ sender_id: uid, recipient_id: active, body: p.data });
    if (error) { toast.error(error.code === "42501" ? "You can only message people you've worked with on a gig." : error.message); return; }
    setText("");
    qc.invalidateQueries({ queryKey: ["messages", uid] });
  };

  return (
    <div>
      <PageHeader title="Messages" />
      {!contacts.data?.length ? <EmptyState icon={<MessageSquare className="size-6" />} title="No conversations yet" description="Apply to a gig or receive an application to start chatting." /> : (
        <div className="grid h-[70vh] overflow-hidden rounded-2xl border bg-card shadow-soft md:grid-cols-[260px_1fr]">
          <div className="overflow-y-auto border-r">
            {contacts.data.map((c) => (
              <button key={c.id} onClick={() => navigate({ search: { to: c.id } })} className={cn("flex w-full items-center gap-3 border-b px-4 py-3 text-left hover:bg-muted", c.id === active && "bg-primary-soft")}>
                <UserAvatar path={c.avatar_url} name={c.full_name} className="size-9" /><span className="truncate text-sm font-medium">{c.full_name}</span>
              </button>
            ))}
          </div>
          <div className="flex min-h-0 flex-col">
            <div className="border-b px-4 py-3 font-semibold">{partner?.full_name ?? "Conversation"}</div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {thread.length === 0 && <p className="text-center text-sm text-muted-foreground">Say hello 👋</p>}
              {thread.map((m) => (
                <div key={m.id} className={cn("max-w-[75%] rounded-2xl px-4 py-2 text-sm", m.sender_id === uid ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
                  <p className="whitespace-pre-wrap">{m.body}</p><p className="mt-1 text-[10px] opacity-70">{timeAgo(m.created_at)}</p>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t p-3">
              <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" maxLength={2000} />
              <Button type="submit" size="icon" aria-label="Send"><Send /></Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
