import { createFileRoute } from "@tanstack/react-router";
import { avatarTypeForPath } from "@/lib/avatar";

const notFound = () => new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });

export const Route = createFileRoute("/api/public/avatar/$username")({ staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: p } = await supabaseAdmin
          .from("profiles")
          .select("avatar_path, is_private")
          .eq("username", params.username.toLowerCase())
          .maybeSingle();
        if (!p?.avatar_path || p.is_private) return notFound();
        // Only ever serve raster images we allow; never echo an uploaded content type (SVG/HTML would run on our origin).
        const type = avatarTypeForPath(p.avatar_path);
        if (!type) return notFound();
        const { data: file } = await supabaseAdmin.storage.from("avatars").download(p.avatar_path);
        if (!file || (file.type && file.type !== type)) return notFound();
        return new Response(file, {
          headers: {
            "content-type": type,
            "cache-control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
            "Content-Disposition": "inline",
          },
        });
      },
    },
  },
});
