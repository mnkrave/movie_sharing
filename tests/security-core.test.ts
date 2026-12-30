import { describe, expect, it } from "vitest";
import { isCurrentUserMatch, isSamePerson } from "@/lib/auth-match";
import {
  type AppCustomCollection,
  type AppFriendGroup,
  buildGroupVisibilityContext,
  isCustomCollectionVisibleToUser,
  isRecommendationVisibleToUser,
  normalizeRecommendationTargetType,
  parseJsonSafe,
  parseMemberNames,
  sanitizeAvatarUrl,
  sanitizeTargetStringList,
  sanitizeTmdbImagePath,
} from "@/lib/store";

function makeCollection(overrides: Partial<AppCustomCollection> = {}): AppCustomCollection {
  return {
    id: "col-1",
    ownerId: "owner-1",
    ownerName: "Owner",
    name: "Test Collection",
    tagline: "",
    description: "",
    emoji: "🎬",
    posterPath: null,
    backdropPath: null,
    movies: [],
    visibility: "PRIVATE",
    approvalStatus: "APPROVED",
    targetType: "ALL",
    targetNames: [],
    targetGroupIds: [],
    targetUserIds: [],
    upvoterIds: [],
    comments: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Identity matching (lib/auth-match.ts)", () => {
  it("matches case-insensitively and ignores leading @", () => {
    expect(isSamePerson("@Lukas", "lukas")).toBe(true);
    expect(isSamePerson("Lukas", "Lukas Reinle")).toBe(true);
  });

  it("does not match short prefixes or conflicting surnames", () => {
    expect(isSamePerson("Al", "Al Pacino")).toBe(false);
    expect(isSamePerson("Lukas Meier", "Lukas Reinle")).toBe(false);
    expect(isSamePerson("", "Lukas")).toBe(false);
    expect(isSamePerson(null, "Lukas")).toBe(false);
  });

  it("enforces userId precedence to prevent name spoofing", () => {
    expect(
      isCurrentUserMatch(
        { userId: "u-1", name: "Lukas", email: "lukas@example.com" },
        { userId: "u-2", userName: "Lukas", userEmail: "lukas@example.com" }
      )
    ).toBe(false);

    expect(
      isCurrentUserMatch(
        { userId: "u-1", name: "Lukas" },
        { userId: "u-1", userName: "Different Display Name" }
      )
    ).toBe(true);
  });

  it("falls back to email then name when userId is absent", () => {
    expect(
      isCurrentUserMatch(
        { email: "USER@Example.com", name: "Other" },
        { userEmail: "user@example.com", userName: "Someone" }
      )
    ).toBe(true);

    expect(
      isCurrentUserMatch(
        { email: "a@example.com", name: "Lukas" },
        { userEmail: "b@example.com", userName: "Lukas" }
      )
    ).toBe(false);
  });
});

describe("Input & URL sanitization (lib/store.ts)", () => {
  it("sanitizes TMDB image paths and blocks protocol-relative/external URLs", () => {
    expect(sanitizeTmdbImagePath("/poster123.jpg")).toBe("/poster123.jpg");
    expect(sanitizeTmdbImagePath("//evil.example/x.jpg")).toBeNull();
    expect(sanitizeTmdbImagePath("https://image.tmdb.org/t/p/w500/a.jpg")).toBeNull();
    expect(sanitizeTmdbImagePath("javascript:alert(1)")).toBeNull();
    expect(sanitizeTmdbImagePath(123)).toBeNull();
  });

  it("sanitizes avatar URLs against strict HTTPS host allowlist", () => {
    expect(sanitizeAvatarUrl("https://image.tmdb.org/t/p/w200/abc.jpg")).toBe(
      "https://image.tmdb.org/t/p/w200/abc.jpg"
    );
    expect(sanitizeAvatarUrl("https://lh3.googleusercontent.com/a/photo")).toBe(
      "https://lh3.googleusercontent.com/a/photo"
    );
    expect(sanitizeAvatarUrl("http://image.tmdb.org/t/p/w200/abc.jpg")).toBeNull();
    expect(sanitizeAvatarUrl("https://evil.example/avatar.png")).toBeNull();
    expect(sanitizeAvatarUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeAvatarUrl("data:image/svg+xml,<svg/>")).toBeNull();
  });

  it("parses JSON safely and enforces target list bounds", () => {
    expect(parseJsonSafe('{"ok":true}', { ok: false })).toEqual({ ok: true });
    expect(parseJsonSafe("{broken-json", ["fallback"])).toEqual(["fallback"]);
    expect(parseJsonSafe(null, 42)).toBe(42);

    expect(normalizeRecommendationTargetType("groups")).toBe("GROUPS");
    expect(normalizeRecommendationTargetType("INVALID")).toBe("ALL");

    const huge = Array.from({ length: 10 }, (_, i) => `  item-${i}-${"x".repeat(120)}  `);
    const cleaned = sanitizeTargetStringList(huge, 3);
    expect(cleaned).toHaveLength(3);
    expect(cleaned[0].length).toBeLessThanOrEqual(100);
    expect(sanitizeTargetStringList([123, "", "  ok  "], 5)).toEqual(["ok"]);
  });

  it("normalizes member names from arrays, JSON strings, and CSV", () => {
    expect(parseMemberNames(["@Alice", " Bob ", ""])).toEqual(["Alice", "Bob"]);
    expect(parseMemberNames('["@Alice","Bob"]')).toEqual(["Alice", "Bob"]);
    expect(parseMemberNames("@Alice, Bob , ")).toEqual(["Alice", "Bob"]);
  });
});

describe("Visibility & privacy scoping (lib/store.ts)", () => {
  const sampleGroups: AppFriendGroup[] = [
    {
      id: "grp-cinema",
      ownerId: "owner-1",
      ownerName: "Owner",
      name: "Kino-Crew",
      emoji: "🎬",
      memberNames: ["Friend"],
    },
  ];
  const { myGroupIds, myGroupNamesByOwner } = buildGroupVisibilityContext(sampleGroups);

  it("unauthenticated viewers only see PUBLIC + APPROVED collections", () => {
    expect(
      isCustomCollectionVisibleToUser(makeCollection({ visibility: "PUBLIC", approvalStatus: "APPROVED" }))
    ).toBe(true);
    expect(
      isCustomCollectionVisibleToUser(makeCollection({ visibility: "PUBLIC", approvalStatus: "PENDING" }))
    ).toBe(false);
    expect(
      isCustomCollectionVisibleToUser(makeCollection({ visibility: "PUBLIC", approvalStatus: "REJECTED" }))
    ).toBe(false);
    expect(
      isCustomCollectionVisibleToUser(makeCollection({ visibility: "FRIENDS", approvalStatus: "APPROVED" }))
    ).toBe(false);
    expect(
      isCustomCollectionVisibleToUser(makeCollection({ visibility: "PRIVATE", approvalStatus: "APPROVED" }))
    ).toBe(false);
  });

  it("PRIVATE collections are visible strictly to the owner (not friends, not even admins)", () => {
    const priv = makeCollection({ visibility: "PRIVATE", ownerId: "owner-1" });
    expect(isCustomCollectionVisibleToUser(priv, "owner-1", "Owner", false, new Set())).toBe(true);
    expect(isCustomCollectionVisibleToUser(priv, "friend-1", "Friend", false, new Set(["owner-1"]))).toBe(false);
    expect(isCustomCollectionVisibleToUser(priv, "admin-1", "Admin", true, new Set(["owner-1"]))).toBe(false);
  });

  it("PUBLIC PENDING collections are visible to owner, admins, and accepted friends, but not strangers", () => {
    const pendingPublic = makeCollection({ visibility: "PUBLIC", approvalStatus: "PENDING", ownerId: "owner-1" });
    expect(isCustomCollectionVisibleToUser(pendingPublic, "owner-1", "Owner", false, new Set())).toBe(true);
    expect(isCustomCollectionVisibleToUser(pendingPublic, "admin-1", "Admin", true, new Set())).toBe(true);
    expect(isCustomCollectionVisibleToUser(pendingPublic, "friend-1", "Friend", false, new Set(["owner-1"]))).toBe(true);
    expect(isCustomCollectionVisibleToUser(pendingPublic, "stranger-1", "Stranger", false, new Set())).toBe(false);
  });

  it("FRIENDS collections require confirmed friendship and enforce target group/user scoping", () => {
    const friendsAll = makeCollection({ visibility: "FRIENDS", ownerId: "owner-1", targetType: "ALL" });
    expect(isCustomCollectionVisibleToUser(friendsAll, "friend-1", "Friend", false, new Set(["owner-1"]))).toBe(true);
    expect(isCustomCollectionVisibleToUser(friendsAll, "stranger-1", "Stranger", false, new Set())).toBe(false);

    const friendsGroup = makeCollection({
      visibility: "FRIENDS",
      ownerId: "owner-1",
      targetType: "GROUPS",
      targetGroupIds: ["grp-cinema"],
    });
    expect(
      isCustomCollectionVisibleToUser(
        friendsGroup,
        "friend-1",
        "Friend",
        false,
        new Set(["owner-1"]),
        myGroupIds,
        myGroupNamesByOwner
      )
    ).toBe(true);
    expect(
      isCustomCollectionVisibleToUser(
        friendsGroup,
        "other-friend",
        "Other",
        false,
        new Set(["owner-1"]),
        new Set(),
        new Map()
      )
    ).toBe(false);
  });

  it("enforces explicit targetUserIds without allowing legacy targetNames bypass", () => {
    const targeted = {
      userId: "owner-1",
      targetType: "CUSTOM",
      targetUserIds: ["allowed-user"],
      targetNames: ["Impostor"],
    };
    expect(isRecommendationVisibleToUser(targeted, "owner-1", "Owner")).toBe(true);
    expect(isRecommendationVisibleToUser(targeted, "allowed-user", "Allowed")).toBe(true);
    expect(isRecommendationVisibleToUser(targeted, "impostor-id", "Impostor")).toBe(false);
  });

  it("matches legacy @GroupName only against groups owned by the recommendation author", () => {
    const rec = {
      userId: "owner-1",
      targetType: "GROUPS",
      targetNames: ["@Kino-Crew"],
      targetGroupIds: [],
      targetUserIds: [],
    };
    expect(isRecommendationVisibleToUser(rec, "friend-1", "Friend", new Set(), myGroupNamesByOwner)).toBe(true);

    const wrongOwnerRec = { ...rec, userId: "different-owner" };
    expect(isRecommendationVisibleToUser(wrongOwnerRec, "friend-1", "Friend", new Set(), myGroupNamesByOwner)).toBe(
      false
    );
  });
});
