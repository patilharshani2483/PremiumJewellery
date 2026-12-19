import { useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api, type UserT } from "../lib/api";
import { signedIn, useStore } from "../lib/store";
import { Err, Field, Meta, useForm } from "../ui/kit";
import { Crest } from "../ui/Logo";

const safe = (to: string | null) => (to && /^\/(?![/\\])/.test(to) ? to : "/account");

function Frame({ title, intro, photo, children }: { title: string; intro: string; photo: string; children: ReactNode }) {
  return (
    <div className="auth">
      <Meta title={title} noindex />
      <div className="auth-photo"><img src={`/photos/${photo}.webp`} alt="" /></div>
      <div className="auth-form"><Crest /><h1>{title}</h1><p className="muted">{intro}</p>{children}</div>
    </div>
  );
}
function useEnter() {
  const nav = useNavigate();
  const [q] = useSearchParams();
  const next = safe(q.get("next"));
  return { next, keep: q.get("next") ? `?next=${encodeURIComponent(next)}` : "", enter: async (r: { user: UserT }) => { await signedIn(r.user); nav(next, { replace: true }); } };
}
export function Login() {
  const user = useStore((s) => s.user);
  const { next, keep, enter } = useEnter();
  const f = useForm(async (d) => { const r = await api<{ user: UserT }>("/auth/login", { body: d }); await enter(r); });
  if (user && !f.busy) return <Navigate to={next} replace />;
  return (
    <Frame title="Welcome back" intro="Sign in to see your orders, addresses and saved pieces." photo="dark-portrait">
      <form className="stack" {...f.formProps}>
        <Field label="Email" name="email" type="email" autoComplete="email" error={f.errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" error={f.errors.password} />
        <Link className="link small" to="/forgot-password" style={{ justifySelf: "start" }}>Forgot your password?</Link>
        <Err>{f.message}</Err>
        <button className="btn wide" disabled={f.busy}>{f.busy ? "SIGNING IN" : "SIGN IN"}</button>
        <p>New to Rajani Jewels? <Link className="link" to={`/register${keep}`}>Create an account</Link></p>
      </form>
    </Frame>
  );
}
export function Register() {
  const user = useStore((s) => s.user);
  const { next, keep, enter } = useEnter();
  const f = useForm(async (d) => { const r = await api<{ user: UserT }>("/auth/register", { body: d }); await enter(r); });
  if (user && !f.busy) return <Navigate to={next} replace />;
  return (
    <Frame title="Create your account" intro="Keep your wishlist, follow your orders and check out faster." photo="red-lip">
      <form className="stack" {...f.formProps}>
        <Field label="Full name" name="name" autoComplete="name" error={f.errors.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" error={f.errors.email} />
        <Field label="Mobile number (optional)" name="phone" type="tel" autoComplete="tel" error={f.errors.phone} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={f.errors.password} />
        <Err>{f.message}</Err>
        <button className="btn wide" disabled={f.busy}>{f.busy ? "CREATING ACCOUNT" : "CREATE ACCOUNT"}</button>
        <p className="small muted">By creating an account you agree to our <Link className="link" to="/terms">terms</Link> and <Link className="link" to="/privacy">privacy policy</Link>.</p>
        <p>Already have an account? <Link className="link" to={`/login${keep}`}>Sign in</Link></p>
      </form>
    </Frame>
  );
}
export function Forgot() {
  const [sent, setSent] = useState("");
  const f = useForm((d) => api<{ message: string }>("/auth/forgot", { body: d }), (r) => setSent(r.message));
  return (
    <Frame title="Reset your password" intro="Tell us your email and we will send you a link that works for 30 minutes." photo="layers">
      {sent ? <div className="stack"><p role="status">{sent}</p><Link className="btn" to="/login">BACK TO SIGN IN</Link></div> : (
        <form className="stack" {...f.formProps}><Field label="Email" name="email" type="email" autoComplete="email" error={f.errors.email} /><Err>{f.message}</Err><button className="btn wide" disabled={f.busy}>SEND THE LINK</button><Link className="link" to="/login" style={{ justifySelf: "start" }}>Back to sign in</Link></form>
      )}
    </Frame>
  );
}
export function Reset() {
  const [q] = useSearchParams();
  const { enter } = useEnter();
  const f = useForm(async (d) => enter(await api<{ user: UserT }>("/auth/reset", { body: { token: q.get("token") ?? "", password: d.password } })));
  return (
    <Frame title="Choose a new password" intro="You will be signed out everywhere else." photo="layers">
      <form className="stack" {...f.formProps}><Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={f.errors.password} /><Err>{f.message}</Err><button className="btn wide" disabled={f.busy}>SAVE PASSWORD</button><Link className="link" to="/forgot-password" style={{ justifySelf: "start" }}>Ask for a new link</Link></form>
    </Frame>
  );
}
