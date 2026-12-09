import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/shared/FormField";
import { TagInput } from "@/components/shared/TagInput";
import { applicationSchema, fieldErrors } from "@/lib/validation";
import { errorMessage } from "@/lib/format";
import { useAuth } from "@/lib/auth";

const TIMES = ["1-2 days", "3-5 days", "1 week", "2 weeks", "3 weeks", "1 month", "More than 1 month"];

export function ApplyForm({ gigId, gigSkills }: { gigId: string; gigSkills: string[] }) {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const mySkills = profile?.skills ?? [];
  const overlap = gigSkills.filter((s) => mySkills.some((m) => m.toLowerCase() === s.toLowerCase()));
  const [form, setForm] = useState({
    cover_letter: "",
    skills: overlap.length ? overlap : mySkills.slice(0, 5),
    portfolio_link: profile?.portfolio_links?.[0] ?? "",
    expected_time: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = applicationSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    if (!user) return;
    setErrors({});
    setSubmitting(true);
    const { error } = await supabase.from("applications").insert({
      gig_id: gigId,
      student_id: user.id,
      cover_letter: parsed.data.cover_letter,
      skills: parsed.data.skills,
      portfolio_link: parsed.data.portfolio_link || null,
      expected_time: parsed.data.expected_time,
    });
    setSubmitting(false);
    if (error) {
      if (error.code === "23505") toast.error("You've already applied to this gig.");
      else if (error.code === "42501") toast.error("This gig is no longer accepting applications.");
      else toast.error(errorMessage(error));
      qc.invalidateQueries({ queryKey: ["my-application", gigId] });
      return;
    }
    toast.success("Application sent! You'll be notified when the client responds.");
    qc.invalidateQueries({ queryKey: ["my-application", gigId] });
    qc.invalidateQueries({ queryKey: ["my-applications", user.id] });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField label="Cover letter" htmlFor="cover" error={errors.cover_letter} hint={`${form.cover_letter.trim().length}/3000 · minimum 30 characters`}>
        <Textarea
          id="cover"
          rows={6}
          value={form.cover_letter}
          onChange={(e) => setForm({ ...form, cover_letter: e.target.value })}
          placeholder="Introduce yourself, explain your approach and share similar work you've done…"
          aria-invalid={!!errors.cover_letter}
        />
      </FormField>
      <FormField label="Relevant skills" htmlFor="app-skills" error={errors.skills}>
        <TagInput id="app-skills" value={form.skills} onChange={(skills) => setForm({ ...form, skills })} invalid={!!errors.skills} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Portfolio link" htmlFor="pf" optional error={errors.portfolio_link}>
          <Input
            id="pf"
            type="url"
            value={form.portfolio_link}
            onChange={(e) => setForm({ ...form, portfolio_link: e.target.value })}
            placeholder="https://"
          />
        </FormField>
        <FormField label="Expected completion time" error={errors.expected_time}>
          <Select value={form.expected_time} onValueChange={(v) => setForm({ ...form, expected_time: v })}>
            <SelectTrigger aria-label="Expected completion time" aria-invalid={!!errors.expected_time}>
              <SelectValue placeholder="Select a timeframe" />
            </SelectTrigger>
            <SelectContent>
              {TIMES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>
      <Button type="submit" variant="hero" className="w-full" size="lg" disabled={submitting}>
        {submitting ? <Loader2 className="animate-spin" /> : <Send />} Submit application
      </Button>
    </form>
  );
}
