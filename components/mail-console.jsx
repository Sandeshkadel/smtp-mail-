"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, Archive, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, AtSign, Bell,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3,
  FileText, Inbox, LogOut, Mail, Menu, MoreHorizontal, Paperclip, Plus,
  RefreshCw, Search, Send, Settings, ShieldCheck, SlidersHorizontal,
  Sparkles, Trash2, UserRound, X
} from "lucide-react";

const FROM = "info@sandeshkadel.dev";

function prettyDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function initials(value) {
  const name = String(value || "?").replace(/<.*?>/g, "").trim();
  return name.slice(0, 1).toUpperCase() || "?";
}

function cleanAddress(value) {
  return String(value || "").replace(/<([^>]+)>/, "$1").trim();
}

export default function MailConsole() {
  const [ready, setReady] = useState(false);
  const [folder, setFolder] = useState("inbox");
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [health, setHealth] = useState(null);
  const [query, setQuery] = useState("");
  const [showCompose, setShowCompose] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async (target = folder) => {
    setLoading(true);
    setError("");
    try {
      const endpoint = target === "sent" ? "/api/mail/sent" : "/api/mail/inbox";
      const response = await fetch(endpoint, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not load messages.");
      if (target === "sent") setSent(body.messages || []);
      else setInbox(body.messages || []);
    } catch (err) {
      setError(err.message || "Could not load messages.");
    } finally {
      setLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Please sign in.");
        return response.json();
      })
      .then(async () => {
        if (!active) return;
        setReady(true);
        const statusResponse = await fetch("/api/mail/health", { cache: "no-store" });
        if (statusResponse.ok) setHealth(await statusResponse.json());
        await refresh("inbox");
      })
      .catch(() => {
        window.location.replace("/login");
      });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (folder === "inbox" || folder === "sent") refresh(folder);
    setSelected(null);
    setSelectedDetail(null);
  }, [folder, refresh]);

  const messages = folder === "sent" ? sent : inbox;
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return messages;
    return messages.filter((item) =>
      [item.subject, item.from, item.to, item.preview, item.text]
        .filter(Boolean).join(" ").toLowerCase().includes(term)
    );
  }, [messages, query]);

  async function openMessage(item) {
    setSelected(item);
    setSelectedDetail(item);
    if (folder === "inbox" && item.id) {
      try {
        const response = await fetch("/api/mail/inbox/message?id=" + encodeURIComponent(item.id), { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Could not open message.");
        setSelectedDetail(body.message || body);
      } catch (err) {
        setNotice(err.message);
      }
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  }

  function composeReply(item) {
    setShowCompose(true);
    setNotice("");
    setSelectedDetail({ ...item, replyTo: cleanAddress(item.from), replySubject: item.subject ? "Re: " + item.subject.replace(/^Re:\s*/i, "") : "Re:" });
  }

  function onSent(message) {
    setShowCompose(false);
    setSelectedDetail(null);
    setSelected(null);
    setNotice(message || "Message accepted by SMTP2GO.");
    setFolder("sent");
    refresh("sent");
    fetch("/api/mail/health", { cache: "no-store" }).then((r) => r.json()).then(setHealth).catch(() => {});
  }

  if (!ready) {
    return <main className="loading-screen"><div className="loading-mark"><Mail size={20} /></div><span>Opening your mailbox…</span></main>;
  }

  const countInbox = inbox.length;
  const countSent = sent.length;
  const nav = [
    { id: "inbox", label: "Inbox", icon: Inbox, count: countInbox },
    { id: "sent", label: "Sent", icon: Send, count: countSent }
  ];

  return (
    <main className="app-shell">
      <aside className={"sidebar " + (mobileNav ? "sidebar-open" : "")}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Mail size={20} /></div>
          <div><div className="brand-name">SANDESH MAIL</div><div className="brand-subtitle">MAIL CONSOLE</div></div>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={18} /></button>
        </div>

        <button className="compose-button" onClick={() => { setSelectedDetail(null); setShowCompose(true); setMobileNav(false); }}>
          <Plus size={17} /> Compose email
        </button>

        <div className="nav-caption">MAILBOX</div>
        <nav className="main-nav">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={"nav-link " + (folder === item.id ? "nav-link-active" : "")}
                onClick={() => { setFolder(item.id); setShowCompose(false); setMobileNav(false); }}>
                <Icon size={18} /><span>{item.label}</span><small>{item.count}</small>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-status">
          <div className="status-line"><span className={"status-dot " + (health?.smtpConfigured ? "is-online" : "is-warning")} /> SMTP2GO</div>
          <div className="status-line"><span className={"status-dot " + (health?.resendConfigured ? "is-online" : "is-warning")} /> Incoming mail</div>
          <div className="status-line"><span className={"status-dot " + (health?.storageConfigured ? "is-online" : "is-warning")} /> Secure storage</div>
          <button className="nav-link settings-link" onClick={() => { setFolder("settings"); setShowCompose(false); setMobileNav(false); }}>
            <Settings size={18} /><span>Settings</span>
          </button>
        </div>

        <div className="account-card">
          <div className="account-avatar">S</div>
          <div className="account-meta"><strong>Sandesh Kadel</strong><span>{FROM}</span></div>
          <button className="icon-button" onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>

      {mobileNav ? <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileNav(false)} /> : null}

      <section className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
            <div>
              <div className="crumb">YOUR WORKSPACE <span>/</span> {folder.toUpperCase()}</div>
              <h1>{showCompose ? "Compose message" : folder === "settings" ? "Settings" : folder === "sent" ? "Sent messages" : "Inbox"}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="secure-chip"><ShieldCheck size={14} /> Private workspace</div>
            <button className="icon-button" title="Refresh mailbox" onClick={() => refresh(folder === "sent" ? "sent" : "inbox")}><RefreshCw size={18} /></button>
            <button className="icon-button" title="Settings" onClick={() => setFolder("settings")}><Settings size={18} /></button>
          </div>
        </header>

        {notice ? <div className="notice-bar"><Check size={16} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div> : null}
        {error ? <div className="error-bar">{error}<button onClick={() => setError("")}><X size={15} /></button></div> : null}

        {showCompose ? (
          <ComposeForm initial={selectedDetail} onCancel={() => setShowCompose(false)} onSent={onSent} />
        ) : folder === "settings" ? (
          <SettingsPanel health={health} onPasswordChanged={(message) => setNotice(message)} />
        ) : (
          <div className="mail-layout">
            <div className="mail-list-panel">
              <div className="list-toolbar">
                <div className="search-box"><Search size={16} /><input placeholder="Search messages" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
                <button className="icon-button subtle-icon" onClick={() => refresh(folder)} aria-label="Refresh"><SlidersHorizontal size={17} /></button>
              </div>
              <div className="list-summary">
                <span>{filtered.length} {folder === "sent" ? "sent messages" : "messages"}</span>
                <span>{loading ? "Refreshing…" : "Latest first"}</span>
              </div>
              <div className="message-list">
                {filtered.length ? filtered.map((item) => {
                  const active = selected?.id === item.id;
                  const sender = folder === "sent" ? "To: " + (Array.isArray(item.to) ? item.to.join(", ") : item.to || "") : item.from;
                  return (
                    <button key={item.id || item.createdAt} className={"message-row " + (active ? "message-row-active" : "")}
                      onClick={() => openMessage(item)}>
                      <div className="message-avatar">{initials(sender)}</div>
                      <div className="message-row-main">
                        <div className="message-row-top"><strong>{sender}</strong><time>{prettyDate(item.created_at || item.createdAt)}</time></div>
                        <div className="message-subject">{item.subject || "(no subject)"}</div>
                        <div className="message-preview">{item.preview || item.text || "Open to view message"}</div>
                      </div>
                    </button>
                  );
                }) : (
                  <div className="empty-list">
                    <div className="empty-icon">{folder === "sent" ? <Send size={22} /> : <Inbox size={22} />}</div>
                    <strong>{folder === "sent" ? "No sent messages yet" : health?.resendConfigured ? "Your inbox is clear" : "Incoming mail is not connected yet"}</strong>
                    <p>{folder === "sent" ? "Messages you send will appear here." : health?.resendConfigured ? "New messages will appear here when received." : "Connect Resend and forward your Name.com address to its receiving address."}</p>
                    {folder === "inbox" && !health?.resendConfigured ? <button className="text-button" onClick={() => setFolder("settings")}>Set up incoming mail <ArrowRight size={15} /></button> : null}
                  </div>
                )}
              </div>
            </div>

            <div className="message-detail-panel">
              {selectedDetail ? (
                <MessageDetail item={selectedDetail} folder={folder} onReply={() => composeReply(selectedDetail)} />
              ) : (
                <div className="detail-placeholder">
                  <div className="detail-placeholder-icon"><Mail size={25} /></div>
                  <strong>Select a message to read</strong>
                  <p>Choose a message from your {folder} folder to see its full contents here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function ComposeForm({ initial, onCancel, onSent }) {
  const [to, setTo] = useState(initial?.replyTo || "");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [subject, setSubject] = useState(initial?.replySubject || "");
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("to", to);
      form.set("cc", cc);
      form.set("bcc", bcc);
      form.set("subject", subject);
      form.set("text", text);
      if (initial?.message_id) form.set("inReplyTo", initial.message_id);
      files.forEach((file) => form.append("attachments", file));
      const response = await fetch("/api/mail/send", { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Message could not be sent.");
      onSent("Message accepted by SMTP2GO. It will appear in Sent.");
    } catch (err) {
      setError(err.message || "Could not send message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="compose-page">
      <form className="compose-card" onSubmit={submit}>
        <div className="compose-card-head">
          <div><div className="eyebrow">NEW MESSAGE</div><h2>Write an email</h2></div>
          <button type="button" className="icon-button" onClick={onCancel} aria-label="Close compose"><X size={19} /></button>
        </div>
        <div className="compose-from"><span>From</span><strong>{FROM}</strong><span className="verified-label"><Check size={13} /> Custom domain</span></div>
        <div className="compose-field"><label htmlFor="to">To</label><input id="to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="recipient@example.com" required /></div>
        <div className="compose-field"><label htmlFor="cc">CC</label><input id="cc" value={cc} onChange={(e) => setCc(e.target.value)} placeholder="Optional" /></div>
        <div className="compose-field"><label htmlFor="bcc">BCC</label><input id="bcc" value={bcc} onChange={(e) => setBcc(e.target.value)} placeholder="Optional" /></div>
        <div className="compose-field"><label htmlFor="subject">Subject</label><input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Add a subject" required /></div>
        <div className="compose-field compose-body-field"><label htmlFor="body">Message</label><textarea id="body" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your message here…" required rows={12} /></div>
        <div className="compose-bottom">
          <label className="attachment-button"><Paperclip size={16} /> Attach files <input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} /></label>
          <span className="attachment-note">{files.length ? files.map((file) => file.name).join(", ") : "Up to 3 MB total attachments"}</span>
        </div>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="compose-actions">
          <button type="button" className="secondary-button" onClick={onCancel}>Discard</button>
          <button type="submit" className="primary-button" disabled={busy}>{busy ? "Sending…" : "Send message"} <Send size={16} /></button>
        </div>
      </form>
    </div>
  );
}

function MessageDetail({ item, folder, onReply }) {
  const sender = item.from || FROM;
  const text = item.text || item.preview || "";
  return (
    <article className="message-detail">
      <div className="detail-toolbar">
        <span className="detail-tag">{folder === "sent" ? "SENT MESSAGE" : "INBOX MESSAGE"}</span>
        <div className="detail-toolbar-actions"><button className="icon-button" title="Reply" onClick={onReply}><ArrowLeft size={17} /></button><button className="icon-button" title="More"><MoreHorizontal size={18} /></button></div>
      </div>
      <h2 className="detail-subject">{item.subject || "(no subject)"}</h2>
      <div className="detail-person">
        <div className="detail-avatar">{initials(sender)}</div>
        <div className="detail-person-meta"><strong>{sender}</strong><span>To: {Array.isArray(item.to) ? item.to.join(", ") : item.to || FROM}</span></div>
        <time>{prettyDate(item.created_at || item.createdAt)}</time>
      </div>
      <div className="detail-message-body">
        {item.html ? (
          <iframe title="Email content" className="email-frame" sandbox="" srcDoc={item.html} />
        ) : <pre className="plain-message">{text || "No message body was returned by the receiving provider."}</pre>}
      </div>
      {item.attachments?.length ? (
        <div className="detail-attachments"><div className="attachment-title"><Paperclip size={15} /> Attachments</div>
          {item.attachments.map((file, index) => <div key={file.id || index} className="attachment-item"><FileText size={16} /><span>{file.filename || file.name || "Attachment"}</span><small>{file.content_type || file.contentType || ""}</small></div>)}
        </div>
      ) : null}
      <div className="detail-footer"><button className="primary-button" onClick={onReply}><ArrowLeft size={16} /> Reply</button><span>From {FROM}</span></div>
    </article>
  );
}

function SettingsPanel({ health, onPasswordChanged }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function updatePassword(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (next.length < 12) { setError("Use at least 12 characters for your new password."); return; }
    if (next !== confirm) { setError("The new password and confirmation do not match."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Password could not be changed.");
      setCurrent(""); setNext(""); setConfirm("");
      setSuccess("Password updated and stored as a secure hash.");
      onPasswordChanged("Your account password has been updated.");
    } catch (err) {
      setError(err.message || "Password could not be changed.");
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    { label: "SMTP2GO sending", active: health?.smtpConfigured, detail: health?.smtpConfigured ? "SMTP credentials detected" : "Add your SMTP2GO SMTP username and password" },
    { label: "Incoming mail", active: health?.resendConfigured, detail: health?.resendConfigured ? "Resend receiving is connected" : "Add a Resend API key and receiving address" },
    { label: "Private storage", active: health?.storageConfigured, detail: health?.storageConfigured ? "Private message storage is connected" : "Connect a private Vercel Blob store" }
  ];

  return (
    <div className="settings-page">
      <section className="settings-section">
        <div className="section-heading"><div><div className="eyebrow">ACCOUNT & CONNECTIVITY</div><h2>Workspace settings</h2><p>Manage the mailbox identity and the services connected to this console.</p></div></div>
        <div className="settings-profile">
          <div className="profile-icon"><AtSign size={22} /></div>
          <div><strong>{FROM}</strong><span>Primary sender identity</span></div>
          <span className="profile-badge"><ShieldCheck size={14} /> Fixed sender</span>
        </div>
        <div className="integration-grid">
          {cards.map((card) => <div className="integration-card" key={card.label}>
            <div className="integration-top"><span className={"status-dot " + (card.active ? "is-online" : "is-warning")} /><span>{card.active ? "Connected" : "Action needed"}</span></div>
            <strong>{card.label}</strong><p>{card.detail}</p>
          </div>)}
        </div>
      </section>

      <section className="settings-section">
        <div className="section-heading"><div><div className="eyebrow">OUTGOING EMAIL</div><h2>SMTP2GO configuration</h2><p>These values are stored in Vercel Environment Variables, never in the repository.</p></div></div>
        <div className="config-table">
          <div><span>SMTP server</span><strong>mail.smtp2go.com</strong></div>
          <div><span>Port</span><strong>2525</strong></div>
          <div><span>Encryption</span><strong>STARTTLS</strong></div>
          <div><span>Sender</span><strong>{FROM}</strong></div>
          <div><span>Credentials</span><strong>SMTP2GO SMTP username + password</strong></div>
        </div>
      </section>

      <section className="settings-section">
        <div className="section-heading"><div><div className="eyebrow">INCOMING EMAIL</div><h2>Connect your inbox</h2><p>Use Resend Receiving without replacing your current Name.com MX records.</p></div></div>
        <ol className="setup-steps">
          <li><span>1</span><div><strong>Create a Resend account</strong><p>Open resend.com, go to Emails → Receiving, and copy your unique receiving address ending in <code>.resend.app</code>.</p></div></li>
          <li><span>2</span><div><strong>Forward your Name.com email to Resend</strong><p>Keep the current Name.com MX records. Set the forward destination for {FROM} to the Resend receiving address you copied.</p></div></li>
          <li><span>3</span><div><strong>Add Vercel environment variables</strong><p>Set <code>RESEND_API_KEY</code> and <code>RESEND_RECEIVE_ADDRESS</code> (the full .resend.app forwarding destination), then redeploy.</p></div></li>
        </ol>
      </section>

      <section className="settings-section security-section">
        <div className="section-heading"><div><div className="eyebrow">SECURITY</div><h2>Change your password</h2><p>Your password is stored as a salted scrypt hash in private Vercel Blob storage.</p></div></div>
        <form className="password-form" onSubmit={updatePassword}>
          <div className="compose-field"><label>Current password</label><input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" /></div>
          <div className="password-grid">
            <div className="compose-field"><label>New password</label><input type="password" value={next} onChange={(e) => setNext(e.target.value)} required autoComplete="new-password" minLength={12} /></div>
            <div className="compose-field"><label>Confirm new password</label><input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" minLength={12} /></div>
          </div>
          {error ? <div className="form-error">{error}</div> : null}
          {success ? <div className="form-success">{success}</div> : null}
          <button className="primary-button" disabled={busy}>{busy ? "Updating…" : "Update password"} <ShieldCheck size={16} /></button>
        </form>
      </section>
    </div>
  );
}
