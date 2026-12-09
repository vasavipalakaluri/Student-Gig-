import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { FormField } from "@/components/shared/FormField";
import { TagInput } from "@/components/shared/TagInput";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { categoriesQuery, type Gig } from "@/lib/queries";
import { fieldErrors, gigSchema } from "@/lib/validation";
import { useAuth } from "@/lib/auth";

export function GigForm({ gig }: { gig?: Gig }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: cats } = useQuery(categoriesQuery());
  const [f, setF] = useState({
    title: gig?.title ?? "", category_id: gig?.category_id ?? "", description: gig?.description ?? "",
    budget: gig ? String(gig.budget) : "", project_type: (gig?.project_type ?? "fixed") as "fixed" | "hourly",
    deadline: gig?.deadline ?? "", duration: gig?.duration ?? "",
  });
  const [skills, setSkills] = useState<string[]>(gig?.skills ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = gigSchema.safeParse({ ...f, skills });
    if (!p.success) { setErrors(fieldErrors(p.error)); return; }
    if (!user) return;
    setErrors({}); setBusy(true);
    const res = gig
      ? await supabase.from("gigs").update(p.data).eq("id", gig.id).select("id").single()
      : await supabase.from("gigs").insert({ ...p.data, client_id: user.id }).select("id").single();
    setBusy(false);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success(gig ? "Gig updated" : "Gig posted!");
    qc.invalidateQueries();
    navigate({ to: "/client/gigs/$gigId", params: { gigId: res.data.id } });
  };

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4 rounded-2xl border bg-card p-6 shadow-soft" noValidate>
      <FormField label="Gig title" error={errors.title}><Input value={f.title} onChange={up("title")} /></FormField>
      <FormField label="Category" error={errors.category_id}>
        <Select value={f.category_id} onValueChange={(v) => setF({ ...f, category_id: v })}>
          <SelectTrigger aria-label="Category"><SelectValue placeholder="Choose a category" /></SelectTrigger>
          <SelectContent>{cats?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <FormField label="Description" error={errors.description}><Textarea rows={6} value={f.description} onChange={up("description")} /></FormField>
      <FormField label="Required skills" error={errors.skills}><TagInput value={skills} onChange={setSkills} invalid={!!errors.skills} /></FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Budget (₹)" error={errors.budget}><Input type="number" min={100} value={f.budget} onChange={up("budget")} /></FormField>
        <FormField label="Project type">
          <Select value={f.project_type} onValueChange={(v) => setF({ ...f, project_type: v as "fixed" | "hourly" })}>
            <SelectTrigger aria-label="Project type"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="fixed">Fixed price</SelectItem><SelectItem value="hourly">Hourly</SelectItem></SelectContent>
          </Select>
        </FormField>
        <FormField label="Deadline" error={errors.deadline}><Input type="date" value={f.deadline} onChange={up("deadline")} /></FormField>
        <FormField label="Project duration" error={errors.duration}><Input placeholder="e.g. 2 weeks" value={f.duration} onChange={up("duration")} /></FormField>
      </div>
      <Button type="submit" variant="hero" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {gig ? "Save changes" : "Post gig"}</Button>
    </form>
  );
}
