import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { LogoFull, LogoStack } from '@/components/brand/Logo';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { BrandWaves, WalkthroughArt } from '@/components/app/NeonArt';

export const Route = createFileRoute('/')({ staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: 'Postnobill — Everything you share. One simple link.' },
    { name: 'description', content: 'Your Postnobill workspace. Bring your links together, make your page yours and see what your audience taps.' },
    { property: 'og:title', content: 'Postnobill — Your creator workspace' },
    { property: 'og:description', content: 'Everything you share. One simple link. Get started with Postnobill.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Welcome,
});
const SLIDES = [
  { kind: 'links', title: ['All Your Links', 'in One Place'], text: 'Your socials, content and shop. Together on one simple link.' },
  { kind: 'analytics', title: ['Track What Matters'], text: 'See your clicks, visitors and the links people love.' },
  { kind: 'style', title: ['Make It Uniquely Yours'], text: 'Your colours. Your content. A page that feels like you.' },
] as const;
function Welcome() {
  const navigate = useNavigate();
  const [step, setStep] = useState(-1);
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: '/admin', replace: true }); }); }, [navigate]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [step]);
  const slide = SLIDES[step];
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const [dir, setDir] = useState(0);
  const go = (d: number) => { setDir(d); const n = step + d; if (n < -1) return; if (n > 2) navigate({ to: '/signup', search: { claim: undefined } }); else setStep(n); };
  const onTouchStart = (e: React.TouchEvent) => { const t = e.touches[0]; if (t) touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => { const s = touch.current; const t = e.changedTouches[0]; touch.current = null; setDrag(0); if (!s || !t) return; const dx = t.clientX - s.x, dy = t.clientY - s.y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); };
  const onTouchMove = (e: React.TouchEvent) => { const s = touch.current; const t = e.touches[0]; if (!s || !t) return; const dx = t.clientX - s.x; if (Math.abs(dx) > Math.abs(t.clientY - s.y)) setDrag(step === -1 && dx > 0 ? dx * 0.2 : dx); };
  const jump = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  return <div className="welcome-screen neon-screen" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}><BrandWaves/>
    <header className="welcome-header">{slide ? <Button variant="ghost" size="sm" onClick={()=>go(-1)}><ArrowLeft/> Back</Button> : <span/>}<Button asChild variant="ghost" size="sm"><Link to="/signup" search={{claim:undefined}}>Skip</Link></Button></header>
    <main className="welcome-content welcome-deck">
      <div key={step} className={`welcome-card${drag ? ' dragging' : ''}${dir > 0 ? ' enter-next' : dir < 0 ? ' enter-prev' : ''}`} style={drag ? { transform: `translateX(${drag}px) rotate(${drag / 40}deg)`, opacity: 1 - Math.min(Math.abs(drag) / 600, 0.4) } : undefined}>
      {!slide ? <div className="splash-content"><LogoStack variant="dark" priority className="splash-stack"/><h1>Everything you share.<br/>One simple link.</h1><span className="orange-underline"/><Button variant="accent" size="lg" className="welcome-cta" onClick={()=>go(1)}>Let’s get started <ArrowRight/></Button></div> : <>
        <div className="walkthrough-top justify-center"><LogoFull variant="dark" className="walkthrough-logo"/></div>
        <WalkthroughArt kind={slide.kind}/><h1 className="walkthrough-title">{slide.title.map((line, i) => <span key={line}>{i > 0 && <br />}{line}</span>)}</h1><span className="orange-underline"/><p className="walkthrough-copy">{slide.text}</p>
        <div className="pagination" aria-label="Welcome screens">{SLIDES.map((s,i)=><Button key={s.kind} variant="ghost" size="icon-sm" aria-label={`Show ${s.title.join(' ')}`} aria-current={i===step ? 'step' : undefined} onClick={()=>jump(i)}><span className={i===step ? 'dot active' : 'dot'}/></Button>)}</div>
        <Button variant="accent" size="lg" className="welcome-cta" onClick={()=>go(1)}>{step===2 ? 'Get Started' : 'Next'}<ArrowRight/></Button>
      </>}
      </div>
    </main>
    <footer className="welcome-footer">postnobill.app</footer>
  </div>;
}
