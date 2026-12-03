import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { isValidUsername, sanitizeUsername, type UsernameStatus } from "@/lib/username";

export function useUsernameStatus(value: string, current?: string) {
  const [status, setStatus] = useState<UsernameStatus>("idle");
  useEffect(() => {
    if (!value) return setStatus("idle");
    if (current && value === current) return setStatus("available");
    if (!isValidUsername(value)) return setStatus("invalid");
    setStatus("checking");
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("username_status", { _name: value });
      if (error) return setStatus("idle");
      setStatus(data as UsernameStatus);
    }, 400);
    return () => clearTimeout(t);
  }, [value, current]);
  return status;
}

export function UsernameField({ value, onChange, status }: { value: string; onChange: (v: string) => void; status: UsernameStatus }) {
  const msg = {
    idle: { text: "2–30 characters: a–z, 0–9, dot or underscore.", tone: "text-muted-foreground", Icon: null },
    checking: { text: "Checking…", tone: "text-muted-foreground", Icon: LoaderCircle },
    available: { text: `postnobill.app/${value} is available`, tone: "text-success", Icon: CircleCheck },
    taken: { text: "That name is taken. Try adding a dot or a number.", tone: "text-destructive", Icon: CircleAlert },
    invalid: { text: "Use 2–30 characters: a–z, 0–9, dot or underscore. It can't start or end with . or _, or have two dots in a row.", tone: "text-destructive", Icon: CircleAlert },
  }[status];
  return (
    <div className="space-y-1.5">
      <Label htmlFor="username">Your link</Label>
      <div className="flex h-12 items-center rounded-md border border-border-input bg-background pl-4 pr-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-lavender-ink">
        <span className="text-sm text-muted-foreground">postnobill.app/</span>
        <input
          id="username"
          value={value}
          onChange={(e) => onChange(sanitizeUsername(e.target.value))}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          aria-invalid={status === "invalid" || status === "taken"}
          aria-describedby="username-status"
          className="min-w-0 flex-1 bg-transparent font-semibold outline-none"
        />
      </div>
      <p id="username-status" aria-live="polite" className={`flex items-start gap-1.5 text-sm ${msg.tone}`}>
        {msg.Icon && <msg.Icon className={`mt-0.5 h-4 w-4 shrink-0 ${status === "checking" ? "animate-spin" : ""}`} aria-hidden="true" />}
        <span>{msg.text}</span>
      </p>
    </div>
  );
}
