import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import type { EditorData } from "@/lib/editor-data";
import { cn } from "@/lib/utils";

export function checklistItems(ed: EditorData, shared: boolean) {
  const p = ed.profile!;
  return [
    { label: "Claim your link", done: true },
    { label: "Add a photo and bio", done: !!p.avatar_path && !!p.bio },
    { label: "Add 3 links", done: ed.links.filter((l) => l.kind === "link").length >= 3 },
    { label: "Pick a theme", done: !!ed.theme && new Date(ed.theme.updated_at).getTime() - new Date(p.created_at).getTime() > 5000 },
    { label: "Share your page", done: shared },
  ];
}

export function SetupChecklist({ ed }: { ed: EditorData }) {
  const key = `pnb-shared-${ed.profile!.id}`;
  const [shared, setShared] = useState(false);
  useEffect(() => setShared(localStorage.getItem(key) === "1"), [key]);
  const items = checklistItems(ed, shared);
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;

  const share = async () => {
    const url = `${window.location.origin}/${ed.profile!.username}`;
    try {
      if (navigator.share) await navigator.share({ url, title: "My Postnobill" });
      else await navigator.clipboard.writeText(url);
      localStorage.setItem(key, "1");
      setShared(true);
    } catch { /* cancelled */ }
  };

  return (
    <section className="rounded-xl bg-primary p-5 text-primary-foreground shadow-card" aria-labelledby="setup-h">
      <div className="flex items-center justify-between">
        <h2 id="setup-h" className="font-semibold">Finish setting up</h2>
        <span className="text-sm text-primary-foreground/80">{done} of {items.length}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-pill bg-primary-foreground/15" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} aria-label="Setup progress">
        <div className="h-full rounded-pill bg-accent transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-sm">
            <span className={cn("flex h-5 w-5 items-center justify-center rounded-full", i.done ? "bg-teal text-teal-foreground" : "border border-primary-foreground/40")}>
              {i.done && <Check className="h-3 w-3" aria-hidden="true" />}
            </span>
            {i.label === "Share your page" && !i.done ? (
              <button onClick={share} className="font-medium underline underline-offset-2">{i.label}</button>
            ) : (
              <span className={cn(i.done && "text-primary-foreground/70 line-through")}>{i.label}</span>
            )}
            <span className="sr-only">{i.done ? "(done)" : "(to do)"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
