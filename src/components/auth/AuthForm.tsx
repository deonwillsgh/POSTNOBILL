import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Mail, LockKeyhole, UserRound } from "lucide-react";
import { BrandWaves } from "@/components/app/NeonArt";
import { signupError } from "@/lib/auth-validation";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogoFull } from "@/components/brand/Logo";
import { GoogleMark } from "@/components/brand/SocialIcons";

export function AuthForm({ mode, claim }: { mode: "login" | "signup"; claim?: string | undefined }) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (claim) sessionStorage.setItem("pnb-claim", claim);
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin" });
    });
  }, [claim, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "signup") { const issue = signupError(password, confirm); if (issue) return setError(issue); }
    setBusy(true);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim() }, emailRedirectTo: `${window.location.origin}/login` } });
      setBusy(false);
      if (error) return setError(error.message);
      if (data.session) navigate({ to: "/admin" });
      else setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setError(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message);
      navigate({ to: "/admin" });
    }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/login` });
    if (result.error) { toast.error("Google sign-in didn't work. Please try again."); return; }
    if (result.redirected) return;
    navigate({ to: "/admin" });
  };

  return (
    <div className="neon-screen auth-screen"><BrandWaves/>
      <header className="auth-header"><Button asChild variant="ghost" size="icon" aria-label="Back to welcome"><Link to="/"><ArrowLeft/></Link></Button><Link to="/" aria-label="Postnobill home"><LogoFull variant="dark" className="auth-logo"/></Link><span className="w-10"/></header>
      <main className="auth-content">
        {sent ? <div role="status" className="py-16 text-center"><h1 className="text-3xl font-bold">Check your email</h1><p className="mt-4 text-muted-foreground">We sent a confirmation link to <strong className="text-foreground">{email}</strong>. Open it to finish creating your account.</p><Button asChild variant="secondary" className="mt-6"><Link to="/login">Back to Log In</Link></Button></div> : <>
          <h1 className="auth-title">{mode === 'signup' ? 'Create Your Account' : 'Welcome Back 👋'}</h1>
          <p className="auth-subtitle">{mode === 'signup' ? (claim ? `Your link: postnobill.app/${claim}` : 'Your next chapter starts here.') : 'Log in to your Postnobill account.'}</p>
          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && <div className="auth-field"><Label htmlFor="full-name" className="sr-only">Full name</Label><UserRound/><Input id="full-name" placeholder="Full name" autoComplete="name" required maxLength={60} value={fullName} onChange={e=>setFullName(e.target.value)}/></div>}
            <div className="auth-field"><Label htmlFor="email" className="sr-only">Email address</Label><Mail/><Input id="email" type="email" autoComplete="email" placeholder="Email address" required value={email} onChange={e=>setEmail(e.target.value)}/></div>
            <div className="auth-field"><Label htmlFor="password" className="sr-only">Password</Label><LockKeyhole/><Input id="password" type={showPassword ? 'text' : 'password'} autoComplete={mode==='signup' ? 'new-password' : 'current-password'} placeholder="Password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} aria-describedby={error ? 'auth-error' : undefined}/><Button type="button" variant="ghost" size="icon-sm" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword ? <EyeOff/> : <Eye/>}</Button></div>
            {mode==='signup' && <><div className="auth-field"><Label htmlFor="confirm-password" className="sr-only">Confirm password</Label><LockKeyhole/><Input id="confirm-password" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" placeholder="Confirm password" required value={confirm} onChange={e=>setConfirm(e.target.value)}/><Button type="button" variant="ghost" size="icon-sm" aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'} onClick={()=>setShowConfirm(!showConfirm)}>{showConfirm ? <EyeOff/> : <Eye/>}</Button></div><p className="text-xs text-muted-foreground">Use at least 8 characters.</p></>}
            {mode==='login' && <div className="text-right"><Button asChild variant="link" size="sm"><Link to="/reset-password">Forgot password?</Link></Button></div>}
            {error && <p id="auth-error" role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" variant="accent" size="lg" className="auth-submit w-full" disabled={busy}>{busy ? 'Please wait…' : mode==='signup' ? 'Sign Up' : 'Log In'}</Button>
          </form>
          <div className="auth-divider"><span/>or continue with<span/></div>
          <Button type="button" variant="secondary" size="lg" className="social-auth w-full" onClick={google}><GoogleMark className="h-[18px] w-[18px]" /> Google</Button>
          <p className="auth-switch">{mode==='signup' ? <>Already have an account? <Button asChild variant="secondary" size="sm"><Link to="/login">Log In</Link></Button></> : <>Don’t have an account? <Button asChild variant="secondary" size="sm"><Link to="/signup" search={{claim:undefined}}>Sign Up</Link></Button></>}</p>
        </>}
      </main>
    </div>
  );
}
