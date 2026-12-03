import { useEffect, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeUrl, titleFromUrl } from "@/lib/url";

export type NewItem = { kind: "link"; url: string; title: string } | { kind: "header"; title: string };

export function AddLinkSheet({ open, kind, onOpenChange, onAdd }: { open: boolean; kind: "link" | "header"; onOpenChange: (o: boolean) => void; onAdd: (i: NewItem) => Promise<boolean> }) {
  const mobile = useIsMobile();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) { setUrl(""); setTitle(""); setTitleTouched(false); setError(null); }
  }, [open]);

  const onUrl = (v: string) => {
    setUrl(v);
    setError(null);
    const n = normalizeUrl(v);
    if (n && !titleTouched) setTitle(titleFromUrl(n));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let item: NewItem;
    if (kind === "link") {
      const n = normalizeUrl(url);
      if (!n) return setError("That doesn't look like a web link. Try something like shop.com/akosua");
      item = { kind: "link", url: n, title: (title.trim() || titleFromUrl(n)).slice(0, 100) };
    } else {
      if (!title.trim()) return setError("Give your section a title.");
      item = { kind: "header", title: title.trim().slice(0, 100) };
    }
    setBusy(true);
    const ok = await onAdd(item);
    setBusy(false);
    if (ok) onOpenChange(false);
  };

  const heading = kind === "link" ? "Add a link" : "Add a section title";
  const desc = kind === "link" ? "Paste any web link. We'll add https:// for you." : "Section titles help group your links, like “This week” or “Shop”.";

  const body = (
    <form onSubmit={submit} className="space-y-4 px-4 pb-6 sm:px-0 sm:pb-0" noValidate>
      {kind === "link" && (
        <div className="space-y-1.5">
          <Label htmlFor="new-url">Link</Label>
          <Input id="new-url" inputMode="url" autoFocus placeholder="wa.me/233241234567" value={url} onChange={(e) => onUrl(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "new-err" : undefined} />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="new-title">Title</Label>
        <Input id="new-title" autoFocus={kind === "header"} maxLength={100} placeholder={kind === "link" ? "Chat with me on WhatsApp" : "This week"} value={title} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); setError(null); }} aria-invalid={kind === "header" && !!error} aria-describedby={error ? "new-err" : undefined} />
      </div>
      {error && <p id="new-err" role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={busy}>{busy ? "Adding…" : kind === "link" ? "Add link" : "Add section"}</Button>
    </form>
  );

  if (mobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader className="text-left"><DrawerTitle>{heading}</DrawerTitle><DrawerDescription>{desc}</DrawerDescription></DrawerHeader>
          {body}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl">
        <DialogHeader><DialogTitle>{heading}</DialogTitle><DialogDescription>{desc}</DialogDescription></DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
