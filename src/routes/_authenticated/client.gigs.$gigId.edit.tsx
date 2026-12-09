import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/AppShell";
import { GigForm } from "@/components/client/GigForm";
import { FullPageLoader } from "@/components/shared/States";
import { gigQuery } from "@/lib/queries";
export const Route = createFileRoute("/_authenticated/client/gigs/$gigId/edit")({ component: Page });
function Page() {
  const { gigId } = Route.useParams();
  const { data, isLoading } = useQuery(gigQuery(gigId));
  if (isLoading) return <FullPageLoader />;
  if (!data) return <p>Gig not found.</p>;
  return <div><PageHeader title="Edit gig" /><GigForm gig={data} /></div>;
}
