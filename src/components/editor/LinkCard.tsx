import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Heading, MousePointerClick, Pencil, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { fmtNum } from "@/lib/format";
import { hostOf } from "@/lib/url";
import { iconForUrl } from "@/lib/platforms";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type Row = Database["public"]["Tables"]["links"]["Row"];

export function LinkCard({ link, clicks, onToggle, onRename, onDelete }: {
  link: Row; clicks: number;
  onToggle: (v: boolean) => void; onRename: (t: string) => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: link.id });
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(link.title);
  const commit = () => {
    setEditing(false);
    const t = title.trim();
    if (t && t !== link.title) onRename(t.slice(0, 100));
    else setTitle(link.title);
  };
  const isHeader = link.kind === "header";
  const PlatformIcon = iconForUrl(link.url);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-stretch gap-1 rounded-lg border bg-card shadow-card", isDragging && "relative z-10 shadow-pop", !link.is_enabled && "opacity-70", isHeader && "bg-surface")}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${link.title}`}
        className="flex w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-l-lg text-muted-foreground hover:bg-surface"
      >
        <GripVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      {!isHeader && <span className="flex w-7 shrink-0 items-center justify-center text-lavender-ink"><PlatformIcon className="h-5 w-5" aria-hidden="true"/></span>}
      <div className="min-w-0 flex-1 py-3 pr-1">
        <div className="flex items-center gap-1.5">
          {isHeader && <Heading className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
          {editing ? (
            <input
              autoFocus
              aria-label="Title"
              value={title}
              maxLength={100}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setTitle(link.title); setEditing(false); } }}
              className="w-full rounded-sm border border-border-input px-2 py-1 text-sm font-semibold"
            />
          ) : (
            <button type="button" onClick={() => setEditing(true)} className="group flex min-w-0 items-center gap-1.5 text-left text-sm font-semibold">
              <span className="truncate">{link.title}</span>
              <Pencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Edit title</span>
            </button>
          )}
        </div>
        {!isHeader && (
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="truncate">{link.url ? hostOf(link.url) : ""}</span>
            <span className="inline-flex shrink-0 items-center gap-1"><MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />{fmtNum(clicks)} {clicks === 1 ? "click" : "clicks"}</span>
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1 pr-2">
        <Switch checked={link.is_enabled} onCheckedChange={onToggle} aria-label={`${link.is_enabled ? "Hide" : "Show"} ${link.title}`} />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Delete ${link.title}`}><Trash2 aria-hidden="true" /></Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{link.title}”?</AlertDialogTitle>
              <AlertDialogDescription>It will disappear from your page straight away. Its click history goes too.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-pill">Keep it</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="rounded-pill bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
