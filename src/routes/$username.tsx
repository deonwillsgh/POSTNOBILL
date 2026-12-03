import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { PublicProfileResult } from "@/lib/public-profile.functions";
import { useEffect } from "react";
import { Lock } from "lucide-react";
import { ProfilePage, trackView } from "@/components/profile/ProfilePage";
import { LogoMark } from "@/components/brand/Logo";
import { getPublicProfile } from "@/lib/public-profile.functions";

export const Route = createFileRoute("/$username")({ staticData: { sitemap: true },
  loader: async ({ params }) => {
    const res = await getPublicProfile({ data: { username: params.username } });
    // Unclaimed and private names answer HTTP 404 with a friendly body.
    if (res.status !== "ok") throw notFound({ data: res });
    return res;
  },
  staleTime: 30_000,
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: `@${params.username} · Postnobill` }, { name: "description", content: "This Postnobill page is not available." }, { property: "og:title", content: `@${params.username} · Postnobill` }, { property: "og:description", content: "This Postnobill page is not available." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
    }
    const p = loaderData.data.profile;
    const title = `${p.display_name || "@" + p.username} · Postnobill`;
    const desc = p.bio || `All of @${p.username}'s links in one place.`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: PublicPage,
  notFoundComponent: ({ data }) => {
    const res = data as Exclude<PublicProfileResult, { status: "ok" }> | undefined;
    return <Unavailable res={res ?? { status: "missing", username: "" }} />;
  },
});

function PublicPage() {
  const res = Route.useLoaderData();
  const id = res.data.profile.id;
  useEffect(() => {
    trackView(id);
  }, [id]);

  return (
    <main className="min-h-screen">
      <ProfilePage data={res.data} className="min-h-screen" />
    </main>
  );
}

function Unavailable({ res }: { res: Exclude<PublicProfileResult, { status: "ok" }> }) {
  return (
    <main className="brand-pattern flex min-h-screen items-center justify-center px-5">
      <div className="max-w-sm rounded-xl bg-card p-8 text-center text-card-foreground shadow-pop">
        {res.status === "private" ? (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lavender text-lavender-ink">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-xl font-bold">This page is private</h1>
            <p className="mt-2 text-sm text-muted-foreground">@{res.username} has hidden their page for now. Check back later.</p>
          </>
        ) : (
          <>
            <LogoMark variant="dark" className="mx-auto h-12 w-auto text-primary" />
            <h1 className="mt-4 text-xl font-bold">No page here yet</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Nobody has claimed <strong className="text-foreground">postnobill.app/{res.username}</strong>. It could be yours.
            </p>
            <Link
              to="/signup"
              search={{ claim: res.username }}
              className="mt-6 inline-flex h-12 items-center rounded-pill bg-accent px-6 font-semibold text-accent-foreground"
            >
              Claim this name
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
