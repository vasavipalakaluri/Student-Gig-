import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl } from "@/lib/public-media.functions";

export type Bucket = "avatars" | "portfolio";

const MAX_BYTES: Record<Bucket, number> = { avatars: 5 * 1024 * 1024, portfolio: 20 * 1024 * 1024 };

/** Upload a file into the signed-in user's folder and return its storage path. */
export async function uploadFile(bucket: Bucket, userId: string, file: File) {
  if (file.size > MAX_BYTES[bucket]) {
    throw new Error(`File is too large (max ${MAX_BYTES[bucket] / 1024 / 1024}MB)`);
  }
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return path;
}

/** Files are private; resolve a stored path to a temporary signed link. External URLs pass through. */
export function useFileUrl(bucket: Bucket, path: string | null | undefined) {
  const resolvePublicMediaUrl = useServerFn(getPublicMediaUrl);
  return useQuery({
    queryKey: ["file-url", bucket, path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null;
      if (/^https?:\/\//.test(path)) return path;
      const { data: sessionData } = await supabase.auth.getSession();
      const ownerId = path.split("/")[0];
      if (ownerId && sessionData.session?.user.id === ownerId) {
        const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60);
        if (error) throw error;
        return data.signedUrl;
      }
      return resolvePublicMediaUrl({ data: { bucket, path } });
    },
  });
}
