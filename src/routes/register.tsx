import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Briefcase, GraduationCap, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthCard } from "@/components/auth/AuthCard";
import { FormField } from "@/components/shared/FormField";
import { TagInput } from "@/components/shared/TagInput";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { clientRegisterSchema, fieldErrors, studentRegisterSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>): { role?: "student" | "client" } => ({
    role: s.role === "client" ? "client" : s.role === "student" ? "student" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Create account — Student Gig" },
      { name: "description", content: "Join Student Gig as a student freelancer or as a client." },
      { property: "og:title", content: "Create account — Student Gig" },
      { property: "og:description", content: "Start freelancing or hire student talent." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "5th year", "Postgraduate"];

function RegisterPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const role = search.role ?? "student";
  const [f, setF] = useState({ full_name: "", email: "", password: "", confirm: "", college: "", course: "", academic_year: "", company: "" });
  const [skills, setSkills] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const up = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = role === "student" ? studentRegisterSchema.safeParse({ ...f, skills }) : clientRegisterSchema.safeParse(f);
    if (!p.success) return setErrors(fieldErrors(p.error));
    setErrors({});
    setBusy(true);
    const data = role === "student"
      ? { role, full_name: f.full_name.trim(), college: f.college.trim(), course: f.course.trim(), academic_year: f.academic_year, skills }
      : { role, full_name: f.full_name.trim(), company: f.company.trim() };
    const { data: res, error } = await supabase.auth.signUp({
      email: f.email.trim(), password: f.password,
      options: { data, emailRedirectTo: window.location.origin + "/dashboard" },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    if (res.session) { toast.success("Account created!"); navigate({ to: "/dashboard" }); }
    else setSent(true);
  };

  if (sent) {
    return (
      <AuthCard title="Check your email" subtitle={`We sent a confirmation link to ${f.email}.`}>
        <MailCheck className="mx-auto size-12 text-primary" />
        <p className="mt-4 text-center text-sm text-muted-foreground">Click the link to activate your account, then log in.</p>
        <Button asChild className="mt-6 w-full"><Link to="/auth">Go to login</Link></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create your account" subtitle="Your Skills. Your Gigs. Your Earnings.">
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
        {([["student", "I'm a student", GraduationCap], ["client", "I want to hire", Briefcase]] as const).map(([r, label, Icon]) => (
          <Link key={r} to="/register" search={{ role: r }} replace
            className={cn("flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition", role === r ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}>
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Full name" htmlFor="n" error={errors.full_name}><Input id="n" value={f.full_name} onChange={up("full_name")} /></FormField>
        <FormField label="Email" htmlFor="e" error={errors.email}><Input id="e" type="email" value={f.email} onChange={up("email")} /></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Password" htmlFor="p" error={errors.password} hint="8+ chars, letters and numbers"><Input id="p" type="password" value={f.password} onChange={up("password")} /></FormField>
          <FormField label="Confirm password" htmlFor="c" error={errors.confirm}><Input id="c" type="password" value={f.confirm} onChange={up("confirm")} /></FormField>
        </div>
        {role === "student" ? (
          <>
            <FormField label="College name" htmlFor="col" error={errors.college}><Input id="col" value={f.college} onChange={up("college")} /></FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Course" htmlFor="co" error={errors.course}><Input id="co" placeholder="e.g. B.Tech CSE" value={f.course} onChange={up("course")} /></FormField>
              <FormField label="Year" error={errors.academic_year}>
                <Select value={f.academic_year} onValueChange={(v) => setF({ ...f, academic_year: v })}>
                  <SelectTrigger aria-label="Year"><SelectValue placeholder="Select year" /></SelectTrigger>
                  <SelectContent>{YEARS.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
            </div>
            <FormField label="Skills" htmlFor="sk" error={errors.skills}><TagInput id="sk" value={skills} onChange={setSkills} invalid={!!errors.skills} /></FormField>
          </>
        ) : (
          <FormField label="Company or organization" htmlFor="cmp" optional error={errors.company}><Input id="cmp" value={f.company} onChange={up("company")} /></FormField>
        )}
        <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Create {role} account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link to="/auth" className="font-semibold text-primary hover:underline">Log in</Link>
      </p>
    </AuthCard>
  );
}
