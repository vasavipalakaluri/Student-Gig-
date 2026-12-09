import { formatDistanceToNow, format, differenceInCalendarDays } from "date-fns";

export function formatMoney(value: number | string | null | undefined) {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatBudget(budget: number | string, projectType: string) {
  return projectType === "hourly" ? `${formatMoney(budget)}/hr` : formatMoney(budget);
}

export function timeAgo(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDate(date: string | Date | null | undefined) {
  if (!date) return "Flexible";
  return format(new Date(date), "d MMM yyyy");
}

export function daysLeft(date: string | null | undefined) {
  if (!date) return null;
  return differenceInCalendarDays(new Date(date), new Date());
}

export function initials(name: string | null | undefined) {
  if (!name) return "SG";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function parseList(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input.split(/[,\n]/)) {
    const v = raw.trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again.") {
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}
