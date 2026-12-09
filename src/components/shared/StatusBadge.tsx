import { CheckCircle2, CircleDot, Clock, XCircle, Loader, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const APP: Record<string, { label: string; variant: "warning" | "blue" | "destructive" | "success"; Icon: typeof Clock }> = {
  pending: { label: "Pending", variant: "warning", Icon: Clock },
  accepted: { label: "Accepted", variant: "blue", Icon: CircleDot },
  rejected: { label: "Rejected", variant: "destructive", Icon: XCircle },
  completed: { label: "Completed", variant: "success", Icon: CheckCircle2 },
};

const GIG: Record<string, { label: string; variant: "success" | "blue" | "soft" | "muted"; Icon: typeof Clock }> = {
  open: { label: "Open", variant: "success", Icon: CircleDot },
  in_progress: { label: "In progress", variant: "blue", Icon: Loader },
  completed: { label: "Completed", variant: "soft", Icon: CheckCircle2 },
  closed: { label: "Closed", variant: "muted", Icon: Lock },
};

export function ApplicationStatusBadge({ status }: { status: string }) {
  const s = APP[status] ?? APP.pending;
  return (
    <Badge variant={s.variant}>
      <s.Icon /> {s.label}
    </Badge>
  );
}

export function GigStatusBadge({ status }: { status: string }) {
  const s = GIG[status] ?? GIG.open;
  return (
    <Badge variant={s.variant}>
      <s.Icon /> {s.label}
    </Badge>
  );
}
