import { useState, useEffect, useRef } from "react";

const API_BASE = "http://localhost:8000/api";

// ─── API helpers ────────────────────────────────────────────────
async function apiFetch(path, opts = {}, token = null) {
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Request failed");
  return data;
}

// ─── Icons ──────────────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    login: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3",
    logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    exam: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2",
    question: "M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
    result: "M9 19v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2zm0 0V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v10m-6 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z",
    user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    monitor: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2z",
    plus: "M12 5v14M5 12h14",
    edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
    trash: "M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6",
    check: "M20 6L9 17l-5-5",
    clock: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM12 6v6l4 2",
    award: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
    book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z",
    chevronRight: "M9 18l6-6-6-6",
    send: "M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
};

// ─── Styles ─────────────────────────────────────────────────────
const style = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --ink: #0e0e12;
    --ink2: #1a1a24;
    --ink3: #252535;
    --border: rgba(255,255,255,0.07);
    --gold: #c9a84c;
    --gold-light: #e8c97a;
    --cream: #f5f0e8;
    --text: #d4cfc7;
    --text2: #8c8880;
    --success: #4caf7d;
    --danger: #e05c5c;
    --info: #5c9ee0;
    --radius: 12px;
    --shadow: 0 8px 32px rgba(0,0,0,0.4);
  }

  body { background: var(--ink); color: var(--text); font-family: 'DM Sans', sans-serif; min-height: 100vh; }

  .app { display: flex; min-height: 100vh; }

  /* ── Sidebar ── */
  .sidebar {
    width: 240px; min-height: 100vh; background: var(--ink2);
    border-right: 1px solid var(--border); display: flex; flex-direction: column;
    position: fixed; top: 0; left: 0; z-index: 100;
    transition: transform .3s ease;
  }
  .sidebar-logo {
    padding: 28px 20px 20px;
    border-bottom: 1px solid var(--border);
  }
  .sidebar-logo h1 {
    font-family: 'Playfair Display', serif;
    font-size: 1.3rem; color: var(--gold); letter-spacing: .5px;
    line-height: 1.2;
  }
  .sidebar-logo span { font-size: .72rem; color: var(--text2); font-weight: 300; text-transform: uppercase; letter-spacing: 2px; }
  .sidebar-nav { flex: 1; padding: 16px 10px; display: flex; flex-direction: column; gap: 2px; }
  .nav-section { font-size: .65rem; text-transform: uppercase; letter-spacing: 2px; color: var(--text2); padding: 10px 10px 4px; }
  .nav-item {
    display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 8px;
    cursor: pointer; color: var(--text2); font-size: .88rem; font-weight: 400;
    transition: all .2s; border: none; background: none; width: 100%; text-align: left;
  }
  .nav-item:hover { background: rgba(201,168,76,.08); color: var(--gold-light); }
  .nav-item.active { background: rgba(201,168,76,.12); color: var(--gold); font-weight: 500; }
  .sidebar-footer { padding: 16px 10px; border-top: 1px solid var(--border); }

  /* ── Main ── */
  .main { margin-left: 240px; flex: 1; display: flex; flex-direction: column; min-height: 100vh; }
  .topbar {
    height: 64px; background: var(--ink2); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 28px; position: sticky; top: 0; z-index: 50;
  }
  .topbar-title { font-family: 'Playfair Display', serif; font-size: 1.15rem; color: var(--cream); }
  .topbar-right { display: flex; align-items: center; gap: 12px; }
  .badge {
    padding: 3px 10px; border-radius: 20px; font-size: .72rem; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;
  }
  .badge-admin { background: rgba(201,168,76,.15); color: var(--gold); border: 1px solid rgba(201,168,76,.3); }
  .badge-student { background: rgba(92,158,224,.15); color: var(--info); border: 1px solid rgba(92,158,224,.3); }

  .content { flex: 1; padding: 28px; }

  /* ── Cards ── */
  .card {
    background: var(--ink2); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 24px; box-shadow: var(--shadow);
  }
  .card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
  .stat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; margin-bottom: 28px; }
  .stat-card {
    background: var(--ink3); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 20px; display: flex; flex-direction: column; gap: 6px;
  }
  .stat-label { font-size: .72rem; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text2); }
  .stat-value { font-family: 'Playfair Display', serif; font-size: 2rem; color: var(--cream); }
  .stat-icon { color: var(--gold); margin-bottom: 6px; }

  /* ── Exam card ── */
  .exam-card {
    background: var(--ink3); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 20px; display: flex; flex-direction: column; gap: 10px;
    transition: border-color .2s, transform .2s;
    cursor: pointer;
  }
  .exam-card:hover { border-color: rgba(201,168,76,.3); transform: translateY(-2px); }
  .exam-card-title { font-family: 'Playfair Display', serif; font-size: 1.05rem; color: var(--cream); }
  .exam-card-meta { display: flex; gap: 10px; flex-wrap: wrap; }
  .chip {
    font-size: .72rem; padding: 3px 9px; border-radius: 20px; border: 1px solid var(--border);
    color: var(--text2);
  }
  .chip-gold { border-color: rgba(201,168,76,.3); color: var(--gold); background: rgba(201,168,76,.05); }
  .chip-green { border-color: rgba(76,175,125,.3); color: var(--success); background: rgba(76,175,125,.05); }
  .exam-card-actions { display: flex; gap: 8px; margin-top: 4px; }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px;
    border-radius: 8px; border: 1px solid transparent; font-size: .85rem; font-weight: 500;
    cursor: pointer; transition: all .2s; font-family: 'DM Sans', sans-serif;
  }
  .btn-primary { background: var(--gold); color: var(--ink); border-color: var(--gold); }
  .btn-primary:hover { background: var(--gold-light); }
  .btn-outline { background: transparent; color: var(--text); border-color: var(--border); }
  .btn-outline:hover { border-color: var(--gold); color: var(--gold); }
  .btn-danger { background: rgba(224,92,92,.1); color: var(--danger); border-color: rgba(224,92,92,.3); }
  .btn-danger:hover { background: rgba(224,92,92,.2); }
  .btn-ghost { background: transparent; color: var(--text2); border-color: transparent; }
  .btn-ghost:hover { color: var(--text); }
  .btn-sm { padding: 5px 11px; font-size: .78rem; }

  /* ── Forms ── */
  .form-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
  .form-label { font-size: .8rem; text-transform: uppercase; letter-spacing: 1px; color: var(--text2); }
  .form-input {
    background: var(--ink3); border: 1px solid var(--border); border-radius: 8px;
    padding: 10px 14px; color: var(--cream); font-family: 'DM Sans', sans-serif; font-size: .9rem;
    outline: none; transition: border-color .2s; width: 100%;
  }
  .form-input:focus { border-color: var(--gold); }
  .form-input::placeholder { color: var(--text2); }
  select.form-input option { background: var(--ink3); }
  textarea.form-input { resize: vertical; min-height: 80px; }

  /* ── Table ── */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: .88rem; }
  th { padding: 10px 16px; text-align: left; font-size: .7rem; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text2); border-bottom: 1px solid var(--border); }
  td { padding: 12px 16px; border-bottom: 1px solid var(--border); color: var(--text); }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: rgba(255,255,255,.02); }

  /* ── Login ── */
  .auth-page {
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: var(--ink);
    background-image: radial-gradient(ellipse at 20% 50%, rgba(201,168,76,.06) 0%, transparent 60%),
                      radial-gradient(ellipse at 80% 20%, rgba(92,158,224,.04) 0%, transparent 50%);
  }
  .auth-card {
    width: 400px; background: var(--ink2); border: 1px solid var(--border);
    border-radius: 16px; padding: 40px; box-shadow: 0 24px 64px rgba(0,0,0,.5);
  }
  .auth-logo { font-family: 'Playfair Display', serif; font-size: 1.6rem; color: var(--gold); margin-bottom: 4px; }
  .auth-sub { font-size: .8rem; color: var(--text2); margin-bottom: 32px; text-transform: uppercase; letter-spacing: 2px; }
  .auth-tabs { display: flex; gap: 0; margin-bottom: 24px; background: var(--ink3); border-radius: 8px; padding: 3px; }
  .auth-tab { flex: 1; padding: 7px; text-align: center; border-radius: 6px; cursor: pointer; font-size: .85rem; color: var(--text2); transition: all .2s; }
  .auth-tab.active { background: var(--ink2); color: var(--cream); box-shadow: 0 2px 8px rgba(0,0,0,.3); }

  /* ── Modal ── */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,.7); z-index: 200;
    display: flex; align-items: center; justify-content: center; padding: 20px;
    animation: fadeIn .2s ease;
  }
  .modal {
    background: var(--ink2); border: 1px solid var(--border); border-radius: 16px;
    padding: 28px; width: 100%; max-width: 520px; max-height: 85vh; overflow-y: auto;
    animation: slideUp .2s ease;
  }
  .modal-title { font-family: 'Playfair Display', serif; font-size: 1.2rem; color: var(--cream); margin-bottom: 20px; }

  /* ── Quiz view ── */
  .quiz-wrap { max-width: 680px; margin: 0 auto; }
  .quiz-progress { height: 3px; background: var(--ink3); border-radius: 2px; margin-bottom: 28px; overflow: hidden; }
  .quiz-progress-bar { height: 100%; background: linear-gradient(90deg, var(--gold), var(--gold-light)); transition: width .4s ease; }
  .quiz-q-num { font-size: .75rem; text-transform: uppercase; letter-spacing: 2px; color: var(--gold); margin-bottom: 10px; }
  .quiz-question { font-family: 'Playfair Display', serif; font-size: 1.2rem; color: var(--cream); margin-bottom: 22px; line-height: 1.5; }
  .quiz-option {
    display: flex; align-items: center; gap: 14px; padding: 14px 18px;
    border: 1px solid var(--border); border-radius: 10px; cursor: pointer;
    transition: all .2s; margin-bottom: 10px; background: var(--ink3);
  }
  .quiz-option:hover { border-color: rgba(201,168,76,.3); background: rgba(201,168,76,.04); }
  .quiz-option.selected { border-color: var(--gold); background: rgba(201,168,76,.08); color: var(--cream); }
  .quiz-option-letter {
    width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center; font-size: .8rem;
    flex-shrink: 0; color: var(--text2); transition: all .2s;
  }
  .quiz-option.selected .quiz-option-letter { background: var(--gold); border-color: var(--gold); color: var(--ink); font-weight: 600; }

  /* ── Toast ── */
  .toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 999; display: flex; flex-direction: column; gap: 10px; }
  .toast {
    padding: 12px 18px; border-radius: 10px; font-size: .85rem; min-width: 240px;
    display: flex; align-items: center; gap: 10px; animation: slideUp .3s ease;
    box-shadow: 0 8px 24px rgba(0,0,0,.4);
  }
  .toast-success { background: #1a2e23; border: 1px solid rgba(76,175,125,.3); color: var(--success); }
  .toast-error { background: #2e1a1a; border: 1px solid rgba(224,92,92,.3); color: var(--danger); }
  .toast-info { background: #1a2230; border: 1px solid rgba(92,158,224,.3); color: var(--info); }

  /* ── Score circle ── */
  .score-circle {
    width: 100px; height: 100px; border-radius: 50%;
    border: 3px solid var(--gold); display: flex; flex-direction: column;
    align-items: center; justify-content: center; margin: 0 auto 16px;
    background: radial-gradient(circle, rgba(201,168,76,.08), transparent);
  }
  .score-pct { font-family: 'Playfair Display', serif; font-size: 1.5rem; color: var(--gold); line-height: 1; }
  .score-label { font-size: .65rem; text-transform: uppercase; letter-spacing: 1px; color: var(--text2); }

  /* ── Empty state ── */
  .empty { text-align: center; padding: 48px 20px; color: var(--text2); }
  .empty svg { margin-bottom: 14px; opacity: .4; }
  .empty p { font-size: .9rem; }

  /* ── Section header ── */
  .section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
  .section-title { font-family: 'Playfair Display', serif; font-size: 1.3rem; color: var(--cream); }

  /* ── Divider ── */
  .divider { height: 1px; background: var(--border); margin: 20px 0; }

  /* ── Score result bar ── */
  .result-bar { height: 8px; background: var(--ink3); border-radius: 4px; overflow: hidden; }
  .result-bar-fill { height: 100%; border-radius: 4px; background: linear-gradient(90deg, var(--gold), var(--gold-light)); transition: width .8s ease; }

  @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
  @keyframes slideUp { from { opacity:0; transform: translateY(12px) } to { opacity:1; transform:translateY(0) } }

  .loader {
    width: 20px; height: 20px; border: 2px solid var(--border);
    border-top-color: var(--gold); border-radius: 50%; animation: spin .7s linear infinite; display: inline-block;
  }
  @keyframes spin { to { transform: rotate(360deg) } }

  .page-enter { animation: slideUp .25s ease; }

  .error-msg { color: var(--danger); font-size: .82rem; margin-top: 6px; }
`;

// ─── Toast ──────────────────────────────────────────────────────
let toastFn = null;
function Toast({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.type === "success" ? "✓" : t.type === "error" ? "✕" : "ℹ"} {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── Modal ──────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div className="modal-title">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ fontSize: "1.2rem", padding: "4px 10px" }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Auth Page ──────────────────────────────────────────────────
function AuthPage({ onLogin }) {
  const [tab, setTab] = useState("login");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "student" });

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleLogin() {
    setErr(""); setLoading(true);
    try {
      const fd = new FormData();
      fd.append("username", form.username); fd.append("password", form.password);
      const res = await fetch(`${API_BASE}/auth/login`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Login failed");
      onLogin(data.access_token);
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  }

  async function handleRegister() {
    setErr(""); setLoading(true);
    try {
      await apiFetch("/auth/register", { method: "POST", body: JSON.stringify({ username: form.username, email: form.email, password: form.password, role: form.role }) });
      setTab("login");
      toastFn?.("Registered! Please login.", "success");
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">ExamVault</div>
        <div className="auth-sub">Online Examination System</div>
        <div className="auth-tabs">
          {["login", "register"].map(t => (
            <div key={t} className={`auth-tab ${tab === t ? "active" : ""}`} onClick={() => { setTab(t); setErr(""); }}>
              {t === "login" ? "Sign In" : "Register"}
            </div>
          ))}
        </div>
        <div className="form-group">
          <label className="form-label">Username</label>
          <input className="form-input" placeholder="Enter username" value={form.username} onChange={set("username")} />
        </div>
        {tab === "register" && <>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="your@email.com" value={form.email} onChange={set("email")} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input" value={form.role} onChange={set("role")}>
              <option value="student">Student</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </>}
        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-input" type="password" placeholder="••••••••" value={form.password} onChange={set("password")}
            onKeyDown={e => e.key === "Enter" && (tab === "login" ? handleLogin() : handleRegister())} />
        </div>
        {err && <div className="error-msg">{err}</div>}
        <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
          onClick={tab === "login" ? handleLogin : handleRegister} disabled={loading}>
          {loading ? <span className="loader" /> : tab === "login" ? <><Icon name="login" size={16} /> Sign In</> : "Create Account"}
        </button>
      </div>
    </div>
  );
}

// ─── Dashboard ──────────────────────────────────────────────────
function Dashboard({ token, role }) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    Promise.all([
      apiFetch("/exams/", {}, token),
      role === "admin" ? apiFetch("/results/", {}, token) : apiFetch("/results/my", {}, token),
    ]).then(([exams, results]) => setStats({ exams: exams.length, results: results.length })).catch(() => {});
  }, []);
  return (
    <div className="page-enter">
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon"><Icon name="book" size={22} /></div>
          <div className="stat-label">Total Exams</div>
          <div className="stat-value">{stats ? stats.exams : "—"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Icon name="result" size={22} /></div>
          <div className="stat-label">{role === "admin" ? "All Results" : "My Results"}</div>
          <div className="stat-value">{stats ? stats.results : "—"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Icon name="award" size={22} /></div>
          <div className="stat-label">Role</div>
          <div className="stat-value" style={{ fontSize: "1.2rem", textTransform: "capitalize" }}>{role}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(201,168,76,.12)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gold)" }}>
            <Icon name="award" size={20} />
          </div>
          <div>
            <div style={{ color: "var(--cream)", fontFamily: "'Playfair Display', serif", fontSize: "1rem" }}>Welcome to ExamVault</div>
            <div style={{ color: "var(--text2)", fontSize: ".82rem" }}>Your examination platform</div>
          </div>
        </div>
        <p style={{ color: "var(--text2)", fontSize: ".88rem", lineHeight: 1.7 }}>
          {role === "admin"
            ? "As an admin, you can create and manage exams, questions, view all student results, and monitor system activity."
            : "Browse available exams, take tests, and view your results and performance history."}
        </p>
      </div>
    </div>
  );
}

// ─── Exams ──────────────────────────────────────────────────────
function ExamsPage({ token, role, onTakeExam }) {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | "create" | "edit"
  const [editExam, setEditExam] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", duration_minutes: 30, passing_score: 60 });

  const load = () => { setLoading(true); apiFetch("/exams/", {}, token).then(d => { setExams(d); setLoading(false); }).catch(() => setLoading(false)); };
  useEffect(load, []);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit() {
    try {
      if (modal === "create") await apiFetch("/exams/", { method: "POST", body: JSON.stringify({ ...form, duration_minutes: +form.duration_minutes, passing_score: +form.passing_score }) }, token);
      else await apiFetch(`/exams/${editExam.id}`, { method: "PUT", body: JSON.stringify({ ...form, duration_minutes: +form.duration_minutes, passing_score: +form.passing_score }) }, token);
      toastFn?.(modal === "create" ? "Exam created!" : "Exam updated!", "success");
      setModal(null); load();
    } catch (e) { toastFn?.(e.message, "error"); }
  }

  async function del(id) {
    if (!confirm("Delete this exam?")) return;
    try { await apiFetch(`/exams/${id}`, { method: "DELETE" }, token); toastFn?.("Deleted.", "success"); load(); }
    catch (e) { toastFn?.(e.message, "error"); }
  }

  return (
    <div className="page-enter">
      <div className="section-header">
        <div className="section-title">Exams</div>
        {role === "admin" && <button className="btn btn-primary" onClick={() => { setForm({ title: "", description: "", duration_minutes: 30, passing_score: 60 }); setModal("create"); }}><Icon name="plus" size={16} /> New Exam</button>}
      </div>
      {loading ? <div style={{ textAlign: "center", padding: 40 }}><span className="loader" /></div>
        : exams.length === 0 ? <div className="empty"><Icon name="book" size={40} /><p>No exams available.</p></div>
          : <div className="card-grid">
            {exams.map(e => (
              <div className="exam-card" key={e.id} onClick={() => role === "student" && onTakeExam(e)}>
                <div className="exam-card-title">{e.title}</div>
                {e.description && <div style={{ color: "var(--text2)", fontSize: ".82rem" }}>{e.description}</div>}
                <div className="exam-card-meta">
                  <span className="chip"><Icon name="clock" size={11} style={{ verticalAlign: "middle" }} /> {e.duration_minutes} min</span>
                  <span className="chip chip-gold">Pass: {e.passing_score}%</span>
                  {e.is_active && <span className="chip chip-green">Active</span>}
                </div>
                {role === "admin" && (
                  <div className="exam-card-actions" onClick={ev => ev.stopPropagation()}>
                    <button className="btn btn-outline btn-sm" onClick={() => { setEditExam(e); setForm({ title: e.title, description: e.description || "", duration_minutes: e.duration_minutes, passing_score: e.passing_score }); setModal("edit"); }}>
                      <Icon name="edit" size={13} /> Edit
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => del(e.id)}><Icon name="trash" size={13} /> Delete</button>
                  </div>
                )}
              </div>
            ))}
          </div>}

      {modal && <Modal title={modal === "create" ? "Create Exam" : "Edit Exam"} onClose={() => setModal(null)}>
        {["title", "description"].map(k => (
          <div className="form-group" key={k}>
            <label className="form-label">{k}</label>
            <input className="form-input" value={form[k]} onChange={set(k)} />
          </div>
        ))}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Duration (min)</label>
            <input className="form-input" type="number" value={form.duration_minutes} onChange={set("duration_minutes")} />
          </div>
          <div className="form-group">
            <label className="form-label">Passing Score (%)</label>
            <input className="form-input" type="number" value={form.passing_score} onChange={set("passing_score")} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}><Icon name="check" size={14} /> Save</button>
        </div>
      </Modal>}
    </div>
  );
}

// ─── Questions ──────────────────────────────────────────────────
function QuestionsPage({ token }) {
  const [exams, setExams] = useState([]);
  const [sel, setSel] = useState(null);
  const [qs, setQs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [editQ, setEditQ] = useState(null);
  const [form, setForm] = useState({ question_text: "", option_a: "", option_b: "", option_c: "", option_d: "", correct_answer: "a", points: 1 });

  useEffect(() => { apiFetch("/exams/", {}, token).then(setExams); }, []);

  const loadQs = id => {
    setLoading(true);
    apiFetch(`/questions/exam/${id}/admin`, {}, token).then(d => { setQs(d); setLoading(false); }).catch(() => setLoading(false));
  };

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit() {
    try {
      const payload = { ...form, points: +form.points, exam_id: sel };
      if (modal === "create") await apiFetch("/questions/", { method: "POST", body: JSON.stringify(payload) }, token);
      else await apiFetch(`/questions/${editQ.id}`, { method: "PUT", body: JSON.stringify(payload) }, token);
      toastFn?.("Saved!", "success"); setModal(null); loadQs(sel);
    } catch (e) { toastFn?.(e.message, "error"); }
  }

  async function del(id) {
    if (!confirm("Delete?")) return;
    try { await apiFetch(`/questions/${id}`, { method: "DELETE" }, token); toastFn?.("Deleted.", "success"); loadQs(sel); }
    catch (e) { toastFn?.(e.message, "error"); }
  }

  return (
    <div className="page-enter">
      <div className="section-header">
        <div className="section-title">Questions</div>
        {sel && <button className="btn btn-primary" onClick={() => { setForm({ question_text: "", option_a: "", option_b: "", option_c: "", option_d: "", correct_answer: "a", points: 1 }); setEditQ(null); setModal("create"); }}>
          <Icon name="plus" size={16} /> Add Question
        </button>}
      </div>
      <div className="form-group" style={{ maxWidth: 320, marginBottom: 20 }}>
        <label className="form-label">Select Exam</label>
        <select className="form-input" value={sel || ""} onChange={e => { setSel(+e.target.value); loadQs(+e.target.value); }}>
          <option value="">— Choose exam —</option>
          {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
      </div>
      {loading ? <div style={{ textAlign: "center", padding: 40 }}><span className="loader" /></div>
        : sel && qs.length === 0 ? <div className="empty"><Icon name="question" size={40} /><p>No questions yet.</p></div>
          : qs.map((q, i) => (
            <div className="card" key={q.id} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ color: "var(--gold)", fontSize: ".78rem", textTransform: "uppercase", letterSpacing: "1px" }}>Q{i + 1} · {q.points} pts</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => { setEditQ(q); setForm({ question_text: q.question_text, option_a: q.option_a, option_b: q.option_b, option_c: q.option_c, option_d: q.option_d, correct_answer: q.correct_answer, points: q.points }); setModal("edit"); }}><Icon name="edit" size={13} /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => del(q.id)}><Icon name="trash" size={13} /></button>
                </div>
              </div>
              <div style={{ color: "var(--cream)", marginBottom: 12 }}>{q.question_text}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {["a", "b", "c", "d"].map(opt => (
                  <div key={opt} style={{ padding: "8px 12px", borderRadius: 8, background: q.correct_answer === opt ? "rgba(76,175,125,.1)" : "var(--ink3)", border: `1px solid ${q.correct_answer === opt ? "rgba(76,175,125,.3)" : "var(--border)"}`, fontSize: ".85rem", color: q.correct_answer === opt ? "var(--success)" : "var(--text)" }}>
                    <strong>{opt.toUpperCase()}.</strong> {q[`option_${opt}`]}
                  </div>
                ))}
              </div>
            </div>
          ))}

      {modal && <Modal title={modal === "create" ? "Add Question" : "Edit Question"} onClose={() => setModal(null)}>
        <div className="form-group">
          <label className="form-label">Question Text</label>
          <textarea className="form-input" value={form.question_text} onChange={set("question_text")} />
        </div>
        {["a", "b", "c", "d"].map(o => (
          <div className="form-group" key={o}>
            <label className="form-label">Option {o.toUpperCase()}</label>
            <input className="form-input" value={form[`option_${o}`]} onChange={set(`option_${o}`)} />
          </div>
        ))}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Correct Answer</label>
            <select className="form-input" value={form.correct_answer} onChange={set("correct_answer")}>
              {["a", "b", "c", "d"].map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Points</label>
            <input className="form-input" type="number" value={form.points} onChange={set("points")} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}><Icon name="check" size={14} /> Save</button>
        </div>
      </Modal>}
    </div>
  );
}

// ─── Take Exam (Quiz View) ───────────────────────────────────────
function TakeExam({ token, exam, onDone }) {
  const [qs, setQs] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { apiFetch(`/questions/exam/${exam.id}`, {}, token).then(d => { setQs(d); setLoading(false); }); }, []);

  async function submit() {
    const payload = { exam_id: exam.id, answers: Object.entries(answers).map(([qid, ans]) => ({ question_id: +qid, selected_answer: ans })) };
    try {
      const r = await apiFetch("/answers/submit", { method: "POST", body: JSON.stringify(payload) }, token);
      setResult(r); setSubmitted(true);
    } catch (e) { toastFn?.(e.message, "error"); }
  }

  if (loading) return <div style={{ textAlign: "center", padding: 80 }}><span className="loader" /></div>;

  if (submitted && result) {
    const pct = Math.round(result.percentage ?? (result.score / result.total_points * 100));
    const passed = result.passed ?? pct >= (exam.passing_score || 60);
    return (
      <div className="page-enter quiz-wrap" style={{ textAlign: "center" }}>
        <div className="score-circle" style={{ borderColor: passed ? "var(--success)" : "var(--danger)" }}>
          <div className="score-pct" style={{ color: passed ? "var(--success)" : "var(--danger)" }}>{pct}%</div>
          <div className="score-label">Score</div>
        </div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", color: "var(--cream)", marginBottom: 6 }}>
          {passed ? "Excellent Work!" : "Keep Trying!"}
        </div>
        <div style={{ color: "var(--text2)", marginBottom: 24 }}>
          You scored {result.score ?? "—"} / {result.total_points ?? "—"} points
        </div>
        <div className="result-bar" style={{ maxWidth: 300, margin: "0 auto 28px" }}>
          <div className="result-bar-fill" style={{ width: `${pct}%`, background: passed ? "linear-gradient(90deg, var(--success), #7dd4a8)" : "linear-gradient(90deg, var(--danger), #e89090)" }} />
        </div>
        <button className="btn btn-primary" onClick={onDone}>Back to Exams</button>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  const progress = qs.length ? (answered / qs.length) * 100 : 0;

  return (
    <div className="page-enter quiz-wrap">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.1rem", color: "var(--cream)" }}>{exam.title}</div>
        <span className="chip">{answered}/{qs.length} answered</span>
      </div>
      <div className="quiz-progress"><div className="quiz-progress-bar" style={{ width: `${progress}%` }} /></div>
      {qs.map((q, i) => (
        <div className="card" key={q.id} style={{ marginBottom: 16 }}>
          <div className="quiz-q-num">Question {i + 1} of {qs.length}</div>
          <div className="quiz-question">{q.question_text}</div>
          {["a", "b", "c", "d"].map((opt, oi) => (
            <div key={opt} className={`quiz-option ${answers[q.id] === opt ? "selected" : ""}`} onClick={() => setAnswers(a => ({ ...a, [q.id]: opt }))}>
              <div className="quiz-option-letter">{String.fromCharCode(65 + oi)}</div>
              <span>{q[`option_${opt}`]}</span>
            </div>
          ))}
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn-outline" onClick={onDone}>Cancel</button>
        <button className="btn btn-primary" onClick={submit} disabled={answered === 0}>
          <Icon name="send" size={15} /> Submit Exam
        </button>
      </div>
    </div>
  );
}

// ─── Results ────────────────────────────────────────────────────
function ResultsPage({ token, role }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint = role === "admin" ? "/results/" : "/results/my";
    apiFetch(endpoint, {}, token).then(d => { setResults(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: 60 }}><span className="loader" /></div>;

  return (
    <div className="page-enter">
      <div className="section-title" style={{ marginBottom: 20 }}>Results</div>
      {results.length === 0 ? <div className="empty"><Icon name="result" size={40} /><p>No results yet.</p></div>
        : <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr>
                {role === "admin" && <th>Student</th>}
                <th>Exam</th><th>Score</th><th>Percentage</th><th>Status</th><th>Date</th>
              </tr></thead>
              <tbody>{results.map(r => {
                const pct = r.percentage ?? Math.round((r.score / r.total_points) * 100);
                const passed = r.passed ?? pct >= 60;
                return (
                  <tr key={r.id}>
                    {role === "admin" && <td>{r.student_id ?? "—"}</td>}
                    <td style={{ color: "var(--cream)" }}>{r.exam_title ?? r.exam_id}</td>
                    <td>{r.score} / {r.total_points}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="result-bar" style={{ width: 80 }}><div className="result-bar-fill" style={{ width: `${pct}%` }} /></div>
                        <span>{pct}%</span>
                      </div>
                    </td>
                    <td><span className={`chip ${passed ? "chip-green" : ""}`} style={!passed ? { borderColor: "rgba(224,92,92,.3)", color: "var(--danger)" } : {}}>
                      {passed ? "Passed" : "Failed"}
                    </span></td>
                    <td style={{ color: "var(--text2)", fontSize: ".82rem" }}>{r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : "—"}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        </div>}
    </div>
  );
}

// ─── Monitoring ─────────────────────────────────────────────────
function MonitoringPage({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch("/monitoring/dashboard", {}, token).then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false)); }, []);

  if (loading) return <div style={{ textAlign: "center", padding: 60 }}><span className="loader" /></div>;
  if (!data) return <div className="empty"><p>Could not load monitoring data.</p></div>;

  return (
    <div className="page-enter">
      <div className="section-title" style={{ marginBottom: 20 }}>Monitoring Dashboard</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16, marginBottom: 24 }}>
        <div className="card">
          <div style={{ color: "var(--gold)", fontSize: ".72rem", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: 14 }}>System Health</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: data.health?.status === "healthy" ? "var(--success)" : "var(--danger)" }} />
            <span style={{ color: "var(--cream)" }}>{data.health?.status ?? "—"}</span>
          </div>
          {data.health?.started_at && <div style={{ color: "var(--text2)", fontSize: ".8rem", marginTop: 6 }}>Started: {new Date(data.health.started_at).toLocaleString()}</div>}
        </div>
      </div>
      {data.top_endpoints?.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ color: "var(--gold)", fontSize: ".72rem", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: 14 }}>Top Endpoints</div>
          <div className="table-wrap">
            <table><thead><tr><th>Endpoint</th><th>Hits</th></tr></thead>
              <tbody>{data.top_endpoints.map((ep, i) => <tr key={i}><td style={{ color: "var(--cream)" }}>{ep.endpoint}</td><td>{ep.count}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
      {data.recent_errors?.length > 0 && (
        <div className="card">
          <div style={{ color: "var(--danger)", fontSize: ".72rem", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: 14 }}>Recent Errors</div>
          {data.recent_errors.map((e, i) => (
            <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: ".83rem" }}>
              <span style={{ color: "var(--danger)" }}>{e.status_code}</span> · <span style={{ color: "var(--text)" }}>{e.path}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Users ──────────────────────────────────────────────────────
function UsersPage({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => apiFetch("/users/", {}, token).then(d => { setUsers(d); setLoading(false); }).catch(() => setLoading(false));
  useEffect(load, []);
  async function del(id) {
    if (!confirm("Delete user?")) return;
    try { await apiFetch(`/users/${id}`, { method: "DELETE" }, token); toastFn?.("Deleted.", "success"); load(); }
    catch (e) { toastFn?.(e.message, "error"); }
  }
  if (loading) return <div style={{ textAlign: "center", padding: 60 }}><span className="loader" /></div>;
  return (
    <div className="page-enter">
      <div className="section-title" style={{ marginBottom: 20 }}>Users</div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th></th></tr></thead>
            <tbody>{users.map(u => (
              <tr key={u.id}>
                <td style={{ color: "var(--text2)" }}>{u.id}</td>
                <td style={{ color: "var(--cream)" }}>{u.username}</td>
                <td>{u.email}</td>
                <td><span className={`badge ${u.role === "admin" ? "badge-admin" : "badge-student"}`}>{u.role}</span></td>
                <td><button className="btn btn-danger btn-sm" onClick={() => del(u.id)}><Icon name="trash" size={13} /></button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────
export default function App() {
  const [token, setToken] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [takeExam, setTakeExam] = useState(null);
  const [toasts, setToasts] = useState([]);

  toastFn = (msg, type = "info") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  };

  async function handleLogin(tok) {
    setToken(tok);
    // Decode role from JWT payload
    try {
      const payload = JSON.parse(atob(tok.split(".")[1]));
      setUserInfo({ role: payload.role || "student", username: payload.sub || "User" });
    } catch { setUserInfo({ role: "student", username: "User" }); }
    setPage("dashboard");
    toastFn?.("Welcome back!", "success");
  }

  if (!token) return (<><style>{style}</style><AuthPage onLogin={handleLogin} /><Toast toasts={toasts} /></>);

  const role = userInfo?.role || "student";
  const username = userInfo?.username || "User";

  const adminNav = [
    { id: "dashboard", label: "Dashboard", icon: "monitor" },
    { id: "exams", label: "Exams", icon: "book" },
    { id: "questions", label: "Questions", icon: "question" },
    { id: "results", label: "Results", icon: "result" },
    { id: "users", label: "Users", icon: "user" },
    { id: "monitoring", label: "Monitoring", icon: "monitor" },
  ];
  const studentNav = [
    { id: "dashboard", label: "Dashboard", icon: "monitor" },
    { id: "exams", label: "Take Exam", icon: "book" },
    { id: "results", label: "My Results", icon: "result" },
  ];
  const nav = role === "admin" ? adminNav : studentNav;
  const pageTitle = nav.find(n => n.id === page)?.label || "ExamVault";

  return (
    <>
      <style>{style}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <h1>ExamVault</h1>
            <span>Examination System</span>
          </div>
          <nav className="sidebar-nav">
            <div className="nav-section">Navigation</div>
            {nav.map(n => (
              <button key={n.id} className={`nav-item ${page === n.id && !takeExam ? "active" : ""}`} onClick={() => { setPage(n.id); setTakeExam(null); }}>
                <Icon name={n.icon} size={17} /> {n.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: "rgba(201,168,76,.12)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gold)", flexShrink: 0 }}>
                <Icon name="user" size={16} />
              </div>
              <div>
                <div style={{ color: "var(--cream)", fontSize: ".85rem" }}>{username}</div>
                <span className={`badge ${role === "admin" ? "badge-admin" : "badge-student"}`}>{role}</span>
              </div>
            </div>
            <button className="nav-item" style={{ color: "var(--danger)" }} onClick={() => { setToken(null); setUserInfo(null); }}>
              <Icon name="logout" size={16} /> Sign Out
            </button>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div className="topbar-title">{takeExam ? takeExam.title : pageTitle}</div>
            <div className="topbar-right">
              {takeExam && <button className="btn btn-outline btn-sm" onClick={() => setTakeExam(null)}>← Back</button>}
            </div>
          </header>
          <div className="content">
            {takeExam
              ? <TakeExam token={token} exam={takeExam} onDone={() => setTakeExam(null)} />
              : page === "dashboard" ? <Dashboard token={token} role={role} />
              : page === "exams" ? <ExamsPage token={token} role={role} onTakeExam={e => { setTakeExam(e); }} />
              : page === "questions" && role === "admin" ? <QuestionsPage token={token} />
              : page === "results" ? <ResultsPage token={token} role={role} />
              : page === "users" && role === "admin" ? <UsersPage token={token} />
              : page === "monitoring" && role === "admin" ? <MonitoringPage token={token} />
              : <div className="empty"><p>Page not found.</p></div>}
          </div>
        </main>
      </div>
      <Toast toasts={toasts} />
    </>
  );
}
