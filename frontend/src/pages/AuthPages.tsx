import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ensureCsrf } from "../services/api";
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

export function LoginPage() {
  const navigate = useNavigate();
  const setUser = useAuth((state) => state.setUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await ensureCsrf();
      const { data } = await api.post("/auth/login", { email, password, remember_me: remember });
      setUser(data.user);
      navigate("/app");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to sign in");
    }
  }

  return (
    <AuthCard title="Sign in" subtitle="Use the email address on your ResumeForge account.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" className="input" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" className="mt-2 text-sm text-primary" onClick={() => setShow((value) => !value)}>{show ? "Hide" : "Show"} password</button>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button className="btn-primary w-full" type="submit">Sign in</button>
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
  const setUser = useAuth((state) => state.setUser);
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm_password: "", accept_terms: false });
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await ensureCsrf();
      const { data } = await api.post("/auth/signup", form);
      setUser(data.user);
      navigate("/app");
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(Array.isArray(detail) ? detail[0]?.msg : detail || "Unable to create account");
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="Start a private workspace for drafts, templates, and exports.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div><label className="label" htmlFor="full_name">Full name</label><input id="full_name" className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></div>
        <div><label className="label" htmlFor="signup_email">Email address</label><input id="signup_email" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div><label className="label" htmlFor="signup_password">Password</label><input id="signup_password" className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} /></div>
        <div><label className="label" htmlFor="confirm_password">Confirm password</label><input id="confirm_password" className="input" type="password" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} required /></div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.accept_terms} onChange={(e) => setForm({ ...form, accept_terms: e.target.checked })} /> I agree to the Terms and Privacy Policy</label>
        {error ? <p className="text-sm text-danger">{String(error)}</p> : null}
        <button className="btn-primary w-full" type="submit">Create account</button>
        <p className="text-sm text-muted">Already have an account? <Link className="text-primary" to="/login">Sign in</Link></p>
      </form>
    </AuthCard>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await ensureCsrf();
    const { data } = await api.post("/auth/forgot-password", { email });
    setMessage(data.message);
  }
  return (
    <AuthCard title="Forgot password" subtitle="Enter your email and we will send a reset link if the account exists.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="reset_email">Email</label>
          <input id="reset_email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <button className="btn-primary w-full">Send reset link</button>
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
  const [error, setError] = useState("");
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await ensureCsrf();
      await api.post("/auth/reset-password", { token: params.get("token"), password, confirm_password: confirm });
      navigate("/login");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to reset password");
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
        <button className="btn-primary w-full">Update password</button>
      </form>
    </AuthCard>
  );
}
