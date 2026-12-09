import { useState, type ReactNode } from "react";
import { Link, Navigate } from "@tanstack/react-router";
import {
  Bell,
  Bookmark,
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { FullPageLoader } from "@/components/shared/States";
import { NotificationBell } from "./NotificationBell";
import { dashboardPath, useAuth, type Role } from "@/lib/auth";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV: Record<Role, NavItem[]> = {
  student: [
    { to: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { to: "/gigs", label: "Explore Gigs", icon: Search },
    { to: "/student/applications", label: "My Applications", icon: FileText },
    { to: "/student/saved", label: "Saved Gigs", icon: Bookmark },
    { to: "/student/portfolio", label: "My Portfolio", icon: FolderKanban },
    { to: "/student/profile", label: "My Profile", icon: User },
    { to: "/messages", label: "Messages", icon: MessageSquare },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ],
  client: [
    { to: "/client", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { to: "/client/gigs", label: "My Gigs", icon: Briefcase, exact: true },
    { to: "/client/gigs/new", label: "Post a Gig", icon: PlusCircle },
    { to: "/client/applications", label: "Applications", icon: FileText },
    { to: "/gigs", label: "Browse Marketplace", icon: Search },
    { to: "/messages", label: "Messages", icon: MessageSquare },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { to: "/admin", label: "Admin Overview", icon: ShieldCheck, exact: true },
    { to: "/gigs", label: "Marketplace", icon: Search },
    { to: "/messages", label: "Messages", icon: MessageSquare },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ],
};

function SidebarNav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV[role].map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact }}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
        >
          <item.icon className="size-4" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children, requireRole }: { children: ReactNode; requireRole?: Role }) {
  const { profile, role, loading, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  if (loading || !role) return <FullPageLoader />;
  if (requireRole && role !== requireRole) return <Navigate to={dashboardPath(role)} replace />;

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 lg:flex">
        <Logo className="px-2" />
        <div className="mt-8 flex-1 overflow-y-auto">
          <SidebarNav role={role} />
        </div>
        <div className="rounded-xl border bg-muted/50 p-3">
          <div className="flex items-center gap-3">
            <UserAvatar path={profile?.avatar_url} name={profile?.full_name} className="size-9" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{profile?.full_name}</p>
              <p className="text-xs capitalize text-muted-foreground">{role}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="mt-2 w-full justify-start" onClick={() => signOut()}>
            <LogOut /> Log out
          </Button>
        </div>
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-5">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Logo />
          <div className="mt-8">
            <SidebarNav role={role} onNavigate={() => setOpen(false)} />
          </div>
          <Button variant="outline" className="mt-6 w-full" onClick={() => signOut()}>
            <LogOut /> Log out
          </Button>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <div className="lg:hidden">
              <Logo />
            </div>
          </div>
          <div className="flex items-center gap-1">
            {role === "client" && (
              <Button asChild variant="hero" size="sm" className="mr-2 hidden sm:inline-flex">
                <Link to="/client/gigs/new">
                  <PlusCircle /> Post a gig
                </Link>
              </Button>
            )}
            <NotificationBell />
            <Link to="/settings" className="ml-1 rounded-full" aria-label="Settings">
              <UserAvatar path={profile?.avatar_url} name={profile?.full_name} className="size-9" />
            </Link>
          </div>
        </header>
        {profile?.is_suspended && (
          <div className="flex items-center gap-2 border-b border-destructive/20 bg-destructive-soft px-6 py-3 text-sm text-destructive">
            <ShieldAlert className="size-4" />
            Your account is suspended. You can browse, but posting, applying and messaging are disabled.
          </div>
        )}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "primary",
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  hint?: string;
  tone?: "primary" | "blue" | "success" | "warning";
}) {
  const toneClass = {
    primary: "bg-primary-soft text-primary",
    blue: "bg-brand-blue-soft text-brand-blue",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
  }[tone];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={`grid size-9 place-items-center rounded-xl ${toneClass}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
