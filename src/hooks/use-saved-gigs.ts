import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { savedGigIdsQuery } from "@/lib/queries";
import { errorMessage } from "@/lib/format";

export function useSavedGigs() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: saved } = useQuery(savedGigIdsQuery(user?.id));

  const mutation = useMutation({
    mutationFn: async (gigId: string) => {
      if (!user) throw new Error("Sign in to save gigs");
      if (saved?.has(gigId)) {
        const { error } = await supabase.from("saved_gigs").delete().eq("user_id", user.id).eq("gig_id", gigId);
        if (error) throw error;
        return false;
      }
      const { error } = await supabase.from("saved_gigs").insert({ user_id: user.id, gig_id: gigId });
      if (error) throw error;
      return true;
    },
    onSuccess: (isSaved) => {
      toast.success(isSaved ? "Gig saved" : "Removed from saved gigs");
      qc.invalidateQueries({ queryKey: ["saved-ids", user?.id] });
      qc.invalidateQueries({ queryKey: ["saved-gigs", user?.id] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return {
    isSaved: (id: string) => !!saved?.has(id),
    toggle: (id: string) => {
      if (!user) {
        navigate({ to: "/auth", search: { redirect: `/gigs/${id}` } });
        return;
      }
      mutation.mutate(id);
    },
    pending: mutation.isPending,
  };
}
