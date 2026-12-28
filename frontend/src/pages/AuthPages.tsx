import { FormEvent, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api, apiError, ensureCsrf, setCsrfToken } from "../services/api";
import { useAuth } from "../store/auth";

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: import("react").ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-160px)] max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
      <div className="hidden lg:block">
        <p className="badge">ResumeForge workspace</p>
        <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight">A calmer way to prepare a job-ready resume.</h2>
        <p className="mt-4 max-w-md text-muted">Sign in to edit drafts, review AI suggestions, and export PDF or DOCX files from one account.</p>
        <ul className="mt-6 space-y-2 text-sm text-muted">
          <li>Private drafts that stay in your account</li>
          <li>Live preview while you edit each section</li>
          <li>PDF and DOCX export when the resume is complete</li>
        </ul>
      </div>
      <div className="card mx-auto w-full max-w-md p-7">
        <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

function nextPath(params: URLSearchParams) {
  const next = params.get("next") || "/app";
  return next.startsWith("/") ? next : "/app";
}

function passwordChecks(password: string) {
  return [
    ["At least 8 characters", password.length >= 8],
    ["Includes a letter", /[A-Za-z]/.test(password)],
    ["Includes a number", /\d/.test(password)],
  ] as Array<[string, boolean]>;
}

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading, setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await ensureCsrf();
      const { data } = await api.post("/auth/login", { email, password, remember_me: remember });
      if (data.csrf_token) setCsrfToken(data.csrf_token);
      setUser(data.user);
      navigate(nextPath(params));
    } catch (err: any) {
      setError(apiError(err, "Unable to sign in"));
    } finally {
      setBusy(false);
    }
  }

  if (!loading && user) return <Navigate to={nextPath(params)} replace />;

  return (
    <AuthCard title="Sign in" subtitle="Use the email address on your ResumeForge account.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" className="input" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" className="mt-2 text-sm text-primary" onClick={() => setShow((value) => !value)}>{show ? "Hide" : "Show"} password</button>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button className="btn-primary w-full" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <div className="flex justify-between text-sm">
          <Link className="text-muted hover:text-ink" to="/forgot-password">Forgot password</Link>
          <Link className="text-primary" to="/signup">Create account</Link>
        </div>
      </form>
    </AuthCard>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading, setUser } = useAuth();
  const template = params.get("template");
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm_password: "", accept_terms: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const checks = useMemo(() => passwordChecks(form.password), [form.password]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await ensureCsrf();
      const { data } = await api.post("/auth/signup", form);
      if (data.csrf_token) setCsrfToken(data.csrf_token);
      setUser(data.user);
      navigate(template ? `/app/resumes/new?template=${encodeURIComponent(template)}` : nextPath(params));
    } catch (err: any) {
      setError(apiError(err, "Unable to create account"));
    } finally {
      setBusy(false);
    }
  }

  if (!loading && user) {
    return <Navigate to={template ? `/app/resumes/new?template=${encodeURIComponent(template)}` : nextPath(params)} replace />;
  }

  return (
    <AuthCard title="Create your account" subtitle="Start a private workspace for drafts, templates, and exports.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div><label className="label" htmlFor="full_name">Full name</label><input id="full_name" className="input" autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></div>
        <div><label className="label" htmlFor="signup_email">Email address</label><input id="signup_email" className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div>
          <label className="label" htmlFor="signup_password">Password</label>
          <input id="signup_password" className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} />
          <ul className="mt-2 space-y-1 text-xs">
            {checks.map(([label, ok]) => <li key={label} className={ok ? "text-success" : "text-muted"}>{ok ? "✓" : "•"} {label}</li>)}
          </ul>
        </div>
        <div><label className="label" htmlFor="confirm_password">Confirm password</label><input id="confirm_password" className="input" type="password" autoComplete="new-password" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} required /></div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={form.accept_terms} onChange={(e) => setForm({ ...form, accept_terms: e.target.checked })} />
          <span>I agree to the <Link className="text-primary" to="/terms">Terms</Link> and <Link className="text-primary" to="/privacy">Privacy Policy</Link></span>
        </label>
        {error ? <p className="text-sm text-danger">{String(error)}</p> : null}
        <button className="btn-primary w-full" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        <p className="text-sm text-muted">Already have an account? <Link className="text-primary" to="/login">Sign in</Link></p>
      </form>
    </AuthCard>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await ensureCsrf();
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err: any) {
      setError(apiError(err, "Unable to start a password reset."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthCard title="Forgot password" subtitle="Enter your email and we will send a reset link if the account exists.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="reset_email">Email</label>
          <input id="reset_email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        {message ? <p className="text-sm text-muted">{message} In development, the link is written to the backend log.</p> : null}
      </form>
    </AuthCard>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await ensureCsrf();
      await api.post("/auth/reset-password", { token: params.get("token"), password, confirm_password: confirm });
      navigate("/login");
    } catch (err: any) {
      setError(apiError(err, "Unable to reset password"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthCard title="Reset password" subtitle="Choose a new password with at least 8 characters.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="new_password">New password</label>
          <input id="new_password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        </div>
        <div>
          <label className="label" htmlFor="confirm_new_password">Confirm password</label>
          <input id="confirm_new_password" className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
      </form>
    </AuthCard>
  );
}
