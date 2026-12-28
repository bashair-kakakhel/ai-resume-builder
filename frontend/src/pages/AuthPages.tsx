import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ensureCsrf } from "../services/api";
import { useAuth } from "../store/auth";

function AuthCard({ title, children }: { title: string; children: import("react").ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-6">
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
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
    <AuthCard title="Login">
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
        <button className="btn-primary w-full" type="submit">Login</button>
        <div className="flex justify-between text-sm">
          <Link to="/forgot-password">Forgot password</Link>
          <Link to="/signup">Create account</Link>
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
    <AuthCard title="Create your account">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div><label className="label">Full Name</label><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></div>
        <div><label className="label">Email Address</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div><label className="label">Password</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} /></div>
        <div><label className="label">Confirm Password</label><input className="input" type="password" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} required /></div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.accept_terms} onChange={(e) => setForm({ ...form, accept_terms: e.target.checked })} /> I agree to the Terms and Privacy Policy</label>
        {error ? <p className="text-sm text-danger">{String(error)}</p> : null}
        <button className="btn-primary w-full" type="submit">Sign up</button>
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
    <AuthCard title="Forgot password">
      <form className="space-y-4" onSubmit={onSubmit}>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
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
    <AuthCard title="Reset password">
      <form className="space-y-4" onSubmit={onSubmit}>
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button className="btn-primary w-full">Update password</button>
      </form>
    </AuthCard>
  );
}
