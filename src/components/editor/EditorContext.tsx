import { createContext, useContext } from "react";
import type { PageData } from "@/components/profile/types";
import type { EditorData } from "@/lib/editor-data";

type Ctx = {
  ed: EditorData;
  draftTheme: Partial<PageData["theme"]> | null;
  setDraftTheme: (t: Partial<PageData["theme"]> | null) => void;
  reload: () => Promise<void>;
};
export const EditorCtx = createContext<Ctx | null>(null);
export function useEditorCtx() {
  const c = useContext(EditorCtx);
  if (!c) throw new Error("useEditorCtx outside admin");
  return c;
}
