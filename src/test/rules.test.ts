import { describe, expect, it } from "vitest";
import { isValidUsername, sanitizeUsername } from "@/lib/username";
import { normalizeUrl, titleFromUrl } from "@/lib/url";
import { isBot } from "@/lib/bots";
import { isProTheme } from "@/lib/themes";

describe("usernames", () => {
  it("accepts lowercase letters, digits, dot and underscore, 2–30 chars", () => {
    expect(isValidUsername("akosua.bakes_1")).toBe(true);
    expect(isValidUsername("a")).toBe(false);
    expect(isValidUsername("a".repeat(31))).toBe(false);
  });
  it("rejects leading/trailing dot or underscore and double dots", () => {
    expect(isValidUsername(".kofi")).toBe(false);
    expect(isValidUsername("kofi_")).toBe(false);
    expect(isValidUsername("ko..fi")).toBe(false);
  });
  it("sanitises input to lowercase allowed characters", () => {
    expect(sanitizeUsername("Kofi Mensah!")).toBe("kofimensah");
  });
});

describe("links", () => {
  it("adds https:// when missing", () => {
    expect(normalizeUrl("wa.me/233241234567")).toBe("https://wa.me/233241234567");
  });
  it("rejects things that aren't web links", () => {
    expect(normalizeUrl("hello")).toBeNull();
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
  });
  it("auto-titles from the domain", () => {
    expect(titleFromUrl("https://wa.me/233")).toBe("Chat with me on WhatsApp");
    expect(titleFromUrl("https://www.akosuabakes.com/shop")).toBe("Akosuabakes");
  });
});

describe("bots and plans", () => {
  it("treats link-preview fetchers as bots", () => {
    expect(isBot("facebookexternalhit/1.1")).toBe(true);
    expect(isBot("WhatsApp/2.23.20.0 A")).toBe(true);
    expect(isBot("Mozilla/5.0 (Linux; Android 12; SM-A135F) AppleWebKit/537.36 Chrome/119 Mobile Safari/537.36")).toBe(false);
  });
  it("coral and night are Pro themes", () => {
    expect(isProTheme("coral")).toBe(true);
    expect(isProTheme("night")).toBe(true);
    expect(isProTheme("dusk")).toBe(false);
  });
});
