import { describe, expect, it } from "vitest";
import { avatarTypeForPath, isAvatarType } from "@/lib/avatar";
import { platformById } from "@/lib/platforms";

describe("profile photo types", () => {
  it("refuses SVG uploads", () => expect(isAvatarType("image/svg+xml")).toBe(false));
  it("accepts webp uploads", () => expect(isAvatarType("image/webp")).toBe(true));
  it("never serves an svg path", () => expect(avatarTypeForPath("u/avatar-1.svg")).toBeNull());
  it("serves jpeg paths as image/jpeg", () => expect(avatarTypeForPath("u/avatar-1.jpeg")).toBe("image/jpeg"));
});

describe("social link urls", () => {
  it("refuses javascript: in a website link", () => expect(platformById("website")!.toUrl("javascript:alert(1)")).toBeNull());
  it("builds an https instagram link", () => expect(platformById("instagram")!.toUrl("@ama")).toBe("https://instagram.com/ama"));
  it("keeps email links as mailto:", () => expect(platformById("email")!.toUrl("a@b.com")).toBe("mailto:a@b.com"));
});
