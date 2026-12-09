import { describe, expect, it } from "vitest";
import { isPublicProfileMediaReference } from "@/lib/public-media-access";

const ownerId = "41a13fab-c13a-4a80-9865-c4fd1b52c991";
const otherId = "6d8ddac0-f7c4-48b4-9a26-3bc86b3ec389";
const avatarPath = `${ownerId}/avatar.png`;
const portfolioFilePath = `${ownerId}/project.pdf`;

describe("public profile media access", () => {
  it("only shares an active profile's explicitly selected avatar", () => {
    const profile = { id: ownerId, avatar_url: avatarPath, is_suspended: false };

    expect(
      isPublicProfileMediaReference({
        bucket: "avatars",
        path: avatarPath,
        ownerId,
        profile,
        portfolios: [],
      }),
    ).toBe(true);
    expect(
      isPublicProfileMediaReference({
        bucket: "avatars",
        path: `${ownerId}/unlisted.png`,
        ownerId,
        profile,
        portfolios: [],
      }),
    ).toBe(false);
    expect(
      isPublicProfileMediaReference({
        bucket: "avatars",
        path: avatarPath,
        ownerId,
        profile: { ...profile, is_suspended: true },
        portfolios: [],
      }),
    ).toBe(false);
  });

  it("only shares portfolio files linked to their active owner", () => {
    const profile = { id: ownerId, avatar_url: null, is_suspended: false };
    const portfolios = [
      { student_id: ownerId, image_url: null, file_url: portfolioFilePath },
      { student_id: otherId, image_url: null, file_url: `${otherId}/private.pdf` },
    ];

    expect(
      isPublicProfileMediaReference({
        bucket: "portfolio",
        path: portfolioFilePath,
        ownerId,
        profile,
        portfolios,
      }),
    ).toBe(true);
    expect(
      isPublicProfileMediaReference({
        bucket: "portfolio",
        path: `${ownerId}/unlisted.pdf`,
        ownerId,
        profile,
        portfolios,
      }),
    ).toBe(false);
    expect(
      isPublicProfileMediaReference({
        bucket: "portfolio",
        path: portfolioFilePath,
        ownerId,
        profile: { ...profile, is_suspended: true },
        portfolios,
      }),
    ).toBe(false);
  });
});