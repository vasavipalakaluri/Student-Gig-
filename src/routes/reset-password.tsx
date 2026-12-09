import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthCard } from "@/components/auth/AuthCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/FormField";
import { passwordSchema } from "@/lib/validation";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Set new password — Student Gig" },
    { name: "description", content: "Choose a new password for your Student Gig account." },
    { property: "og:title", content: "Set new password — Student Gig" },
    { property: "og:description", content: "Choose a new password." },
  ] }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = passwordSchema.safeParse(pw);
    if (!p.success) { setErr(p.error.issues[0].message); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    navigate({ to: "/dashboard" });
  };
  return (
    <AuthCard title="Set a new password">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="New password" htmlFor="p" error={err}><Input id="p" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></FormField>
        <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Update password</Button>
      </form>
    </AuthCard>
  );
}
