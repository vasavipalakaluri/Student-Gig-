import { createServerFn } from "@tanstack/react-start";
import {
  isPublicProfileMediaReference,
  type PublicPortfolioMedia,
} from "@/lib/public-media-access";

type PublicMediaInput = {
  bucket: "avatars" | "portfolio";
  path: string;
};

const objectPathPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/[A-Za-z0-9][A-Za-z0-9_-]{0,63}(?:\.[A-Za-z0-9]{1,16})?$/i;

function validatePublicMediaInput(input: unknown): PublicMediaInput {
  if (typeof input !== "object" || input === null) {
    throw new Error("Invalid media reference.");
  }

  const candidate = input as { bucket?: unknown; path?: unknown };
  if (
    (candidate.bucket !== "avatars" && candidate.bucket !== "portfolio") ||
    typeof candidate.path !== "string" ||
    candidate.path.length > 256 ||
    !objectPathPattern.test(candidate.path)
  ) {
    throw new Error("Invalid media reference.");
  }

  return { bucket: candidate.bucket, path: candidate.path };
}

export const getPublicMediaUrl = createServerFn({ method: "POST" })
  .inputValidator(validatePublicMediaInput)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ownerId = data.path.split("/")[0];
    if (!ownerId) return null;

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id,avatar_url,is_suspended")
      .eq("id", ownerId)
      .maybeSingle();
    if (profileError) throw new Error("Unable to resolve profile media.");
    if (!profile) return null;

    const portfolios: PublicPortfolioMedia[] = [];
    if (data.bucket === "portfolio") {
      const { data: image, error: imageError } = await supabaseAdmin
        .from("portfolios")
        .select("student_id,image_url,file_url")
        .eq("student_id", ownerId)
        .eq("image_url", data.path)
        .limit(1)
        .maybeSingle();
      if (imageError) throw new Error("Unable to resolve profile media.");
      if (image) portfolios.push(image);

      const { data: file, error: fileError } = await supabaseAdmin
        .from("portfolios")
        .select("student_id,image_url,file_url")
        .eq("student_id", ownerId)
        .eq("file_url", data.path)
        .limit(1)
        .maybeSingle();
      if (fileError) throw new Error("Unable to resolve profile media.");
      if (file) portfolios.push(file);
    }

    if (
      !isPublicProfileMediaReference({
        bucket: data.bucket,
        path: data.path,
        ownerId,
        profile,
        portfolios,
      })
    ) {
      return null;
    }

    const { data: signedFile, error: signedUrlError } = await supabaseAdmin.storage
      .from(data.bucket)
      .createSignedUrl(data.path, 60 * 60);
    if (signedUrlError) throw new Error("Unable to resolve profile media.");
    return signedFile.signedUrl;
  });