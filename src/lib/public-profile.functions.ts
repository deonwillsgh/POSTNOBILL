import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { PageData } from "@/components/profile/types";

export type PublicProfileResult =
  | { status: "ok"; data: PageData }
  | { status: "private"; username: string }
  | { status: "missing"; username: string };

function publicClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export const getPublicProfile = createServerFn({ method: "GET" })
  .inputValidator((d: { username: string }) => ({ username: String(d.username ?? "").toLowerCase().slice(0, 40) }))
  .handler(async ({ data }): Promise<PublicProfileResult> => {
    const sb = publicClient();
    const { data: p } = await sb
      .from("profiles")
      .select("id, username, display_name, bio, avatar_path, social_placement, updated_at")
      .eq("username", data.username)
      .maybeSingle();

    if (!p) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: hidden } = await supabaseAdmin.from("profiles").select("id").eq("username", data.username).maybeSingle();
      return hidden ? { status: "private", username: data.username } : { status: "missing", username: data.username };
    }

    const [theme, links, socials] = await Promise.all([
      sb.from("themes").select("preset, button_fill, button_shape, hide_branding").eq("profile_id", p.id).maybeSingle(),
      sb.from("links").select("id, kind, title, url, is_enabled").eq("profile_id", p.id).eq("is_enabled", true).order("position"),
      sb.from("social_icons").select("platform, url").eq("profile_id", p.id).order("position"),
    ]);

    return {
      status: "ok",
      data: {
        profile: {
          id: p.id,
          username: p.username,
          display_name: p.display_name,
          bio: p.bio,
          social_placement: p.social_placement as "top" | "bottom",
          avatarUrl: p.avatar_path ? `/api/public/avatar/${p.username}?v=${encodeURIComponent(p.updated_at)}` : null,
        },
        theme: (theme.data ?? { preset: "dusk", button_fill: "fill", button_shape: "pill", hide_branding: false }) as PageData["theme"],
        links: (links.data ?? []) as PageData["links"],
        socials: socials.data ?? [],
      },
    };
  });
