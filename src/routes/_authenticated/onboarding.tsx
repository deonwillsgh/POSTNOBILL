import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LogoFull as Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UsernameField, useUsernameStatus } from "@/components/editor/UsernameField";
import { AvatarUpload } from "@/components/editor/AvatarUpload";
import { QrShare } from "@/components/editor/QrShare";
import { ProfilePage } from "@/components/profile/ProfilePage";
import { editorQuery, errMsg, toPageData, useEditor } from "@/lib/editor-data";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";
import { THEMES, type ThemePreset } from "@/lib/themes";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({ staticData: { sitemap: false },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Set up your page · Postnobill" },
      { name: "description", content: "Claim your username, add a photo and pick a look for your Postnobill page." },
      { property: "og:title", content: "Set up your page · Postnobill" },
      { property: "og:description", content: "Get your Postnobill page ready in five quick steps." },
    ],
  }),
  component: Onboarding,
});

const STEPS = ["Your link", "About you", "Socials", "Theme", "Done"];

function Onboarding() {
  const { data: ed, refetch } = useEditor();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (ed && !started) {
      setStarted(true);
      if (ed.profile) setStep(1);
    }
  }, [ed, started]);

  if (!ed) return <div className="min-h-screen bg-surface" aria-busy="true" />;
  const reload = async () => { await qc.invalidateQueries({ queryKey: editorQuery.queryKey }); await refetch(); };

  return (
    <div className="min-h-screen bg-surface">
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 py-5">
        <span className="text-primary"><Logo variant="dark" size="sm" /></span>
        {ed.profile && step < 4 && (
          <Link to="/admin" className="text-sm font-semibold text-lavender-ink underline">Skip for now</Link>
        )}
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-16">
        <ol className="mb-6 flex gap-1.5" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <span className={cn("block h-1.5 rounded-pill", i <= step ? "bg-accent" : "bg-border")} />
              <span className="sr-only">{s}{i === step ? " (current step)" : i < step ? " (done)" : ""}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm font-medium text-muted-foreground">Step {step + 1} of {STEPS.length}</p>
        <div className="mt-4 border-t pt-6">
          {step === 0 && <StepUsername onDone={async () => { await reload(); setStep(1); }} />}
          {step === 1 && ed.profile && (
            <StepAbout ed={ed} onReload={reload} onNext={() => setStep(2)} />
          )}
          {step === 2 && ed.profile && <StepSocials profileId={ed.profile.id} onNext={async () => { await reload(); setStep(3); }} onBack={() => setStep(1)} />}
          {step === 3 && ed.profile && (
            <StepTheme ed={ed} onNext={async () => { await reload(); setStep(4); }} onBack={() => setStep(2)} />
          )}
          {step === 4 && ed.profile && (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal text-teal-foreground"><Check className="h-7 w-7" aria-hidden="true" /></span>
              <h1 className="mt-4 text-2xl font-bold">Your page is live!</h1>
              <p className="mt-1 text-muted-foreground">Copy your link and put it in your Instagram, TikTok and WhatsApp bio.</p>
              <div className="mx-auto mt-6 max-w-sm"><QrShare username={ed.profile.username} /></div>
              <Button variant="accent" size="lg" className="mt-8" onClick={() => navigate({ to: "/admin" })}>Add your links</Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StepUsername({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const status = useUsernameStatus(name);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const c = sessionStorage.getItem("pnb-claim");
    if (c) setName(c);
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== "available") return;
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").insert({ user_id: u.user!.id, username: name });
    setBusy(false);
    if (error) { toast.error(error.code === "23505" ? "Someone just took that name. Try another." : errMsg(error)); return; }
    sessionStorage.removeItem("pnb-claim");
    onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Claim your link</h1>
        <p className="mt-1 text-muted-foreground">This is the address you'll share everywhere.</p>
      </div>
      <UsernameField value={name} onChange={setName} status={status} />
      <Button type="submit" variant="accent" size="lg" className="w-full sm:w-auto" disabled={status !== "available" || busy}>
        {busy ? "Saving…" : "Claim and continue"}
      </Button>
    </form>
  );
}

function StepAbout({ ed, onReload, onNext }: { ed: NonNullable<ReturnType<typeof useEditor>["data"]>; onReload: () => void; onNext: () => void }) {
  const p = ed.profile!;
  const [displayName, setDisplayName] = useState(p.display_name ?? "");
  const [bio, setBio] = useState(p.bio ?? "");
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ display_name: displayName.trim() || null, bio: bio.trim() || null }).eq("id", p.id);
    setBusy(false);
    if (error) { toast.error(errMsg(error)); return; }
    onReload();
    onNext();
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Tell people who you are</h1>
        <p className="mt-1 text-muted-foreground">A face and a short line help visitors trust your page.</p>
      </div>
      <AvatarUpload userId={ed.userId} profileId={p.id} url={ed.avatarUrl} onDone={onReload} />
      <div className="space-y-1.5">
        <Label htmlFor="dn">Display name</Label>
        <Input id="dn" value={displayName} maxLength={60} onChange={(e) => setDisplayName(e.target.value)} placeholder="Akosua's Kitchen" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" value={bio} maxLength={160} rows={3} onChange={(e) => setBio(e.target.value)} placeholder="Cakes and small chops in Accra. Order 2 days ahead." aria-describedby="bio-count" />
        <p id="bio-count" className="text-right text-xs text-muted-foreground" aria-live="polite">{bio.length}/160</p>
      </div>
      <Button type="submit" variant="accent" size="lg" disabled={busy}>{busy ? "Saving…" : "Continue"}</Button>
    </form>
  );
}

function StepSocials({ profileId, onNext, onBack }: { profileId: string; onNext: () => void; onBack: () => void }) {
  const [picked, setPicked] = useState<PlatformId[]>([]);
  const [handles, setHandles] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const toggle = (id: PlatformId) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const save = async () => {
    const rows = picked
      .filter((id) => handles[id]?.trim())
      .map((id) => ({ platform: id, url: PLATFORMS.find((p) => p.id === id)!.toUrl(handles[id]!) }))
      .filter((r): r is { platform: PlatformId; url: string } => r.url !== null)
      .map((r, i) => ({ profile_id: profileId, ...r, position: i }));
    setBusy(true);
    if (rows.length) {
      const { error } = await supabase.from("social_icons").upsert(rows, { onConflict: "profile_id,platform" });
      if (error) { setBusy(false); { toast.error(errMsg(error)); return; } }
    }
    setBusy(false);
    onNext();
  };
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Where can people find you?</h1>
        <p className="mt-1 text-muted-foreground">Pick your platforms, then add your handle for each.</p>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {PLATFORMS.map((p) => {
          const on = picked.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(p.id)}
              className={cn("flex flex-col items-center gap-1.5 rounded-md border p-3 text-xs font-medium transition-colors", on ? "border-lavender-ink bg-lavender text-lavender-ink" : "border-border bg-background hover:bg-surface")}
            >
              <p.icon className="h-5 w-5" aria-hidden="true" />
              {p.name}
            </button>
          );
        })}
      </div>
      {picked.length > 0 && (
        <div className="space-y-3">
          {picked.map((id) => {
            const p = PLATFORMS.find((x) => x.id === id)!;
            return (
              <div key={id} className="space-y-1">
                <Label htmlFor={`h-${id}`}>{p.name}</Label>
                <Input id={`h-${id}`} value={handles[id] ?? ""} placeholder={p.placeholder} onChange={(e) => setHandles((h) => ({ ...h, [id]: e.target.value }))} />
              </div>
            );
          })}
        </div>
      )}
      <div className="flex gap-2">
        <Button variant="ghost" size="lg" onClick={onBack}>Back</Button>
        <Button variant="accent" size="lg" onClick={save} disabled={busy}>{busy ? "Saving…" : picked.length ? "Continue" : "Skip this step"}</Button>
      </div>
    </div>
  );
}

function StepTheme({ ed, onNext, onBack }: { ed: NonNullable<ReturnType<typeof useEditor>["data"]>; onNext: () => void; onBack: () => void }) {
  const [preset, setPreset] = useState<ThemePreset>((ed.theme?.preset as ThemePreset) ?? "dusk");
  const [busy, setBusy] = useState(false);
  const isFree = ed.plan === "free";
  const locked = isFree && THEMES.find((t) => t.id === preset)?.pro;
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("themes").update({ preset }).eq("profile_id", ed.profile!.id);
    setBusy(false);
    if (error) { toast.error(errMsg(error)); return; }
    onNext();
  };
  const base = toPageData(ed)!;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Pick a look</h1>
        <p className="mt-1 text-muted-foreground">You can change this any time.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={preset === t.id}
            onClick={() => setPreset(t.id)}
            className={cn("rounded-lg border-2 p-1.5 text-left", preset === t.id ? "border-lavender-ink" : "border-transparent")}
          >
            <div className="pointer-events-none h-40 overflow-hidden rounded-md" inert>
              <div className="origin-top-left scale-[0.45] w-[222%]">
                <ProfilePage data={{ ...base, theme: { ...base.theme, preset: t.id } }} mode="preview" />
              </div>
            </div>
            <span className="mt-1.5 flex items-center justify-between px-1 text-sm font-semibold">
              {t.name}
              {t.pro && <span className="inline-flex items-center gap-0.5 rounded-pill bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground"><Zap className="h-3 w-3" aria-hidden="true" />Pro</span>}
            </span>
          </button>
        ))}
      </div>
      {locked && <p role="status" className="rounded-md bg-warning-bg p-3 text-sm text-warning">This is a Pro theme. You can preview it, but you'll need Pro to use it.</p>}
      <div className="flex gap-2">
        <Button variant="ghost" size="lg" onClick={onBack}>Back</Button>
        <Button variant="accent" size="lg" onClick={save} disabled={busy || !!locked}>{busy ? "Saving…" : "Finish"}</Button>
      </div>
    </div>
  );
}
