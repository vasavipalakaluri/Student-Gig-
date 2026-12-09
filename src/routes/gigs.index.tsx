import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { GigCard } from "@/components/gigs/GigCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BUDGET_RANGES, categoriesQuery, gigsQuery, type GigFilters } from "@/lib/queries";

export const Route = createFileRoute("/gigs/")({
  validateSearch: (s: Record<string, unknown>): GigFilters => ({
    q: typeof s.q === "string" && s.q ? s.q : undefined,
    category: typeof s.category === "string" && s.category ? s.category : undefined,
    budget: typeof s.budget === "string" && s.budget in BUDGET_RANGES ? s.budget : undefined,
    type: s.type === "fixed" || s.type === "hourly" ? s.type : undefined,
    sort: s.sort === "budget-high" || s.sort === "budget-low" ? s.sort : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Explore Gigs — Student Gig" },
      {
        name: "description",
        content: "Browse open freelance projects for college students. Filter by category, budget and project type.",
      },
      { property: "og:title", content: "Explore Gigs — Student Gig" },
      { property: "og:description", content: "Find paid freelance projects that match your skills." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExplorePage,
});

const ALL = "all";

function ExplorePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/gigs/" });
  const [q, setQ] = useState(search.q ?? "");
  const { data: categories } = useQuery(categoriesQuery());
  const categoryId = categories?.find((c) => c.slug === search.category)?.id;
  const waitingForCategory = !!search.category && !categories;
  const gigs = useQuery({ ...gigsQuery(search, categoryId), enabled: !waitingForCategory });

  useEffect(() => setQ(search.q ?? ""), [search.q]);

  // Debounced text search
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? "") !== q.trim()) {
        navigate({ search: (prev) => ({ ...prev, q: q.trim() || undefined }), replace: true });
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q, search.q, navigate]);

  const set = (key: keyof GigFilters, value: string) =>
    navigate({ search: (prev) => ({ ...prev, [key]: value === ALL ? undefined : value }) });

  const activeCount = [search.category, search.budget, search.type, search.q].filter(Boolean).length;

  return (
    <PublicLayout>
      <section className="border-b bg-gradient-hero">
        <div className="container-page py-12">
          <h1 className="text-3xl font-bold sm:text-4xl">Explore gigs</h1>
          <p className="mt-2 text-muted-foreground">Find projects that match your skills and start earning.</p>
          <div className="relative mt-6 max-w-2xl">
            <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by gig title or skill…"
              className="h-12 rounded-xl bg-card pl-12 text-base shadow-card"
              aria-label="Search gigs"
            />
          </div>
        </div>
      </section>

      <section className="container-page py-8">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft">
          <span className="flex items-center gap-2 px-2 text-sm font-medium text-muted-foreground">
            <SlidersHorizontal className="size-4" /> Filters
          </span>
          <Select value={search.category ?? ALL} onValueChange={(v) => set("category", v)}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Category">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {categories?.map((c) => (
                <SelectItem key={c.id} value={c.slug}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={search.budget ?? ALL} onValueChange={(v) => set("budget", v)}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Budget">
              <SelectValue placeholder="Budget" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Any budget</SelectItem>
              {Object.entries(BUDGET_RANGES).map(([k, r]) => (
                <SelectItem key={k} value={k}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={search.type ?? ALL} onValueChange={(v) => set("type", v)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Project type">
              <SelectValue placeholder="Project type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Any type</SelectItem>
              <SelectItem value="fixed">Fixed price</SelectItem>
              <SelectItem value="hourly">Hourly</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
            <Select value={search.sort ?? "newest"} onValueChange={(v) => set("sort", v === "newest" ? ALL : v)}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Sort">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="budget-high">Budget: high to low</SelectItem>
                <SelectItem value="budget-low">Budget: low to high</SelectItem>
              </SelectContent>
            </Select>
            {activeCount > 0 && (
              <Button variant="ghost" size="sm" onClick={() => navigate({ search: {} })}>
                <X /> Clear
              </Button>
            )}
          </div>
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          {gigs.isLoading ? "Loading gigs…" : `${gigs.data?.length ?? 0} open gigs`}
        </p>

        <div className="mt-4">
          {gigs.isLoading || waitingForCategory ? (
            <CardGridSkeleton />
          ) : gigs.isError ? (
            <ErrorState onRetry={() => gigs.refetch()} />
          ) : !gigs.data?.length ? (
            <EmptyState
              icon={<Search className="size-6" />}
              title="No gigs match your filters"
              description="Try a different skill, widen your budget or clear filters."
              action={
                <Button variant="outline" onClick={() => navigate({ search: {} })}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {gigs.data.map((g) => (
                <GigCard key={g.id} gig={g} />
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
