import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Heading, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useEditorCtx } from "@/components/editor/EditorContext";
import { LinkCard } from "@/components/editor/LinkCard";
import { AddLinkSheet, type NewItem } from "@/components/editor/AddLinkSheet";
import { SocialIconsEditor } from "@/components/editor/SocialIconsEditor";
import { editorQuery, errMsg, type EditorData } from "@/lib/editor-data";

export const Route = createFileRoute("/_authenticated/admin/links")({ staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { add?: boolean } => s["add"] === true ? { add: true } : {},
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "My links · Postnobill" },
      { name: "description", content: "Add, reorder and hide the links on your Postnobill page." },
      { property: "og:title", content: "My links · Postnobill" },
      { property: "og:description", content: "Manage the links on your Postnobill page." },
    ],
  }),
  component: MyLinks,
});

function MyLinks() {
  const { ed, reload } = useEditorCtx();
  const qc = useQueryClient();
  const profile = ed.profile;
  const [sheet, setSheet] = useState<null | "link" | "header">(Route.useSearch().add ? "link" : null);
  const [items, setItems] = useState(ed.links);
  useEffect(() => setItems(ed.links), [ed.links]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const patchLocal = (fn: (l: EditorData["links"]) => EditorData["links"]) =>
    qc.setQueryData<EditorData>(editorQuery.queryKey, (old) => (old ? { ...old, links: fn(old.links) } : old));

  const add = async (item: NewItem) => {
    if (!profile) return false;
    const position = items.length ? Math.max(...items.map((l) => l.position)) + 1 : 0;
    const { error } = await supabase.from("links").insert({ profile_id: profile.id, kind: item.kind, title: item.title, url: item.kind === "link" ? item.url : null, position });
    if (error) { toast.error(errMsg(error)); return false; }
    toast.success(item.kind === "link" ? "Link added" : "Section added");
    await reload();
    return true;
  };

  const update = async (id: string, patch: { title?: string; is_enabled?: boolean }) => {
    patchLocal((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    const { error } = await supabase.from("links").update(patch).eq("id", id);
    if (error) { toast.error(errMsg(error)); await reload(); }
  };

  const remove = async (id: string) => {
    patchLocal((ls) => ls.filter((l) => l.id !== id));
    const { error } = await supabase.from("links").delete().eq("id", id);
    if (error) { toast.error(errMsg(error)); await reload(); } else toast.success("Deleted");
  };

  const onDragEnd = async (e: DragEndEvent) => {
    if (!profile) return;
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((l) => l.id === active.id);
    const to = items.findIndex((l) => l.id === over.id);
    const next = arrayMove(items, from, to).map((l, i) => ({ ...l, position: i }));
    setItems(next);
    patchLocal(() => next);
    const { error } = await supabase.rpc("reorder_links", { _profile_id: profile.id, _ids: next.map((l) => l.id) });
    if (error) { toast.error("Couldn't save the new order."); await reload(); }
  };

  return (
    <div className="space-y-6">


      <div>
        <h1 className="text-2xl font-bold">My links</h1>
        <p className="mt-1 text-sm text-muted-foreground">Everything you share, together.</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="accent" size="lg" className="h-14 shrink-0 sm:flex-1 text-base [&_svg]:size-5" onClick={() => setSheet("link")}><Plus aria-hidden="true" /> Add link</Button>
        <Button variant="secondary" size="lg" className="h-14 text-base [&_svg]:size-5" onClick={() => setSheet("header")}><Heading aria-hidden="true" /> Add header</Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border-input bg-background px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">Your page is empty</h2>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">Start with the link people ask you for most, like your WhatsApp or your shop.</p>
          <Button variant="primary" className="mt-5" onClick={() => setSheet("link")}><Plus aria-hidden="true" /> Add your first link</Button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{
            announcements: {
              onDragStart: ({ active }) => `Picked up ${items.find((l) => l.id === active.id)?.title}. Use arrow keys to move, space to drop.`,
              onDragOver: ({ over }) => (over ? `Moved to position ${items.findIndex((l) => l.id === over.id) + 1} of ${items.length}.` : ""),
              onDragEnd: ({ over }) => (over ? `Dropped at position ${items.findIndex((l) => l.id === over.id) + 1}.` : "Dropped."),
              onDragCancel: () => "Reorder cancelled.",
            },
          }}
        >
          <SortableContext items={items.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-3" aria-label="Your links">
              {items.map((l) => (
                <LinkCard
                  key={l.id}
                  link={l}
                  clicks={ed.clicks[l.id] ?? 0}
                  onToggle={(v) => update(l.id, { is_enabled: v })}
                  onRename={(t) => update(l.id, { title: t })}
                  onDelete={() => remove(l.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <SocialIconsEditor />

      <AddLinkSheet open={sheet !== null} kind={sheet ?? "link"} onOpenChange={(o) => !o && setSheet(null)} onAdd={add} />
    </div>
  );
}
