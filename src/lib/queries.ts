import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const GIG_SELECT =
  "*, category:categories(id,name,slug,icon), client:profiles!gigs_client_id_fkey(id,full_name,company,avatar_url,is_verified)";

export type Category = Tables<"categories">;
export type Gig = Tables<"gigs"> & {
  category: Pick<Category, "id" | "name" | "slug" | "icon"> | null;
  client: Pick<Tables<"profiles">, "id" | "full_name" | "company" | "avatar_url" | "is_verified"> | null;
};
export type ApplicationStatus = Tables<"applications">["status"];

export interface GigFilters {
  q?: string;
  category?: string;
  budget?: string;
  type?: string;
  sort?: string;
}

export const BUDGET_RANGES: Record<string, { label: string; min?: number; max?: number }> = {
  "under-1k": { label: "Under ₹1,000", max: 999 },
  "1k-5k": { label: "₹1,000 – ₹5,000", min: 1000, max: 5000 },
  "5k-10k": { label: "₹5,000 – ₹10,000", min: 5000, max: 10000 },
  "10k-plus": { label: "₹10,000+", min: 10000 },
};

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["categories"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

export const categoryCountsQuery = () =>
  queryOptions({
    queryKey: ["category-counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gigs").select("category_id").eq("status", "open");
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const g of data) if (g.category_id) counts[g.category_id] = (counts[g.category_id] ?? 0) + 1;
      return counts;
    },
  });

export function sanitizeSearch(q: string) {
  return q.replace(/[%_\\]/g, " ").trim().toLowerCase().slice(0, 80);
}

export const gigsQuery = (filters: GigFilters, categoryId?: string) =>
  queryOptions({
    queryKey: ["gigs", filters, categoryId],
    queryFn: async () => {
      let q = supabase.from("gigs").select(GIG_SELECT).eq("status", "open");
      const term = filters.q ? sanitizeSearch(filters.q) : "";
      if (term) q = q.ilike("search_text", `%${term}%`);
      if (categoryId) q = q.eq("category_id", categoryId);
      if (filters.type === "fixed" || filters.type === "hourly") q = q.eq("project_type", filters.type);
      const range = filters.budget ? BUDGET_RANGES[filters.budget] : undefined;
      if (range?.min !== undefined) q = q.gte("budget", range.min);
      if (range?.max !== undefined) q = q.lte("budget", range.max);
      if (filters.sort === "budget-high") q = q.order("budget", { ascending: false });
      else if (filters.sort === "budget-low") q = q.order("budget", { ascending: true });
      else q = q.order("created_at", { ascending: false });
      const { data, error } = await q.limit(200);
      if (error) throw error;
      return data as unknown as Gig[];
    },
  });

export const latestGigsQuery = (limit = 6) =>
  queryOptions({
    queryKey: ["gigs", "latest", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gigs")
        .select(GIG_SELECT)
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data as unknown as Gig[];
    },
  });

export const gigQuery = (id: string) =>
  queryOptions({
    queryKey: ["gig", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("gigs").select(GIG_SELECT).eq("id", id).maybeSingle();
      if (error) throw error;
      return data as unknown as Gig | null;
    },
  });

export const savedGigIdsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["saved-ids", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_gigs").select("gig_id").eq("user_id", userId!);
      if (error) throw error;
      return new Set(data.map((d) => d.gig_id));
    },
  });

export const APP_SELECT_FOR_STUDENT =
  "*, gig:gigs(id,title,budget,project_type,deadline,status,client_id, client:profiles!gigs_client_id_fkey(id,full_name,company))";

export const APP_SELECT_FOR_CLIENT =
  "*, gig:gigs(id,title,budget,project_type,status), student:profiles!applications_student_id_fkey(id,full_name,avatar_url,college,course,academic_year,is_verified,skills)";

export type StudentApplication = Tables<"applications"> & {
  gig: (Pick<Gig, "id" | "title" | "budget" | "project_type" | "deadline" | "status" | "client_id"> & {
    client: { id: string; full_name: string; company: string | null } | null;
  }) | null;
};

export type ClientApplication = Tables<"applications"> & {
  gig: Pick<Gig, "id" | "title" | "budget" | "project_type" | "status"> | null;
  student: Pick<
    Tables<"profiles">,
    "id" | "full_name" | "avatar_url" | "college" | "course" | "academic_year" | "is_verified" | "skills"
  > | null;
};

export const myApplicationsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["my-applications", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(APP_SELECT_FOR_STUDENT)
        .eq("student_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as StudentApplication[];
    },
  });

export const clientGigsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["client-gigs", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gigs")
        .select(`${GIG_SELECT}, applications(count)`)
        .eq("client_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as (Gig & { applications: { count: number }[] })[];
    },
  });

export const receivedApplicationsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["received-applications", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: gigs, error: gErr } = await supabase.from("gigs").select("id").eq("client_id", userId!);
      if (gErr) throw gErr;
      if (gigs.length === 0) return [] as ClientApplication[];
      const { data, error } = await supabase
        .from("applications")
        .select(APP_SELECT_FOR_CLIENT)
        .in(
          "gig_id",
          gigs.map((g) => g.id),
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ClientApplication[];
    },
  });

export const notificationsQuery = (userId: string | undefined, limit = 30) =>
  queryOptions({
    queryKey: ["notifications", userId, limit],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });

export const portfolioQuery = (studentId: string | undefined) =>
  queryOptions({
    queryKey: ["portfolio", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("portfolios")
        .select("*")
        .eq("student_id", studentId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const reviewsQuery = (studentId: string | undefined) =>
  queryOptions({
    queryKey: ["reviews", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*, reviewer:profiles!reviews_reviewer_id_fkey(id,full_name,company,avatar_url), gig:gigs(id,title)")
        .eq("student_id", studentId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
