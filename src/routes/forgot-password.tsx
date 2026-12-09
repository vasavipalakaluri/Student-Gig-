import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthCard } from "@/components/auth/AuthCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/FormField";
import { emailSchema } from "@/lib/validation";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [
    { title: "Reset password — Student Gig" },
    { name: "description", content: "Get a link to reset your Student Gig password." },
    { property: "og:title", content: "Reset password — Student Gig" },
    { property: "og:description", content: "Reset your Student Gig password." },
  ] }),
  component: Page,
});

function Page() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = emailSchema.safeParse(email);
    if (!p.success) { setErr(p.error.issues[0].message); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(p.data, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
  };
  return (
    <AuthCard title="Forgot password?" subtitle="We'll email you a secure reset link.">
      {sent ? <p className="text-sm">If an account exists for {email}, a reset link is on its way.</p> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField label="Email" htmlFor="e" error={err}><Input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></FormField>
          <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/auth" className="text-primary hover:underline">Back to login</Link></p>
    </AuthCard>
  );
}
