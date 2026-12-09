import { Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link to="/" className={cn("group flex items-center gap-2", className)} aria-label="Student Gig home">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow transition-transform group-hover:-rotate-6">
        <GraduationCap className="size-5" />
      </span>
      <span
        className={cn(
          "font-display text-lg font-bold tracking-tight",
          light ? "text-ink-foreground" : "text-foreground",
        )}
      >
        Student<span className="text-gradient">Gig</span>
      </span>
    </Link>
  );
}
