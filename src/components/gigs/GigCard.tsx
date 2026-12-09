import { Link } from "@tanstack/react-router";
import { Bookmark, BadgeCheck, CalendarClock, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import type { Gig } from "@/lib/queries";
import { daysLeft, formatBudget, formatDate, timeAgo } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useSavedGigs } from "@/hooks/use-saved-gigs";
import { cn } from "@/lib/utils";

export function GigCard({ gig }: { gig: Gig }) {
  const { role } = useAuth();
  const { isSaved, toggle } = useSavedGigs();
  const saved = isSaved(gig.id);
  const left = daysLeft(gig.deadline);

  return (
    <article className="card-hover group flex h-full flex-col rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <Badge variant="soft">
          <CategoryIcon name={gig.category?.icon} />
          {gig.category?.name ?? "General"}
        </Badge>
        {role !== "client" && (
          <button
            type="button"
            onClick={() => toggle(gig.id)}
            className={cn(
              "grid size-8 place-items-center rounded-full border transition-colors hover:border-primary/40 hover:text-primary",
              saved ? "border-primary/30 bg-primary-soft text-primary" : "text-muted-foreground",
            )}
            aria-label={saved ? "Remove from saved" : "Save gig"}
            aria-pressed={saved}
          >
            <Bookmark className={cn("size-4", saved && "fill-current")} />
          </button>
        )}
      </div>

      <Link to="/gigs/$gigId" params={{ gigId: gig.id }} className="mt-4 block">
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
          {gig.title}
        </h3>
      </Link>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
        {gig.client?.company || gig.client?.full_name || "Client"}
        {gig.client?.is_verified && <BadgeCheck className="size-4 text-brand-blue" />}
        <span className="mx-1">·</span>
        {timeAgo(gig.created_at)}
      </p>
      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{gig.description}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {gig.skills.slice(0, 4).map((s) => (
          <span key={s} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
            {s}
          </span>
        ))}
        {gig.skills.length > 4 && (
          <span className="rounded-full px-1.5 py-0.5 text-xs text-muted-foreground">+{gig.skills.length - 4}</span>
        )}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between border-t pt-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Budget</p>
            <p className="font-display text-lg font-bold">{formatBudget(gig.budget, gig.project_type)}</p>
          </div>
          <div className="text-right">
            <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" /> Deadline
            </p>
            <p className="font-medium">
              {formatDate(gig.deadline)}
              {left !== null && left >= 0 && left <= 7 && (
                <span className="ml-1 text-xs text-warning">
                  <Clock className="mb-0.5 inline size-3" /> {left}d
                </span>
              )}
            </p>
          </div>
        </div>
        <Button asChild className="mt-4 w-full" variant={role === "client" ? "outline" : "default"}>
          <Link to="/gigs/$gigId" params={{ gigId: gig.id }}>
            {role === "client" ? "View details" : "Apply Now"}
          </Link>
        </Button>
      </div>
    </article>
  );
}
