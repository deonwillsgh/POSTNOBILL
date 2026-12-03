import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useEditorCtx } from "@/components/editor/EditorContext";
import { ProfilePage } from "@/components/profile/ProfilePage";
import { errMsg, toPageData } from "@/lib/editor-data";
import { THEMES, isProTheme, type ButtonFill, type ButtonShape, type ThemePreset } from "@/lib/themes";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/design")({ staticData: { sitemap: false },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Customise · Postnobill" },
      { name: "description", content: "Choose a theme and button style for your Postnobill page." },
      { property: "og:title", content: "Customise · Postnobill" },
      { property: "og:description", content: "Make your Postnobill page look like you." },
    ],
  }),
  component: Design,
});

const FILLS: { id: ButtonFill; label: string }[] = [
  { id: "fill", label: "Fill" }, { id: "outline", label: "Outline" }, { id: "hard", label: "Hard shadow" }, { id: "soft", label: "Soft shadow" },
];
const SHAPES: { id: ButtonShape; label: string; cls: string }[] = [
  { id: "square", label: "Square", cls: "rounded-[3px]" }, { id: "rounded", label: "Rounded", cls: "rounded-md" }, { id: "pill", label: "Pill", cls: "rounded-pill" },
];

function Design() {
  const { ed, setDraftTheme, reload } = useEditorCtx();
  const base = toPageData(ed)!;
  const [preset, setPreset] = useState<ThemePreset>(base.theme.preset);
  const [fill, setFill] = useState<ButtonFill>(base.theme.button_fill);
  const [shape, setShape] = useState<ButtonShape>(base.theme.button_shape);
  const [busy, setBusy] = useState(false);
  const isFree = ed.plan === "free";
  const locked = isFree && isProTheme(preset);
  const dirty = preset !== base.theme.preset || fill !== base.theme.button_fill || shape !== base.theme.button_shape;

  useEffect(() => { setDraftTheme({ preset, button_fill: fill, button_shape: shape }); }, [preset, fill, shape, setDraftTheme]);
  useEffect(() => () => setDraftTheme(null), [setDraftTheme]);

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("themes").update({ preset, button_fill: fill, button_shape: shape }).eq("profile_id", ed.profile!.id);
    setBusy(false);
    if (error) { toast.error(errMsg(error)); return; }
    await reload();
    toast.success("Your page style is saved");
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Customise</h1>
        <p className="mt-1 text-sm text-muted-foreground">Try things out. The preview updates as you go; nothing changes on your live page until you save.</p>
      </div>

      <section aria-labelledby="theme-h">
        <h2 id="theme-h" className="text-base font-semibold">Theme</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-labelledby="theme-h">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={preset === t.id}
              onClick={() => setPreset(t.id)}
              className={cn("rounded-lg border-2 bg-card p-1.5 text-left shadow-card", preset === t.id ? "border-lavender-ink" : "border-transparent")}
            >
              <div className="pointer-events-none h-44 overflow-hidden rounded-md" inert>
                <div className="w-[222%] origin-top-left scale-[0.45]">
                  <ProfilePage data={{ ...base, theme: { ...base.theme, preset: t.id, button_fill: fill, button_shape: shape } }} mode="preview" />
                </div>
              </div>
              <span className="mt-1.5 flex items-center justify-between px-1 text-sm font-semibold">
                {t.name}
                {t.pro && <span className="inline-flex items-center gap-0.5 rounded-pill bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground"><Zap className="h-3 w-3" aria-hidden="true" />Pro</span>}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="fill-h">
        <h2 id="fill-h" className="text-base font-semibold">Button fill</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-labelledby="fill-h">
          {FILLS.map((f) => (
            <button key={f.id} role="radio" aria-checked={fill === f.id} onClick={() => setFill(f.id)}
              className={cn("flex flex-col items-center gap-2 rounded-md border-2 bg-card p-3 text-sm font-medium", fill === f.id ? "border-lavender-ink" : "border-border")}>
              <span className={cn("block h-6 w-full rounded-sm",
                f.id === "fill" && "bg-primary",
                f.id === "outline" && "border-2 border-primary",
                f.id === "hard" && "border-2 border-primary bg-background shadow-[3px_3px_0_0_var(--primary)]",
                f.id === "soft" && "bg-background shadow-pop")} aria-hidden="true" />
              {f.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="shape-h">
        <h2 id="shape-h" className="text-base font-semibold">Button shape</h2>
        <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="shape-h">
          {SHAPES.map((s) => (
            <button key={s.id} role="radio" aria-checked={shape === s.id} onClick={() => setShape(s.id)}
              className={cn("flex flex-col items-center gap-2 rounded-md border-2 bg-card p-3 text-sm font-medium", shape === s.id ? "border-lavender-ink" : "border-border")}>
              <span className={cn("block h-6 w-full bg-primary", s.cls)} aria-hidden="true" />
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {locked && (
        <p role="status" className="rounded-md bg-warning-bg p-3 text-sm text-warning">
          {THEMES.find((t) => t.id === preset)?.name} is a Pro theme. Preview it as much as you like; upgrading to save it is coming soon.
        </p>
      )}

      <div className="flex gap-2 border-t pt-5">
        <Button variant="accent" size="lg" onClick={save} disabled={!dirty || busy || locked}>{busy ? "Saving…" : "Save changes"}</Button>
        {dirty && <Button variant="secondary" size="lg" onClick={() => { setPreset(base.theme.preset); setFill(base.theme.button_fill); setShape(base.theme.button_shape); }}>Reset</Button>}
      </div>
    </div>
  );
}
