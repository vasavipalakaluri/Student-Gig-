import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  GraduationCap,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UserPlus,
  Wallet,
  Zap,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GigCard } from "@/components/gigs/GigCard";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { CardGridSkeleton, EmptyState } from "@/components/shared/States";
import { categoriesQuery, categoryCountsQuery, latestGigsQuery } from "@/lib/queries";
import heroImg from "@/assets/hero-students.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Student Gig — Turn Your Skills Into Earnings" },
      {
        name: "description",
        content:
          "The freelancing marketplace for college students. Find real gigs in web development, design, writing and more — and get paid for your skills.",
      },
      { property: "og:title", content: "Student Gig — Turn Your Skills Into Earnings" },
      {
        property: "og:description",
        content: "Your Skills. Your Gigs. Your Earnings. Freelance work built for college students.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <PublicLayout>
      <Hero />
      <Categories />
      <FeaturedGigs />
      <HowItWorksSection />
      <Benefits />
      <Testimonials />
      <CtaBand />
    </PublicLayout>
  );
}

function Hero() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate({ to: "/gigs", search: q.trim() ? { q: q.trim() } : {} });
  };

  return (
    <section className="relative overflow-hidden bg-gradient-hero">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-7">
          <Badge variant="outline" className="gap-2 px-3 py-1 text-xs shadow-soft">
            <Sparkles className="text-primary" /> Your Skills. Your Gigs. Your Earnings.
          </Badge>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            Turn Your Skills <br className="hidden sm:block" />
            Into <span className="text-gradient">Earnings.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Student Gig is the freelancing marketplace made for college students. Find paid projects from real
            clients, build a portfolio that stands out, and earn while you learn.
          </p>

          <form
            onSubmit={onSearch}
            className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl border bg-card p-2 shadow-card"
          >
            <Search className="ml-2 size-5 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by skill or category, e.g. React, logo design"
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-muted-foreground"
              aria-label="Search gigs"
            />
            <Button type="submit" className="shrink-0">
              Search
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="lg">
              <Link to="/gigs">
                Explore Gigs <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/register" search={{ role: "student" }}>
                Start Freelancing
              </Link>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <BadgeCheck className="size-4 text-brand-blue" /> Verified students
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-success" /> Secure accounts
            </span>
            <span className="flex items-center gap-2">
              <Wallet className="size-4 text-primary" /> No signup fees
            </span>
          </div>
        </div>

        <div className="relative lg:col-span-5">
          <div className="relative overflow-hidden rounded-3xl border-4 border-card shadow-lift">
            <img
              src={heroImg}
              alt="College students collaborating on a freelance project"
              width={1200}
              height={1408}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <div className="absolute -left-4 top-10 hidden rounded-2xl border bg-card p-4 shadow-lift sm:block">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-success-soft text-success">
                <TrendingUp className="size-5" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">Gig completed</p>
                <p className="font-display text-lg font-bold">+ ₹8,000</p>
              </div>
            </div>
          </div>
          <div className="absolute -right-3 bottom-10 hidden rounded-2xl border bg-card p-4 shadow-lift sm:block">
            <div className="flex items-center gap-1 text-warning">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-current" />
              ))}
            </div>
            <p className="mt-1 text-sm font-semibold">"Delivered ahead of time!"</p>
            <p className="text-xs text-muted-foreground">Client review</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Categories() {
  const { data: categories, isLoading } = useQuery(categoriesQuery());
  const { data: counts } = useQuery(categoryCountsQuery());

  return (
    <section className="container-page py-20">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Popular categories</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Find work that fits your skills</h2>
        </div>
        <Button asChild variant="ghost">
          <Link to="/gigs">
            All categories <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-muted" />)
          : categories?.map((c) => (
              <Link
                key={c.id}
                to="/gigs"
                search={{ category: c.slug }}
                className="card-hover group rounded-2xl border bg-card p-5 shadow-soft"
              >
                <span className="grid size-12 place-items-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-gradient-brand group-hover:text-primary-foreground">
                  <CategoryIcon name={c.icon} className="size-6" />
                </span>
                <h3 className="mt-4 font-semibold">{c.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {counts?.[c.id] ?? 0} open {counts?.[c.id] === 1 ? "gig" : "gigs"}
                </p>
              </Link>
            ))}
      </div>
    </section>
  );
}

function FeaturedGigs() {
  const { data, isLoading } = useQuery(latestGigsQuery(6));
  return (
    <section className="border-y bg-surface py-20">
      <div className="container-page">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Featured gigs</p>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Fresh projects, posted this week</h2>
          </div>
          <Button asChild variant="outline">
            <Link to="/gigs">
              Browse all gigs <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="mt-10">
          {isLoading ? (
            <CardGridSkeleton count={3} />
          ) : !data?.length ? (
            <EmptyState title="No gigs yet" description="New projects will appear here as soon as clients post them." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((g) => (
                <GigCard key={g.id} gig={g} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    icon: UserPlus,
    title: "Create Your Profile",
    text: "Sign up with your college details, list your skills and showcase your best work.",
  },
  {
    icon: Search,
    title: "Find and Apply for Gigs",
    text: "Browse projects that match your skills and send a tailored proposal in minutes.",
  },
  {
    icon: Wallet,
    title: "Complete Work and Earn",
    text: "Deliver great work, collect reviews and grow your earnings gig after gig.",
  },
];

function HowItWorksSection() {
  return (
    <section className="container-page py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">How it works</p>
        <h2 className="mt-2 text-3xl font-bold sm:text-4xl">From classroom to client work in three steps</h2>
      </div>
      <div className="relative mt-14 grid gap-6 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="relative rounded-2xl border bg-card p-7 shadow-soft">
            <span className="absolute right-6 top-5 font-display text-5xl font-extrabold text-primary/10">
              0{i + 1}
            </span>
            <span className="grid size-12 place-items-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
              <s.icon className="size-6" />
            </span>
            <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const BENEFITS = [
  { icon: GraduationCap, title: "Built for students", text: "Flexible gigs that fit around lectures, exams and semester breaks." },
  { icon: Target, title: "Skill-based matching", text: "We recommend gigs that match the skills on your profile." },
  { icon: BadgeCheck, title: "College verification", text: "Verified college badges help clients trust fresh talent." },
  { icon: Zap, title: "Real-world experience", text: "Build a portfolio with real clients before you graduate." },
  { icon: ShieldCheck, title: "Safe and moderated", text: "Reported listings are reviewed and fraudulent gigs removed." },
  { icon: Briefcase, title: "Clients get fresh talent", text: "Affordable, motivated freelancers for every kind of project." },
];

function Benefits() {
  return (
    <section className="bg-gradient-ink py-20 text-ink-foreground">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-ink-foreground/60">Why Student Gig</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Everything you need to start freelancing with confidence</h2>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => (
            <div
              key={b.title}
              className="rounded-2xl border border-ink-foreground/10 bg-ink-foreground/5 p-6 transition-colors hover:bg-ink-foreground/10"
            >
              <b.icon className="size-6 text-ink-foreground" />
              <h3 className="mt-4 text-lg font-semibold">{b.title}</h3>
              <p className="mt-1 text-sm text-ink-foreground/70">{b.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const TESTIMONIALS = [
  {
    quote: "I landed my first paid web project in my second year. The client became a long-term contact and the review got me two more gigs.",
    name: "Rohan Mehta",
    meta: "B.Tech CSE, 3rd year",
  },
  {
    quote: "We needed social creatives on a tight budget. The student we hired was fast, creative and genuinely excited about the brand.",
    name: "Sneha Kapoor",
    meta: "Marketing Lead, D2C startup",
  },
  {
    quote: "Student Gig helped me pay for my own laptop through video editing gigs on weekends. The dashboard keeps everything simple.",
    name: "Aisha Khan",
    meta: "BMM, 2nd year",
  },
];

function Testimonials() {
  return (
    <section className="container-page py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Testimonials</p>
        <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Loved by students and clients</h2>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {TESTIMONIALS.map((t) => (
          <figure key={t.name} className="flex flex-col rounded-2xl border bg-card p-6 shadow-soft">
            <div className="flex gap-0.5 text-warning">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-current" />
              ))}
            </div>
            <blockquote className="mt-4 flex-1 text-sm leading-relaxed">"{t.quote}"</blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-gradient-brand text-sm font-semibold text-primary-foreground">
                {t.name.split(" ").map((p) => p[0]).join("")}
              </span>
              <div>
                <p className="text-sm font-semibold">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.meta}</p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="container-page pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-brand px-8 py-14 text-center text-primary-foreground shadow-glow sm:px-16">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-30" />
        <h2 className="relative text-3xl font-bold sm:text-4xl">Ready to earn from your skills?</h2>
        <p className="relative mx-auto mt-3 max-w-xl text-primary-foreground/85">
          Join thousands of students building real experience — or post a gig and meet motivated fresh talent today.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" variant="secondary">
            <Link to="/register" search={{ role: "student" }}>
              Join as a student
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <Link to="/register" search={{ role: "client" }}>
              Hire students
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
