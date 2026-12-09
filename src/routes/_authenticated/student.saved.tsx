import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { PageHeader } from "@/components/layout/AppShell";
import { GigCard } from "@/components/gigs/GigCard";
import { CardGridSkeleton, EmptyState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { GIG_SELECT, type Gig } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/student/saved")({ component: Page });

function Page() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["saved-gigs", user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_gigs").select(`gig:gigs(${GIG_SELECT})`).eq("user_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as { gig: Gig | null }[]).map((d) => d.gig).filter(Boolean) as Gig[];
    },
  });
  return (
    <div>
      <PageHeader title="Saved gigs" description="Gigs you've bookmarked for later." />
      {isLoading ? <CardGridSkeleton count={3} /> : !data?.length ? (
        <EmptyState icon={<Bookmark className="size-6" />} title="No saved gigs" action={<Button asChild><Link to="/gigs">Explore gigs</Link></Button>} />
      ) : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{data.map((g) => <GigCard key={g.id} gig={g} />)}</div>}
    </div>
  );
}
