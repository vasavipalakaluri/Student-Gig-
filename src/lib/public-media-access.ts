export type PublicMediaBucket = "avatars" | "portfolio";

export type PublicProfileMedia = {
  id: string;
  avatar_url: string | null;
  is_suspended: boolean;
};

export type PublicPortfolioMedia = {
  student_id: string;
  image_url: string | null;
  file_url: string | null;
};

export function isPublicProfileMediaReference({
  bucket,
  path,
  ownerId,
  profile,
  portfolios,
}: {
  bucket: PublicMediaBucket;
  path: string;
  ownerId: string;
  profile: PublicProfileMedia;
  portfolios: PublicPortfolioMedia[];
}): boolean {
  if (profile.id !== ownerId || profile.is_suspended) return false;
  if (bucket === "avatars") return profile.avatar_url === path;

  return portfolios.some(
    (portfolio) =>
      portfolio.student_id === ownerId &&
      (portfolio.image_url === path || portfolio.file_url === path),
  );
}