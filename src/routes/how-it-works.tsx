import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  FileText,
  MessageSquare,
  PlusCircle,
  Search,
  Star,
  UserCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — Student Gig" },
      {
        name: "description",
        content: "See how students find paid gigs and how clients hire fresh talent on Student Gig, step by step.",
      },
      { property: "og:title", content: "How It Works — Student Gig" },
      { property: "og:description", content: "Create a profile, apply for gigs, deliver work and get paid." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HowItWorksPage,
});

const STUDENT = [
  { icon: UserPlus, title: "Create your profile", text: "Register with your college, course and skills. Add a photo and an about section." },
  { icon: BadgeCheck, title: "Verify your college email", text: "Get a verified badge so clients know you're a real student." },
  { icon: Search, title: "Discover matching gigs", text: "Browse or get recommendations based on the skills you've listed." },
  { icon: FileText, title: "Send a proposal", text: "Write a cover letter, add your portfolio link and an expected timeline." },
  { icon: MessageSquare, title: "Collaborate", text: "Message the client, track your application status and deliver the work." },
  { icon: Wallet, title: "Earn and grow", text: "Completed gigs add to your earnings, portfolio and ratings." },
];

const CLIENT = [
  { icon: PlusCircle, title: "Post a gig", text: "Describe the project, required skills, budget, deadline and duration." },
  { icon: ClipboardList, title: "Review applicants", text: "Compare cover letters, skills, portfolios and student profiles." },
  { icon: UserCheck, title: "Accept the best fit", text: "Accept or reject applications. Students are notified instantly." },
  { icon: Star, title: "Complete and review", text: "Mark the project complete and leave a rating for the student." },
];

function Steps({ items }: { items: typeof STUDENT }) {
  return (
    <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s, i) => (
        <li key={s.title} className="card-hover rounded-2xl border bg-card p-6 shadow-soft">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
              <s.icon className="size-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Step {i + 1}</span>
          </div>
          <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="bg-gradient-hero">
        <div className="container-page py-16 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">How it works</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-extrabold sm:text-5xl">
            Simple for students. <span className="text-gradient">Easy for clients.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Student Gig keeps freelancing straightforward — clear briefs, transparent application status and honest reviews.
          </p>
        </div>
      </section>
      <section className="container-page py-16">
        <h2 className="text-3xl font-bold">For students</h2>
        <Steps items={STUDENT} />
        <Button asChild variant="hero" size="lg" className="mt-8">
          <Link to="/register" search={{ role: "student" }}>
            Start freelancing <ArrowRight />
          </Link>
        </Button>
      </section>
      <section className="border-t bg-surface py-16">
        <div className="container-page">
          <h2 className="text-3xl font-bold">For clients</h2>
          <Steps items={CLIENT} />
          <Button asChild size="lg" className="mt-8">
            <Link to="/register" search={{ role: "client" }}>
              Post your first gig <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}
