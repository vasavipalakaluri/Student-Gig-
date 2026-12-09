import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/AppShell";
import { FormField } from "@/components/shared/FormField";
import { EmptyState } from "@/components/shared/States";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { portfolioQuery } from "@/lib/queries";
import { uploadFile, useFileUrl } from "@/lib/storage";
import { fieldErrors, portfolioSchema } from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/student/portfolio")({ component: Page });

export function PortfolioItem({ item, onDelete }: { item: { id: string; title: string; description: string | null; image_url: string | null; file_url: string | null; file_name: string | null; project_link: string | null }; onDelete?: () => void }) {
  const img = useFileUrl("portfolio", item.image_url);
  const file = useFileUrl("portfolio", item.file_url);
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      {img.data ? <img src={img.data} alt={item.title} className="aspect-video w-full object-cover" loading="lazy" /> : <div className="aspect-video bg-gradient-hero" />}
      <div className="p-4">
        <p className="font-semibold">{item.title}</p>
        {item.description && <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{item.description}</p>}
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {item.project_link && <a href={item.project_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Project <ExternalLink className="inline size-3" /></a>}
          {file.data && <a href={file.data} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline"><FileText className="inline size-3" /> {item.file_name ?? "Document"}</a>}
          {onDelete && <button onClick={onDelete} className="ml-auto text-destructive" aria-label="Delete"><Trash2 className="size-4" /></button>}
        </div>
      </div>
    </div>
  );
}

function Page() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data } = useQuery(portfolioQuery(user?.id));
  const [f, setF] = useState({ title: "", description: "", project_link: "" });
  const [image, setImage] = useState<File | null>(null);
  const [doc, setDoc] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = portfolioSchema.safeParse(f);
    if (!p.success) { setErrors(fieldErrors(p.error)); return; }
    if (!user) return;
    setErrors({}); setBusy(true);
    try {
      const image_url = image ? await uploadFile("portfolio", user.id, image) : null;
      const file_url = doc ? await uploadFile("portfolio", user.id, doc) : null;
      const { error } = await supabase.from("portfolios").insert({ student_id: user.id, title: p.data.title, description: p.data.description || null, project_link: p.data.project_link || null, image_url, file_url, file_name: doc?.name ?? null });
      if (error) throw error;
      toast.success("Project added");
      setF({ title: "", description: "", project_link: "" }); setImage(null); setDoc(null);
      (e.target as HTMLFormElement).reset();
      qc.invalidateQueries({ queryKey: ["portfolio", user.id] });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Upload failed"); }
    setBusy(false);
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this project?")) return;
    const { error } = await supabase.from("portfolios").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["portfolio", user?.id] });
  };

  return (
    <div className="space-y-8">
      <PageHeader title="My portfolio" description="Showcase your best projects to clients." />
      <form onSubmit={submit} className="max-w-2xl space-y-4 rounded-2xl border bg-card p-6 shadow-soft" noValidate>
        <FormField label="Project title" error={errors.title}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></FormField>
        <FormField label="Description" optional><Textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></FormField>
        <FormField label="Project link" optional error={errors.project_link}><Input placeholder="https://" value={f.project_link} onChange={(e) => setF({ ...f, project_link: e.target.value })} /></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Image" optional><Input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] ?? null)} /></FormField>
          <FormField label="Document" optional hint="PDF, DOCX — up to 20MB"><Input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.zip" onChange={(e) => setDoc(e.target.files?.[0] ?? null)} /></FormField>
        </div>
        <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Add project</Button>
      </form>
      {!data?.length ? <EmptyState title="No projects yet" /> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.map((p) => <PortfolioItem key={p.id} item={p} onDelete={() => remove(p.id)} />)}</div>
      )}
    </div>
  );
}
