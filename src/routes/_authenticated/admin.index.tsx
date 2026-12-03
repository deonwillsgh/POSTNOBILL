import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Link as LinkIcon, Users, ChevronRight, FileUser, BarChart3, QrCode, Palette, Settings, CreditCard, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useEditorCtx } from '@/components/editor/EditorContext';
import { QrShare } from '@/components/editor/QrShare';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { fmtNum } from '@/lib/format';
export const Route = createFileRoute('/_authenticated/admin/')({ staticData: { sitemap: false },head:()=>({meta:[{title:'Home · Postnobill'},{name:'description',content:'Your creator dashboard: audience insights, page tools and QR sharing.'},{property:'og:title',content:'Your dashboard · Postnobill'},{property:'og:description',content:'Your links, audience and page tools in one workspace.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:Dashboard});
type Summary={clicks:number;unique_visitors:number;views:number;series:{day:string;clicks:number}[]};
const TOOLS=[{to:'/admin/settings',label:'My Page',icon:FileUser},{to:'/admin/links',label:'Links',icon:LinkIcon},{to:'/admin/analytics',label:'Analytics',icon:BarChart3}] as const;
function Dashboard(){
 const {ed}=useEditorCtx(); const profile=ed.profile; const [qr,setQr]=useState(false); const [payments,setPayments]=useState(false);
 const {data,isPending,error}=useQuery({queryKey:['dashboard',profile?.id],enabled:!!profile,queryFn:async()=>{if(!profile)throw new Error('No profile');const {data,error}=await supabase.rpc('owner_analytics',{_profile:profile.id,_days:7});if(error)throw error;return data as unknown as Summary;}});
 if(!profile)return null;
 const name=(profile.display_name||profile.username).split(' ')[0];
 return <div className="dashboard">
  <div className="dashboard-heading"><div><p className="dashboard-eyebrow">YOUR SPACE, YOUR PEOPLE</p><h1>Hi, {name} <span aria-hidden="true">👋</span></h1><p className="text-sm text-muted-foreground">Here’s how your page is performing.</p></div><span className="period-tag">Last 7 days</span></div>
  <dl className="dashboard-kpis" aria-busy={isPending}>{[{label:'Link Clicks',value:data?.clicks,icon:LinkIcon},{label:'Visitors',value:data?.unique_visitors,icon:Users}].map(k=><div className="neon-kpi" key={k.label}><k.icon aria-hidden="true"/><dd>{k.value===undefined?'–':fmtNum(k.value)}</dd><dt>{k.label}</dt><span className="kpi-note">Last 7 days <ArrowUpRight size={13}/></span></div>)}</dl>
  <section className="dashboard-chart" aria-label="Link clicks over the last seven days"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Your activity</h2><Link to="/admin/analytics" className="text-xs text-lavender-ink">View insights <span aria-hidden="true">↗</span></Link></div>{error?<p role="alert" className="py-6 text-sm text-destructive">Your stats couldn’t load. Please refresh.</p>:<><div className="dashboard-chart-inner">{data&&<ResponsiveContainer width="100%" height="100%"><AreaChart data={data.series}><defs><linearGradient id="dashboard-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--neon)" stopOpacity={0.65}/><stop offset="1" stopColor="var(--neon)" stopOpacity={0}/></linearGradient></defs><Tooltip contentStyle={{background:'var(--popover)',border:'1px solid var(--border)',borderRadius:8}}/><Area type="monotone" dataKey="clicks" stroke="var(--neon-bright)" strokeWidth={3} fill="url(#dashboard-fill)" isAnimationActive={false}/></AreaChart></ResponsiveContainer>}</div>{data?.views===0&&<p className="text-center text-xs text-muted-foreground">Share your page to welcome your first visitors.</p>}</> }</section>
  <div className="dashboard-tools">{TOOLS.map(t=><Button asChild variant="secondary" key={t.to} className="tool-row"><Link to={t.to}><t.icon/><span>{t.label}</span><ChevronRight/></Link></Button>)}<Button variant="secondary" className="tool-row" onClick={()=>setQr(true)}><QrCode/><span>Generate QR Code</span><ChevronRight/></Button><Button variant="secondary" className="tool-row" onClick={()=>setPayments(true)}><CreditCard/><span>Payments</span><small className="coming-badge">Coming soon</small><ChevronRight/></Button><Button asChild variant="secondary" className="tool-row"><Link to="/admin/design"><Palette/><span>Customise</span><ChevronRight/></Link></Button><Button asChild variant="secondary" className="tool-row"><Link to="/admin/settings"><Settings/><span>More Tools</span><ChevronRight/></Link></Button></div>
  <Dialog open={qr} onOpenChange={setQr}><DialogContent><DialogHeader><DialogTitle>Your page, one scan away</DialogTitle><DialogDescription>Share @{profile.username} anywhere.</DialogDescription></DialogHeader><QrShare username={profile.username}/></DialogContent></Dialog>
  <Dialog open={payments} onOpenChange={setPayments}><DialogContent><DialogHeader><DialogTitle>Payments are coming</DialogTitle><DialogDescription>Cards and mobile money through Paystack will be available in a later update.</DialogDescription></DialogHeader></DialogContent></Dialog>
 </div>;
}
