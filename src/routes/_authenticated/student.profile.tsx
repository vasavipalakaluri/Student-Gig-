import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/AppShell";
import { FormField } from "@/components/shared/FormField";
import { TagInput } from "@/components/shared/TagInput";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/student/profile")({ component: Page });

function Page() {
  const { user, profile, refreshProfile } = useAuth();
  const [f, setF] = useState({ full_name: "", headline: "", college: "", course: "", academic_year: "", bio: "" });
  const [skills, setSkills] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!profile) return;
    setF({ full_name: profile.full_name ?? "", headline: profile.headline ?? "", college: profile.college ?? "", course: profile.course ?? "", academic_year: profile.academic_year ?? "", bio: profile.bio ?? "" });
    setSkills(profile.skills ?? []);
  }, [profile]);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (f.full_name.trim().length < 2) { toast.error("Enter your name"); return; }
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ ...f, full_name: f.full_name.trim().slice(0, 100), bio: f.bio.slice(0, 2000), skills }).eq("id", user.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Profile saved");
    refreshProfile();
  };
  const up = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={save} className="max-w-2xl space-y-4">
      <PageHeader title="My profile" />
      <FormField label="Full name"><Input value={f.full_name} onChange={up("full_name")} /></FormField>
      <FormField label="Headline"><Input value={f.headline} onChange={up("headline")} /></FormField>
      <FormField label="College"><Input value={f.college} onChange={up("college")} /></FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Course"><Input value={f.course} onChange={up("course")} /></FormField>
        <FormField label="Year"><Input value={f.academic_year} onChange={up("academic_year")} /></FormField>
      </div>
      <FormField label="Skills"><TagInput value={skills} onChange={setSkills} /></FormField>
      <FormField label="About"><Textarea rows={5} value={f.bio} onChange={up("bio")} /></FormField>
      <Button type="submit" disabled={busy}>Save profile</Button>
    </form>
  );
}
