import { useFileUrl } from "@/lib/storage";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export function UserAvatar({
  path,
  name,
  className,
}: {
  path?: string | null;
  name?: string | null;
  className?: string;
}) {
  const { data: url } = useFileUrl("avatars", path);
  return (
    <span
      className={cn(
        "relative inline-grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-brand text-sm font-semibold text-primary-foreground",
        className,
      )}
    >
      {url ? (
        <img src={url} alt={name ?? "Profile photo"} className="size-full object-cover" loading="lazy" />
      ) : (
        <span>{initials(name)}</span>
      )}
    </span>
  );
}
