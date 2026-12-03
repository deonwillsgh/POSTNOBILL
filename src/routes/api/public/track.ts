import { createFileRoute } from "@tanstack/react-router";
import { deviceOf, isBot } from "@/lib/bots";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/public/track")({ staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { p?: string; l?: string; t?: string; r?: string };
        try {
          body = JSON.parse(await request.text());
        } catch {
          return new Response(null, { status: 400 });
        }
        const type = body.t === "click" ? "click" : body.t === "view" ? "view" : null;
        if (!type || !body.p || !UUID.test(body.p) || (body.l && !UUID.test(body.l))) return new Response(null, { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
        const ua = request.headers.get("user-agent") ?? "";
        const { data: salt } = await supabaseAdmin.rpc("salt_for_today");
        const ipKey = await sha256(`${salt}:rl:${ip}`);
        const { data: allowed } = await supabaseAdmin.rpc("hit_rate_limit", { _bucket: ipKey, _max: 60 });
        if (!allowed) return new Response(null, { status: 429 });

        // Only count events for real, public profiles (and links that belong to them).
        const { data: prof } = await supabaseAdmin.from("profiles").select("id, is_private").eq("id", body.p).maybeSingle();
        if (!prof || prof.is_private) return new Response(null, { status: 204 });
        if (body.l) {
          const { data: link } = await supabaseAdmin.from("links").select("id").eq("id", body.l).eq("profile_id", body.p).maybeSingle();
          if (!link) return new Response(null, { status: 204 });
        }

        let referrer: string | null = null;
        try { referrer = body.r ? new URL(body.r).hostname.slice(0, 120) : null; } catch { referrer = null; }

        await supabaseAdmin.from("events").insert({
          profile_id: body.p,
          link_id: type === "click" ? body.l ?? null : null,
          type,
          visitor_hash: await sha256(`${salt}${ip}${ua}${body.p}`),
          referrer_host: referrer,
          country: request.headers.get("cf-ipcountry"),
          device: deviceOf(ua),
          is_bot: isBot(ua),
        });
        return new Response(null, { status: 204 });
      },
    },
  },
});
