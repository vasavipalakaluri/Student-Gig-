import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Lightbulb, ShieldCheck, Users } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import aboutImg from "@/assets/about-student.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — Student Gig" },
      {
        name: "description",
        content: "Student Gig helps college students earn from their skills and gives clients access to motivated fresh talent.",
      },
      { property: "og:title", content: "About Us — Student Gig" },
      { property: "og:description", content: "Our mission: make real-world work accessible to every college student." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const VALUES = [
  { icon: Lightbulb, title: "Opportunity first", text: "Every student deserves a chance to prove their skills on real projects." },
  { icon: ShieldCheck, title: "Trust and safety", text: "Verified students, moderated listings and transparent reviews." },
  { icon: Users, title: "Community", text: "A supportive network of students, mentors and clients who love fresh ideas." },
  { icon: Heart, title: "Fair work", text: "Clear budgets and deadlines upfront, so everyone knows what to expect." },
];

function AboutPage() {
  return (
    <PublicLayout>
      <section className="container-page grid items-center gap-12 py-16 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">About Student Gig</p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
            Helping students turn talent into <span className="text-gradient">real experience.</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">
            Student Gig started with a simple observation: college students are full of skills, but most freelancing
            platforms are built for seasoned professionals. We built a marketplace where beginners and fresh talent
            get a fair shot — and where clients discover motivated people ready to deliver.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              ["8+", "Skill categories"],
              ["100%", "Student-focused"],
              ["₹0", "Joining fee"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-2xl border bg-card p-4 shadow-soft">
                <p className="font-display text-2xl font-bold text-gradient">{n}</p>
                <p className="text-xs text-muted-foreground">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <img
          src={aboutImg}
          alt="A student working on a design project at her laptop"
          width={1600}
          height={1008}
          loading="lazy"
          className="w-full rounded-3xl border-4 border-card object-cover shadow-lift"
        />
      </section>
      <section className="border-t bg-surface py-16">
        <div className="container-page">
          <h2 className="text-3xl font-bold">What we stand for</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title} className="rounded-2xl border bg-card p-6 shadow-soft">
                <v.icon className="size-6 text-primary" />
                <h3 className="mt-4 font-semibold">{v.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="lg">
              <Link to="/register" search={{ role: "student" }}>
                Join as a student
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/gigs">Explore gigs</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
