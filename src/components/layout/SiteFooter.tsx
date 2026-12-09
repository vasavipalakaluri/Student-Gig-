import { Link } from "@tanstack/react-router";
import { Github, Instagram, Linkedin, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="bg-gradient-ink text-ink-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm text-ink-foreground/70">
            Your Skills. Your Gigs. Your Earnings. The freelancing marketplace built for college students.
          </p>
          <div className="mt-5 flex gap-2">
            {[
              { Icon: Instagram, label: "Instagram" },
              { Icon: Linkedin, label: "LinkedIn" },
              { Icon: Twitter, label: "X (Twitter)" },
              { Icon: Github, label: "GitHub" },
            ].map(({ Icon, label }) => (
              <a
                key={label}
                href="#"
                aria-label={label}
                className="grid size-9 place-items-center rounded-lg border border-ink-foreground/15 text-ink-foreground/80 transition-colors hover:border-ink-foreground/40 hover:text-ink-foreground"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="md:col-span-2">
          <h4 className="text-sm font-semibold">Platform</h4>
          <ul className="mt-4 space-y-2 text-sm text-ink-foreground/70">
            <li><Link to="/gigs" className="hover:text-ink-foreground">Explore Gigs</Link></li>
            <li><Link to="/how-it-works" className="hover:text-ink-foreground">How It Works</Link></li>
            <li><Link to="/register" className="hover:text-ink-foreground">Start Freelancing</Link></li>
          </ul>
        </div>
        <div className="md:col-span-2">
          <h4 className="text-sm font-semibold">Company</h4>
          <ul className="mt-4 space-y-2 text-sm text-ink-foreground/70">
            <li><Link to="/about" className="hover:text-ink-foreground">About Us</Link></li>
            <li><Link to="/register" className="hover:text-ink-foreground">Hire Students</Link></li>
            <li><Link to="/auth" className="hover:text-ink-foreground">Login</Link></li>
          </ul>
        </div>
        <div className="md:col-span-4">
          <h4 className="text-sm font-semibold">Contact</h4>
          <ul className="mt-4 space-y-3 text-sm text-ink-foreground/70">
            <li className="flex items-center gap-2"><Mail className="size-4" /> hello@studentgig.app</li>
            <li className="flex items-center gap-2"><Phone className="size-4" /> +91 98765 43210</li>
            <li className="flex items-center gap-2"><MapPin className="size-4" /> Bengaluru, India</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-foreground/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-foreground/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Student Gig. All rights reserved.</p>
          <p>Made for students, by students.</p>
        </div>
      </div>
    </footer>
  );
}
