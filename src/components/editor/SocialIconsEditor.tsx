import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLATFORMS, platformById } from "@/lib/platforms";
import { errMsg } from "@/lib/editor-data";
import { useEditorCtx } from "./EditorContext";
import { cn } from "@/lib/utils";

export function SocialIconsEditor() {
  const { ed, reload } = useEditorCtx();
  const profile = ed.profile!;
  const socials = ed.socials;
  const [adding, setAdding] = useState(false);
  const [platform, setPlatform] = useState<string>("");
  const [handle, setHandle] = useState("");
  const free = PLATFORMS.filter((p) => !socials.some((s) => s.platform === p.id));

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = platformById(platform);
    if (!p || !handle.trim()) return;
    const url = p.toUrl(handle);
    if (!url) { toast.error("That doesn't look like a valid link. Please check it."); return; }
    const { error } = await supabase.from("social_icons").insert({ profile_id: profile.id, platform: p.id, url, position: socials.length, placement: profile.social_placement });
    if (error) { toast.error(errMsg(error)); return; }
    setHandle(""); setPlatform(""); setAdding(false);
    await reload();
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("social_icons").delete().eq("id", id);
    if (error) { toast.error(errMsg(error)); return; }
    await reload();
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = socials[i], b = socials[i + dir];
    if (!a || !b) return;
    await Promise.all([
      supabase.from("social_icons").update({ position: i + dir }).eq("id", a.id),
      supabase.from("social_icons").update({ position: i }).eq("id", b.id),
    ]);
    await reload();
  };
  const setPlacement = async (placement: "top" | "bottom") => {
    await Promise.all([
      supabase.from("profiles").update({ social_placement: placement }).eq("id", profile.id),
      supabase.from("social_icons").update({ placement }).eq("profile_id", profile.id),
    ]);
    await reload();
  };

  return (
    <section className="rounded-xl border bg-card p-5 shadow-card" aria-labelledby="socials-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="socials-h" className="text-base font-semibold">Social icons</h2>
        <div className="flex rounded-pill bg-surface p-1 text-xs font-semibold" role="radiogroup" aria-label="Icon position">
          {(["top", "bottom"] as const).map((p) => (
            <button key={p} role="radio" aria-checked={profile.social_placement === p} onClick={() => setPlacement(p)}
              className={cn("rounded-pill px-3 py-1.5 capitalize", profile.social_placement === p ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
              {p}
            </button>
          ))}
        </div>
      </div>
      {socials.length > 0 && (
        <ul className="mt-4 space-y-2">
          {socials.map((s, i) => {
            const p = platformById(s.platform);
            return (
              <li key={s.id} className="flex items-center gap-3 rounded-md border px-3 py-2">
                {p && <p.icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span className="min-w-0 flex-1 truncate text-sm"><strong className="font-semibold">{p?.name ?? s.platform}</strong> <span className="text-muted-foreground">{s.url.replace(/^(https?:\/\/|mailto:|tel:)/, "")}</span></span>
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p?.name} left`}><ArrowUp aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, 1)} disabled={i === socials.length - 1} aria-label={`Move ${p?.name} right`}><ArrowDown aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon-sm" onClick={() => remove(s.id)} aria-label={`Remove ${p?.name}`}><X aria-hidden="true" /></Button>
              </li>
            );
          })}
        </ul>
      )}
      {adding ? (
        <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
          <div className="space-y-1">
            <Label htmlFor="soc-platform">Platform</Label>
            <select id="soc-platform" value={platform} onChange={(e) => setPlatform(e.target.value)} className="h-10 w-full rounded-md border border-border-input bg-background px-3 text-sm">
              <option value="">Choose…</option>
              {free.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="soc-handle">Handle or link</Label>
            <Input id="soc-handle" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={platformById(platform)?.placeholder ?? "@yourname"} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={!platform || !handle.trim()}>Add</Button>
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => setAdding(true)} disabled={free.length === 0}><Plus aria-hidden="true" /> Add icon</Button>
      )}
    </section>
  );
}
