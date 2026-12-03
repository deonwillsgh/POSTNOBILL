import type { ComponentType } from "react";
import { Globe, Link as LinkIcon, Mail, Phone } from "lucide-react";
import {
  AudiomackMark,
  FacebookMark,
  InstagramMark,
  SnapchatMark,
  SpotifyMark,
  TelegramMark,
  ThreadsMark,
  TikTokMark,
  WhatsAppMark,
  XMark,
  YouTubeMark,
} from "@/components/brand/SocialIcons";

/** Anything that renders a platform glyph: lucide icons and the official brand marks both fit. */
export type PlatformIcon = ComponentType<{ className?: string | undefined }>;

export type PlatformId =
  | "instagram" | "tiktok" | "whatsapp" | "youtube" | "x" | "facebook" | "snapchat" | "threads"
  | "telegram" | "spotify" | "audiomack" | "email" | "phone" | "website";

type Platform = { id: PlatformId; name: string; icon: PlatformIcon; placeholder: string; toUrl: (h: string) => string | null; hosts: string[] };

/** Only web, email and phone links may be saved; anything else (javascript:, data:, …) is refused. */
export const SAFE_SOCIAL_URL = /^(https?:\/\/|mailto:|tel:)/i;
const safe = (f: (h: string) => string) => (h: string): string | null => {
  const u = f(h);
  return SAFE_SOCIAL_URL.test(u) && !/\s/.test(u) ? u : null;
};

const handle = (h: string) => h.trim().replace(/^@/, "").replace(/^https?:\/\/[^/]+\//, "");
const keepUrl = (h: string, f: (x: string) => string) => (/^https?:\/\//i.test(h.trim()) ? h.trim() : f(handle(h)));

export const PLATFORMS: Platform[] = [
  { id: "instagram", name: "Instagram", icon: InstagramMark, placeholder: "@yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://instagram.com/${x}`)), hosts: ["instagram.com"] },
  { id: "tiktok", name: "TikTok", icon: TikTokMark, placeholder: "@yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://www.tiktok.com/@${x}`)), hosts: ["tiktok.com"] },
  { id: "whatsapp", name: "WhatsApp", icon: WhatsAppMark, placeholder: "233241234567", toUrl: safe((h) => keepUrl(h, (x) => `https://wa.me/${x.replace(/[^0-9]/g, "")}`)), hosts: ["wa.me", "whatsapp.com"] },
  { id: "youtube", name: "YouTube", icon: YouTubeMark, placeholder: "@yourchannel", toUrl: safe((h) => keepUrl(h, (x) => `https://youtube.com/@${x}`)), hosts: ["youtube.com", "youtu.be"] },
  { id: "x", name: "X", icon: XMark, placeholder: "@yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://x.com/${x}`)), hosts: ["x.com", "twitter.com"] },
  { id: "facebook", name: "Facebook", icon: FacebookMark, placeholder: "yourpage", toUrl: safe((h) => keepUrl(h, (x) => `https://facebook.com/${x}`)), hosts: ["facebook.com", "fb.com"] },
  { id: "snapchat", name: "Snapchat", icon: SnapchatMark, placeholder: "yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://snapchat.com/add/${x}`)), hosts: ["snapchat.com"] },
  { id: "threads", name: "Threads", icon: ThreadsMark, placeholder: "@yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://www.threads.net/@${x}`)), hosts: ["threads.net"] },
  { id: "telegram", name: "Telegram", icon: TelegramMark, placeholder: "yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://t.me/${x}`)), hosts: ["t.me", "telegram.me"] },
  { id: "spotify", name: "Spotify", icon: SpotifyMark, placeholder: "Paste your Spotify link", toUrl: safe((h) => keepUrl(h, (x) => `https://open.spotify.com/${x}`)), hosts: ["spotify.com"] },
  { id: "audiomack", name: "Audiomack", icon: AudiomackMark, placeholder: "yourname", toUrl: safe((h) => keepUrl(h, (x) => `https://audiomack.com/${x}`)), hosts: ["audiomack.com"] },
  { id: "email", name: "Email", icon: Mail, placeholder: "you@example.com", toUrl: safe((h) => `mailto:${h.trim()}`), hosts: [] },
  { id: "phone", name: "Phone", icon: Phone, placeholder: "+233 24 123 4567", toUrl: safe((h) => `tel:${h.replace(/[^0-9+]/g, "")}`), hosts: [] },
  { id: "website", name: "Website", icon: Globe, placeholder: "yourshop.com", toUrl: safe((h) => (/^[a-z][a-z0-9+.-]*:/i.test(h.trim()) ? h.trim() : `https://${h.trim()}`)), hosts: [] },
];

export const platformById = (id: string) => PLATFORMS.find((p) => p.id === id);

export function iconForUrl(url: string | null | undefined): PlatformIcon {
  if (!url) return LinkIcon;
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const p = PLATFORMS.find((pl) => pl.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
    return p?.icon ?? LinkIcon;
  } catch {
    return LinkIcon;
  }
}
