import {
  Briefcase,
  Clapperboard,
  Code2,
  Figma,
  Megaphone,
  Palette,
  PenLine,
  Smartphone,
  Table2,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Code2,
  Palette,
  PenLine,
  Clapperboard,
  Table2,
  Megaphone,
  Figma,
  Smartphone,
  Briefcase,
};

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Briefcase;
  return <Icon className={className} />;
}
