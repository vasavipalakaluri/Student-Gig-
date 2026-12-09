import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/layout/AppShell";
import { FormField } from "@/components/shared/FormField";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { uploadFile } from "@/lib/storage";
import { collegeEmailSchema, passwordSchema } from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/settings")({ component: () => <AppShell><Page /></AppShell> });

const card = "rounded-2xl border bg-card p-6 shadow-soft space-y-4";

function Page() {
  const { user, profile, role, refreshProfile, signOut } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  useEffect(() => { setName(profile?.full_name ?? ""); setCompany(profile?.company ?? ""); }, [profile]);

  const saveBasics = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) { toast.error("Enter your name"); return; }
    const { error } = await supabase.from("profiles").update({ full_name: name.trim().slice(0, 100), company: company.trim().slice(0, 150) || null }).eq("id", user!.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Saved"); refreshProfile();
  };
  const uploadAvatar = async (file?: File) => {
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) { toast.error("Choose an image"); return; }
    try {
      const path = await uploadFile("avatars", user.id, file);
      const { error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
      if (error) throw error;
      toast.success("Photo updated"); refreshProfile();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Upload failed"); }
  };

  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const changePw = async (e: FormEvent) => {
    e.preventDefault();
    const p = passwordSchema.safeParse(pw.next);
    if (!p.success) { toast.error(p.error.issues[0].message); return; }
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw.next, current_password: pw.current } as { password: string });
    setPwBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password changed"); setPw({ current: "", next: "" });
  };

  const verification = useQuery({
    queryKey: ["verification", user?.id], enabled: !!user && role === "student",
    queryFn: async () => (await supabase.from("verification_requests").select("*").eq("user_id", user!.id).maybeSingle()).data,
  });
  const [cEmail, setCEmail] = useState("");
  const requestVerify = async (e: FormEvent) => {
    e.preventDefault();
    const p = collegeEmailSchema.safeParse(cEmail);
    if (!p.success) { toast.error(p.error.issues[0].message); return; }
    if (verification.data) await supabase.from("verification_requests").delete().eq("id", verification.data.id);
    const { error } = await supabase.from("verification_requests").insert({ user_id: user!.id, college_email: p.data });
    if (error) { toast.error(error.message); return; }
    toast.success("Verification requested — an admin will review it."); qc.invalidateQueries({ queryKey: ["verification"] });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Settings" description={user?.email ?? ""} />
      <form onSubmit={saveBasics} className={card}>
        <h2 className="font-semibold">Account</h2>
        <div className="flex items-center gap-4">
          <UserAvatar path={profile?.avatar_url} name={profile?.full_name} className="size-16" />
          <Input type="file" accept="image/*" onChange={(e) => uploadAvatar(e.target.files?.[0])} aria-label="Upload profile photo" />
        </div>
        <FormField label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} /></FormField>
        {role === "client" && <FormField label="Company or organization" optional><Input value={company} onChange={(e) => setCompany(e.target.value)} /></FormField>}
        <Button type="submit">Save</Button>
      </form>
      {role === "student" && (
        <form onSubmit={requestVerify} className={card}>
          <h2 className="flex items-center gap-2 font-semibold">College verification {profile?.is_verified && <Badge variant="blue"><BadgeCheck /> Verified</Badge>}</h2>
          {verification.data && !profile?.is_verified && <p className="text-sm text-muted-foreground">Request for {verification.data.college_email}: <b className="capitalize">{verification.data.status}</b></p>}
          {!profile?.is_verified && <>
            <FormField label="College email" hint="e.g. name@college.edu or name@uni.ac.in"><Input type="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} /></FormField>
            <Button type="submit" variant="outline">Request verification</Button>
          </>}
        </form>
      )}
      <form onSubmit={changePw} className={card}>
        <h2 className="font-semibold">Change password</h2>
        <FormField label="Current password"><Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></FormField>
        <FormField label="New password"><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></FormField>
        <Button type="submit" disabled={pwBusy}>{pwBusy && <Loader2 className="animate-spin" />} Update password</Button>
      </form>
      <Button variant="destructive" onClick={() => signOut()}>Log out</Button>
    </div>
  );
}
