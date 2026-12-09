import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Applied", "Under review", "Accepted", "Completed"];

export function ApplicationTracker({ status }: { status: string }) {
  if (status === "rejected") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-destructive-soft px-3 py-2 text-xs font-medium text-destructive">
        <X className="size-4" /> The client chose another applicant this time. Keep applying!
      </div>
    );
  }
  const reached = status === "completed" ? 4 : status === "accepted" ? 3 : 2;
  return (
    <ol className="flex items-center gap-1" aria-label={`Application progress: ${status}`}>
      {STEPS.map((label, i) => {
        const done = i < reached;
        return (
          <li key={label} className="flex flex-1 items-center gap-1">
            <div className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full border text-[10px] font-bold",
                  done ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("whitespace-nowrap text-[10px] font-medium", done ? "text-foreground" : "text-muted-foreground")}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span className={cn("mb-4 h-0.5 flex-1 rounded", i < reached - 1 ? "bg-primary" : "bg-border")} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
