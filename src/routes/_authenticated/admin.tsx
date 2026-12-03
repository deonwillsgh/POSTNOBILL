import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, ExternalLink, Eye, Link as LinkIcon, LogOut, Palette, Settings, X, Home, Plus, UserRound, Search, MessageCircle, Bookmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LogoFull as Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { PhoneFrame } from "@/components/profile/PhoneFrame";
import { ProfilePage } from "@/components/profile/ProfilePage";
import { EditorCtx } from "@/components/editor/EditorContext";
import { editorQuery, toPageData, useEditor } from "@/lib/editor-data";
import type { PageData } from "@/components/profile/types";

export const Route = createFileRoute("/_authenticated/admin")({ staticData: { sitemap: false },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Your page · Postnobill" },
      { name: "description", content: "Edit your Postnobill links, look and settings." },
      { property: "og:title", content: "Your page · Postnobill" },
      { property: "og:description", content: "Edit your Postnobill page." },
    ],
  }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Home", icon: Home, exact: true },
  { to: "/admin/links", label: "Links", icon: LinkIcon, exact: false },
  { to: "/admin/design", label: "Customise", icon: Palette, exact: false },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, exact: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

const MORE_NAV = [
  { to: "/admin/search", label: "Search", icon: Search },
  { to: "/admin/inbox", label: "Inbox", icon: MessageCircle },
  { to: "/admin/saved", label: "Saved", icon: Bookmark },
] as const;

function AdminLayout() {
  const { data: ed } = useEditor();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const isHome = useRouterState({ select: s => !["/admin/links", "/admin/design", "/admin/settings"].includes(s.location.pathname) });
  const [draftTheme, setDraftTheme] = useState<Partial<PageData["theme"]> | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const reload = useCallback(async () => { await qc.invalidateQueries({ queryKey: editorQuery.queryKey }); }, [qc]);

  useEffect(() => {
    if (ed && !ed.profile) navigate({ to: "/onboarding" });
  }, [ed, navigate]);
  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPreviewOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen]);

  if (!ed?.profile) return <div className="min-h-screen bg-surface" aria-busy="true" />;
  const page = toPageData(ed, draftTheme ?? undefined);
  if (!page) return null;

  return (
    <EditorCtx.Provider value={{ ed, draftTheme, setDraftTheme, reload }}>
      <div className={`workspace min-h-screen bg-surface lg:grid ${isHome ? "workspace-home" : "workspace-editor"}`}>
        <aside className="workspace-sidebar sticky top-0 hidden h-screen flex-col border-r bg-background p-5 lg:flex">
          <Link to="/" className="text-primary" aria-label="Postnobill home"><Logo variant="dark" size="sm" /></Link>
          <nav className="mt-8 flex flex-col gap-1" aria-label="Editor">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.exact }}
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-surface data-[status=active]:bg-lavender data-[status=active]:text-lavender-ink"
              >
                <n.icon className="h-4 w-4" aria-hidden="true" /> {n.label}
              </Link>
            ))}
          </nav>
          <nav className="mt-6 flex flex-col gap-0.5 border-t pt-4" aria-label="More">
            {MORE_NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="flex items-center gap-2.5 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-surface data-[status=active]:bg-lavender data-[status=active]:text-lavender-ink"
              >
                <n.icon className="h-3.5 w-3.5" aria-hidden="true" /> {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto space-y-2">
            <a href={`/${ed.profile.username}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 truncate rounded-md px-3 py-2 text-sm font-medium text-lavender-ink hover:bg-surface">
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" /> <span className="truncate">/{ed.profile.username}</span>
            </a>
            <Button variant="ghost" onClick={() => supabase.auth.signOut().then(() => navigate({ to: "/" }))} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-surface">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </Button>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="workspace-header sticky top-0 z-20 flex items-center justify-between border-b bg-background px-4 py-4">
            <span className="text-primary"><Logo variant="dark" size="sm" /></span>
            <div className="flex items-center gap-2"><Button variant="ghost" size="icon-sm" title="Preview your page" aria-label="Preview your page" onClick={() => setPreviewOpen(true)}><Eye/></Button><Button asChild variant="ghost" size="icon-sm"><Link to="/admin/settings" aria-label="Your profile">{ed.avatarUrl ? <img src={ed.avatarUrl} width={32} height={32} className="h-8 w-8 rounded-full object-cover" alt=""/> : <UserRound/>}</Link></Button></div>
          </header>
          <main className="mx-auto max-w-2xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-10">
            <Outlet />
          </main>
        </div>

        {!isHome && <aside className="workspace-preview sticky top-0 hidden h-screen items-center justify-center border-l bg-background lg:flex" aria-label="Live preview">
          <PhoneFrame data={page} label={`Live preview of @${ed.profile.username}`} />
        </aside>}
      </div>

      <nav className="app-bottom-nav" aria-label="Main navigation">
        <Link to="/admin" activeOptions={{exact:true}}><Home/><span>Home</span></Link>
        <Link to="/admin/links" search={{}}><LinkIcon/><span>Links</span></Link>
        <Button variant="ghost" className="create-nav" aria-label="Create a new link" onClick={()=>navigate({to:'/admin/links',search:{add:true}})}><span className="create-circle"><Plus/></span><span>Create</span></Button>
        <Link to="/admin/design"><Palette/><span>Customise</span></Link>
        <Link to="/admin/analytics"><BarChart3/><span>Analytics</span></Link>
      </nav>

      {previewOpen && (
        <div role="dialog" aria-modal="true" aria-label="Page preview" className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <span className="text-sm font-semibold">Preview</span>
            <Button variant="ghost" size="icon" onClick={() => setPreviewOpen(false)} aria-label="Close preview" autoFocus><X aria-hidden="true" /></Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ProfilePage data={page} mode="preview" className="min-h-full" />
          </div>
        </div>
      )}
    </EditorCtx.Provider>
  );
}
