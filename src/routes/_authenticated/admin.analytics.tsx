import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Lock, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEditorCtx } from "@/components/editor/EditorContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDay, fmtNum, fmtPct } from "@/lib/format";
import { hostOf } from "@/lib/url";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/analytics")({ staticData: { sitemap: false },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Analytics · Postnobill" },
      { name: "description", content: "See views, clicks and your top links on Postnobill." },
      { property: "og:title", content: "Analytics · Postnobill" },
      { property: "og:description", content: "How your Postnobill page is doing." },
    ],
  }),
  component: Analytics,
});

type Stats = {
  days: number;
  series: { day: string; views: number; clicks: number }[];
  views: number; clicks: number; unique_visitors: number;
  top_links: { id: string; title: string; url: string; clicks: number; unique_clicks: number }[];
};

const RANGES = [
  { d: 7, label: "7D", pro: false }, { d: 28, label: "30D", pro: false }, { d: 90, label: "90D", pro: true }, { d: 365, label: "1Y", pro: true },
];

function Analytics() {
  const { ed } = useEditorCtx();
  const [days, setDays] = useState(7);
  const isFree = ed.plan === "free";
  const { data, isLoading, error } = useQuery({
    queryKey: ["analytics", ed.profile!.id, days],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("owner_analytics", { _profile: ed.profile!.id, _days: days });
      if (error) throw error;
      return data as unknown as Stats;
    },
  });
  const rate = data && data.views > 0 ? data.clicks / data.views : 0;
  const empty = data && data.views === 0 && data.clicks === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">Real visitors only. Bots and link previews aren't counted.</p>
        </div>
        <div className="flex rounded-pill border bg-background p-1" role="radiogroup" aria-label="Date range">
          {RANGES.map((r) => {
            const lock = r.pro && isFree;
            return (
              <button key={r.label} role="radio" aria-checked={days === r.d} disabled={lock} onClick={() => setDays(r.d)}
                aria-label={lock ? `${r.label}, needs Pro` : r.label}
                className={cn("inline-flex items-center gap-1 rounded-pill px-3 py-1.5 text-xs font-semibold", days === r.d ? "bg-primary text-primary-foreground" : "text-muted-foreground", lock && "cursor-not-allowed")}>
                {r.label}
                {lock && <span className="inline-flex items-center rounded-pill bg-accent px-1.5 text-[10px] text-accent-foreground"><Zap className="h-2.5 w-2.5" aria-hidden="true" />Pro</span>}
              </button>
            );
          })}
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">We couldn't load your stats. Please refresh.</p>}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy={isLoading}>
        {[
          ["Views", data ? fmtNum(data.views) : "–"],
          ["Link clicks", data ? fmtNum(data.clicks) : "–"],
          ["Unique visitors", data ? fmtNum(data.unique_visitors) : "–"],
          ["Click rate", data ? fmtPct(rate) : "–"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border bg-card p-4 shadow-card">
            <dt className="text-xs font-medium text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="border-t pt-5" aria-labelledby="chart-h">
        <h2 id="chart-h" className="text-base font-semibold">Clicks per day</h2>
        {empty ? (
          <div className="mt-4 rounded-md border-2 border-dashed px-6 py-10 text-center">
            <p className="font-semibold">No visits yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Share your link in your bio and your numbers will show up here.</p>
          </div>
        ) : (
          <div className="mt-4 h-56" role="img" aria-label={`Clicks per day over the last ${data?.days ?? days} days`}>
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series} margin={{ left: -20, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="clk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--neon)" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="var(--neon)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" tickFormatter={fmtDay} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <Tooltip labelFormatter={(l) => fmtDay(String(l))} formatter={(v) => [fmtNum(Number(v)), "Clicks"]} contentStyle={{ background: "var(--popover)", color: "var(--foreground)", borderRadius: 8, border: "1px solid var(--border)" }} />
                  <Area type="monotone" dataKey="clicks" stroke="var(--neon-bright)" strokeWidth={3} fill="url(#clk)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </section>

      <section className="border-t pt-5" aria-labelledby="top-h">
        <h2 id="top-h" className="text-base font-semibold">Top links</h2>
        {data && data.top_links.length > 0 && data.clicks > 0 ? (
          <Table className="mt-2">
            <TableHeader>
              <TableRow><TableHead>Link</TableHead><TableHead className="text-right">Clicks</TableHead><TableHead className="text-right">Unique</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.top_links.map((l) => (
                <TableRow key={l.id}>
                  <TableCell><div className="font-medium">{l.title}</div><div className="text-xs text-muted-foreground">{hostOf(l.url)}</div></TableCell>
                  <TableCell className="text-right font-semibold">{fmtNum(l.clicks)}</TableCell>
                  <TableCell className="text-right">{fmtNum(l.unique_clicks)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">When people tap your links, your most popular ones will be listed here.</p>
        )}
      </section>

      {isFree && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" aria-hidden="true" /> The free plan shows the last 28 days.</p>
      )}
    </div>
  );
}
