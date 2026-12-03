import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PageData } from "@/components/profile/types";
import type { Database } from "@/integrations/supabase/types";

type T = Database["public"]["Tables"];
export type EditorData = {
  userId: string;
  plan: string;
  profile: T["profiles"]["Row"] | null;
  theme: T["themes"]["Row"] | null;
  links: T["links"]["Row"][];
  socials: T["social_icons"]["Row"][];
  clicks: Record<string, number>;
  avatarUrl: string | null;
};

export async function fetchEditor(): Promise<EditorData> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const userId = u.user.id;
  const [{ data: profile }, { data: sub }] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", userId).order("created_at").limit(1).maybeSingle(),
    supabase.from("subscriptions").select("plan").eq("user_id", userId).maybeSingle(),
  ]);
  const plan = sub?.plan ?? "free";
  if (!profile) return { userId, plan, profile: null, theme: null, links: [], socials: [], clicks: {}, avatarUrl: null };
  const [theme, links, socials, counts, signed] = await Promise.all([
    supabase.from("themes").select("*").eq("profile_id", profile.id).maybeSingle(),
    supabase.from("links").select("*").eq("profile_id", profile.id).order("position"),
    supabase.from("social_icons").select("*").eq("profile_id", profile.id).order("position"),
    supabase.rpc("link_click_counts", { _profile: profile.id }),
    profile.avatar_path ? supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 3600) : Promise.resolve({ data: null }),
  ]);
  const clicks: Record<string, number> = {};
  for (const r of counts.data ?? []) if (r.link_id) clicks[r.link_id] = Number(r.clicks);
  return {
    userId, plan, profile, theme: theme.data, links: links.data ?? [], socials: socials.data ?? [], clicks,
    avatarUrl: signed.data?.signedUrl ?? null,
  };
}

export const editorQuery = queryOptions({ queryKey: ["editor"], queryFn: fetchEditor, staleTime: 30_000 });
export const useEditor = () => useQuery(editorQuery);

export function toPageData(e: EditorData, themeOverride?: Partial<PageData["theme"]>): PageData | null {
  if (!e.profile) return null;
  const t = e.theme;
  return {
    profile: {
      id: e.profile.id, username: e.profile.username, display_name: e.profile.display_name, bio: e.profile.bio,
      avatarUrl: e.avatarUrl, social_placement: e.profile.social_placement as "top" | "bottom",
    },
    theme: {
      preset: (t?.preset ?? "dusk") as PageData["theme"]["preset"],
      button_fill: (t?.button_fill ?? "fill") as PageData["theme"]["button_fill"],
      button_shape: (t?.button_shape ?? "pill") as PageData["theme"]["button_shape"],
      hide_branding: t?.hide_branding ?? false,
      ...themeOverride,
    },
    links: e.links.map((l) => ({ id: l.id, kind: l.kind as "link" | "header", title: l.title, url: l.url, is_enabled: l.is_enabled })),
    socials: e.socials.map((s) => ({ platform: s.platform, url: s.url })),
  };
}

export function errMsg(e: unknown) {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong. Please try again.";
}
