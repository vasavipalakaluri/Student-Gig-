export interface CompletionInput {
  avatar_url?: string | null;
  full_name?: string | null;
  headline?: string | null;
  bio?: string | null;
  college?: string | null;
  course?: string | null;
  academic_year?: string | null;
  skills?: string[] | null;
  portfolio_links?: string[] | null;
  portfolioCount?: number;
}

const CHECKS: { key: string; label: string; done: (p: CompletionInput) => boolean }[] = [
  { key: "avatar", label: "Add a profile photo", done: (p) => !!p.avatar_url },
  { key: "name", label: "Add your full name", done: (p) => !!p.full_name?.trim() },
  { key: "headline", label: "Write a headline", done: (p) => !!p.headline?.trim() },
  { key: "bio", label: "Write an about section", done: (p) => (p.bio?.trim().length ?? 0) >= 40 },
  { key: "college", label: "Add your college", done: (p) => !!p.college?.trim() },
  {
    key: "course",
    label: "Add course and year",
    done: (p) => !!p.course?.trim() && !!p.academic_year?.trim(),
  },
  { key: "skills", label: "List at least 3 skills", done: (p) => (p.skills?.length ?? 0) >= 3 },
  { key: "portfolio", label: "Add a portfolio project", done: (p) => (p.portfolioCount ?? 0) > 0 },
];

export function profileCompletion(p: CompletionInput) {
  const done = CHECKS.filter((c) => c.done(p));
  const missing = CHECKS.filter((c) => !c.done(p)).map((c) => c.label);
  return { percent: Math.round((done.length / CHECKS.length) * 100), missing };
}

/** Score open gigs against a student's skills (case-insensitive overlap). */
export function recommendGigs<T extends { skills: string[] }>(gigs: T[], skills: string[], limit = 4) {
  const mine = new Set(skills.map((s) => s.toLowerCase().trim()));
  if (mine.size === 0) return [];
  return gigs
    .map((g) => ({ gig: g, score: g.skills.filter((s) => mine.has(s.toLowerCase().trim())).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.gig);
}
