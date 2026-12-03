/** Adds https:// when missing and upgrades http:// is left alone. Returns null if not a valid web URL. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, "")}`;
  try {
    const u = new URL(withScheme);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

const KNOWN: Record<string, string> = {
  "wa.me": "Chat with me on WhatsApp",
  "whatsapp.com": "Chat with me on WhatsApp",
  "instagram.com": "Instagram",
  "tiktok.com": "TikTok",
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "x.com": "X",
  "twitter.com": "X",
  "facebook.com": "Facebook",
  "spotify.com": "Spotify",
  "audiomack.com": "Audiomack",
  "t.me": "Telegram",
};

export function titleFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    for (const [k, v] of Object.entries(KNOWN)) if (host === k || host.endsWith(`.${k}`)) return v;
    const base = host.split(".").slice(-2, -1)[0] ?? host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "My link";
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
