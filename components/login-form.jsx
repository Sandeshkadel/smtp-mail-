"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, AtSign, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("info@sandeshkadel.dev");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to sign in.");
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err.message || "Unable to sign in. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand-lockup">
          <div className="brand-mark"><Mail size={22} strokeWidth={2.2} /></div>
          <div>
            <div className="brand-name">SANDESH MAIL</div>
            <div className="brand-subtitle">PRIVATE MAIL CONSOLE</div>
          </div>
        </div>

        <div className="login-intro">
          <div className="eyebrow"><ShieldCheck size={14} /> SECURE ACCESS</div>
          <h1>Welcome back.</h1>
          <p>Sign in to manage messages sent from and received for your domain.</p>
        </div>

        <form onSubmit={submit} className="login-form">
          <label htmlFor="email">Email address</label>
          <div className="input-wrap">
            <AtSign size={17} />
            <input id="email" type="email" autoComplete="username" value={email}
              onChange={(event) => setEmail(event.target.value)} required />
          </div>

          <label htmlFor="password">Password</label>
          <div className="input-wrap">
            <LockKeyhole size={17} />
            <input id="password" type="password" autoComplete="current-password"
              value={password} onChange={(event) => setPassword(event.target.value)} required />
          </div>

          {error ? <div className="form-error" role="alert">{error}</div> : null}
          <button className="primary-button login-button" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <ArrowRight size={17} />
          </button>
        </form>

        <div className="login-footer">
          <span className="secure-dot" /> Your session is private and encrypted in transit.
        </div>
      </section>
      <div className="login-aside">
        <div className="aside-orb orb-one" />
        <div className="aside-orb orb-two" />
        <div className="aside-content">
          <div className="aside-kicker">ONE PLACE FOR YOUR DOMAIN</div>
          <h2>Your email.<br /><em>Your control.</em></h2>
          <p>A focused workspace for writing, sending and managing messages with your own domain identity.</p>
          <div className="aside-address"><Mail size={16} /> info@sandeshkadel.dev</div>
        </div>
        <div className="aside-bottom">SANDESH MAIL CONSOLE <span>·</span> PERSONAL WORKSPACE</div>
      </div>
    </main>
  );
}
