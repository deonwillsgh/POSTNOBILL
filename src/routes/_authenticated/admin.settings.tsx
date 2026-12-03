import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useEditorCtx } from "@/components/editor/EditorContext";
import { AvatarUpload } from "@/components/editor/AvatarUpload";
import { QrShare } from "@/components/editor/QrShare";
import { UsernameField, useUsernameStatus } from "@/components/editor/UsernameField";
import { errMsg } from "@/lib/editor-data";

export const Route = createFileRoute("/_authenticated/admin/settings")({ staticData: { sitemap: false },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Settings · Postnobill" },
      { name: "description", content: "Update your Postnobill username, profile and privacy." },
      { property: "og:title", content: "Settings · Postnobill" },
      { property: "og:description", content: "Manage your Postnobill page settings." },
    ],
  }),
  component: Settings,
});

function Settings() {
  const { ed, reload } = useEditorCtx();
  const navigate = useNavigate();
  const p = ed.profile!;
  const [username, setUsername] = useState(p.username);
  const status = useUsernameStatus(username, p.username);
  const [displayName, setDisplayName] = useState(p.display_name ?? "");
  const [bio, setBio] = useState(p.bio ?? "");
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== "available") return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ username, display_name: displayName.trim() || null, bio: bio.trim() || null }).eq("id", p.id);
    setBusy(false);
    if (error) { toast.error(error.code === "23505" ? "That name is taken." : errMsg(error)); return; }
    await reload();
    toast.success("Profile saved");
  };

  const setPrivate = async (v: boolean) => {
    const { error } = await supabase.from("profiles").update({ is_private: v }).eq("id", p.id);
    if (error) { toast.error(errMsg(error)); return; }
    await reload();
    toast.success(v ? "Your page is now private" : "Your page is public again");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="border-t pt-5" aria-labelledby="share-h">
        <h2 id="share-h" className="mb-4 text-base font-semibold">Share your page</h2>
        <QrShare username={p.username} />
      </section>

      <form onSubmit={save} className="space-y-5 border-t pt-5" aria-labelledby="profile-h">
        <h2 id="profile-h" className="text-base font-semibold">Profile</h2>
        <AvatarUpload userId={ed.userId} profileId={p.id} url={ed.avatarUrl} onDone={reload} />
        <UsernameField value={username} onChange={setUsername} status={status} />
        <div className="space-y-1.5">
          <Label htmlFor="s-dn">Display name</Label>
          <Input id="s-dn" maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-bio">Bio</Label>
          <Textarea id="s-bio" maxLength={160} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} aria-describedby="s-bio-count" />
          <p id="s-bio-count" className="text-right text-xs text-muted-foreground" aria-live="polite">{bio.length}/160</p>
        </div>
        <Button type="submit" variant="accent" disabled={busy || status !== "available"}>{busy ? "Saving…" : "Save profile"}</Button>
      </form>

      <section className="flex items-center justify-between gap-4 border-t pt-5">
        <div>
          <h2 className="text-base font-semibold" id="priv-h">Private page</h2>
          <p className="text-sm text-muted-foreground">Hide your page from everyone while you get it ready.</p>
        </div>
        <Switch checked={p.is_private} onCheckedChange={setPrivate} aria-labelledby="priv-h" />
      </section>

      <section className="flex items-center justify-between gap-4 border-t pt-5">
        <div>
          <h2 className="text-base font-semibold">Plan</h2>
          <p className="text-sm capitalize text-muted-foreground">{ed.plan}. Paid plans with mobile money are coming soon.</p>
        </div>
        <Button variant="secondary" onClick={() => supabase.auth.signOut().then(() => navigate({ to: "/" }))}>Log out</Button>
      </section>
    </div>
  );
}
