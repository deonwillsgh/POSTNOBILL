import { ChevronRight, Share2 } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { iconForUrl, platformById } from "@/lib/platforms";
import { cn } from "@/lib/utils";
import { profileShareUrl } from "@/lib/share-url";
import type { PageData } from "./types";

/** In preview mode, render inert spans instead of links so previews can sit inside buttons. */
function A({ live, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { live: boolean }) {
  if (live) return <a {...props} />;
  const { className, children } = props;
  return <span className={className}>{children}</span>;
}

function beacon(body: Record<string, string | undefined>) {
  try {
    const data = JSON.stringify(body);
    if (navigator.sendBeacon) navigator.sendBeacon("/api/public/track", new Blob([data], { type: "application/json" }));
    else void fetch("/api/public/track", { method: "POST", body: data, keepalive: true, headers: { "content-type": "application/json" } });
  } catch {
    /* tracking never blocks navigation */
  }
}

export function trackView(profileId: string) {
  beacon({ p: profileId, t: "view", r: document.referrer || undefined });
}

/** The one and only renderer for a creator page: used by the public page AND the editor preview. */
export function ProfilePage({ data, mode = "public", className }: { data: PageData; mode?: "public" | "preview"; className?: string }) {
  const { profile, theme, links, socials } = data;
  const isPublic = mode === "public";
  const visible = links.filter((l) => l.is_enabled);
  const initials = (profile.display_name || profile.username).slice(0, 2).toUpperCase();

  const share = async () => {
    const url = profileShareUrl(profile.username);
    if (navigator.share) {
      try { await navigator.share({ title: `@${profile.username}`, url }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard?.writeText(url);
    }
  };

  const socialRow = socials.length > 0 && (
    <ul className="flex flex-wrap items-center justify-center gap-2" aria-label="Social profiles">
      {socials.map((s) => {
        const p = platformById(s.platform);
        const Icon = p?.icon;
        return (
          <li key={s.platform}>
            <A
              live={isPublic}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="pnb-chip flex h-11 w-11 items-center justify-center rounded-full"
            >
              {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
              <span className="sr-only">{p?.name ?? s.platform}</span>
            </A>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div
      className={cn("pnb-page relative flex min-h-full flex-col items-center px-5 pb-8 pt-12", className)}
      data-theme={theme.preset}
      data-fill={theme.button_fill}
      data-shape={theme.button_shape}
    >
      {isPublic ? (
        <button type="button" onClick={share} className="pnb-chip absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full" aria-label="Share this page">
          <Share2 className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <span className="pnb-chip absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full" aria-hidden="true">
          <Share2 className="h-4 w-4" />
        </span>
      )}

      <div className="flex w-full max-w-[560px] flex-1 flex-col items-center">
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt=""
            width={96}
            height={96}
            decoding="async"
            className="pnb-avatar-ring h-24 w-24 rounded-full object-cover"
          />
        ) : (
          <div className="pnb-avatar-ring pnb-chip flex h-24 w-24 items-center justify-center rounded-full text-2xl font-semibold" aria-hidden="true">
            {initials}
          </div>
        )}
        <h1 className="mt-4 text-xl font-bold">@{profile.username}</h1>
        {profile.display_name && <p className="mt-1 text-base font-medium">{profile.display_name}</p>}
        {profile.bio && <p className="pnb-muted mt-2 max-w-sm text-center text-sm leading-relaxed">{profile.bio}</p>}

        {profile.social_placement === "top" && <div className="mt-5">{socialRow}</div>}

        <ul className="mt-6 flex w-full flex-col gap-3">
          {visible.map((l) => {
            if (l.kind === "header") {
              return (
                <li key={l.id} className="pt-3 text-center">
                  <h2 className="text-sm font-semibold uppercase tracking-wide">{l.title}</h2>
                </li>
              );
            }
            const Icon = iconForUrl(l.url);
            return (
              <li key={l.id}>
                <A
                  live={isPublic}
                  href={l.url ?? "#"}
                  rel="noopener noreferrer"
                  onClick={() => beacon({ p: profile.id, l: l.id, t: "click" })}
                  className="pnb-btn grid min-h-14 w-full grid-cols-[24px_1fr_24px] items-center gap-3 px-4 py-3 text-[15px] font-semibold"
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-center leading-snug">{l.title}</span>
                  <ChevronRight className="h-5 w-5 opacity-70" aria-hidden="true" />
                </A>
              </li>
            );
          })}
        </ul>

        {profile.social_placement === "bottom" && <div className="mt-6">{socialRow}</div>}

        {!theme.hide_branding && (
          <A
            live={isPublic}
            href="/"
            className="pnb-chip mt-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
          >
            <LogoMark variant={["paper", "mint", "coral"].includes(theme.preset) ? "light" : "dark"} lazy className="h-4 w-auto" title="" />
            Made with Postnobill
          </A>
        )}
      </div>
    </div>
  );
}
