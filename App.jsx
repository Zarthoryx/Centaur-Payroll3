import { useState, useMemo, useEffect } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────

const HOLIDAY_TYPES = {
  public:   { label: "Public Holiday",   color: "#e05c5c", bg: "#fdf0f0" },
  annual:   { label: "Annual Leave",     color: "#5c8de0", bg: "#f0f4fd" },
  sick:     { label: "Sick Leave",       color: "#e0a05c", bg: "#fdf6f0" },
  wfh:      { label: "Work From Home",   color: "#5cbb7f", bg: "#f0fdf5" },
  training: { label: "Training",         color: "#a05ce0", bg: "#f7f0fd" },
};

const BASE_TEAM = [
  { id: 1, name: "Carl H.",   role: "Line Manager", avatar: "CH", dept: "Management",  isYou: true },
  { id: 2, name: "Steven G.", role: "Senior Dev",   avatar: "SG", dept: "Engineering" },
  { id: 3, name: "Brecht S.", role: "Developer",    avatar: "BS", dept: "Engineering" },
  { id: 4, name: "James P.",  role: "Senior Dev",   avatar: "JP", dept: "Engineering" },
  { id: 5, name: "Anika P.",  role: "Developer",    avatar: "AP", dept: "Engineering" },
  { id: 6, name: "Lucia R.",  role: "QA Lead",      avatar: "LR", dept: "QA" },
  { id: 7, name: "Omar H.",   role: "DevOps",       avatar: "OH", dept: "Engineering" },
];

const BASE_HOLIDAYS = [
  { id: "ph1", memberId: null, type: "public", title: "New Year's Day",  date: "2025-01-01", endDate: "2025-01-01" },
  { id: "ph2", memberId: null, type: "public", title: "Good Friday",     date: "2025-04-18", endDate: "2025-04-18" },
  { id: "ph3", memberId: null, type: "public", title: "Easter Monday",   date: "2025-04-21", endDate: "2025-04-21" },
  { id: "ph4", memberId: null, type: "public", title: "Labour Day",      date: "2025-05-05", endDate: "2025-05-05" },
  { id: "ph5", memberId: null, type: "public", title: "Christmas Day",   date: "2025-12-25", endDate: "2025-12-25" },
  { id: "ph6", memberId: null, type: "public", title: "Boxing Day",      date: "2025-12-26", endDate: "2025-12-26" },
  { id: "h7",  memberId: 2,   type: "annual",   title: "Annual Leave",   date: "2025-03-17", endDate: "2025-03-21" },
  { id: "h8",  memberId: 3,   type: "sick",     title: "Sick Leave",     date: "2025-02-03", endDate: "2025-02-04" },
  { id: "h9",  memberId: 4,   type: "wfh",      title: "Work From Home", date: "2025-01-13", endDate: "2025-01-17" },
  { id: "h10", memberId: 5,   type: "training", title: "QA Training",    date: "2025-04-07", endDate: "2025-04-09" },
  { id: "h11", memberId: 7,   type: "annual",   title: "Annual Leave",   date: "2025-06-02", endDate: "2025-06-06" },
  { id: "h12", memberId: 6,   type: "annual",   title: "Summer Holiday", date: "2025-07-14", endDate: "2025-07-25" },
];

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS_SHORT = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const STORAGE_KEY = "timeflow-bookings-v1";

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function dateRange(start, end) {
  const dates = [], d = new Date(start), e = new Date(end);
  while (d <= e) { dates.push(d.toISOString().slice(0,10)); d.setDate(d.getDate()+1); }
  return dates;
}
function getDaysInMonth(y, m) { return new Date(y, m+1, 0).getDate(); }
function getFirstDayOfMonth(y, m) { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d-1; }
function uid() { return "b" + Math.random().toString(36).slice(2,10); }

function loadBookings() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function saveBookings(b) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(b)); } catch {}
}

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────

const Badge = ({ type }) => {
  const t = HOLIDAY_TYPES[type];
  return <span style={{ background: t.bg, color: t.color, border: `1px solid ${t.color}33`, padding: "2px 9px", borderRadius: 20, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{t.label}</span>;
};

const Avatar = ({ member, size = 36 }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%",
    background: `hsl(${member.id * 57 + 160}, 55%, 52%)`,
    color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: size * 0.36, fontWeight: 700, flexShrink: 0, fontFamily: "monospace",
    border: member.isYou ? "2.5px solid #6d28d9" : "none",
    boxSizing: "border-box"
  }}>{member.avatar}</div>
);

const navBtn = { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "6px 13px", cursor: "pointer", fontSize: 18, color: "#64748b", fontWeight: 700, lineHeight: 1 };
const bookBtn = { background: "linear-gradient(135deg,#6d28d9,#4f46e5)", color: "#fff", border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 13, boxShadow: "0 4px 14px rgba(109,40,217,0.3)" };
const pill = (active, color, bg) => ({ background: active ? color : "#fff", color: active ? "#fff" : color, border: `1.5px solid ${color}55`, borderRadius: 20, padding: "6px 14px", cursor: "pointer", fontSize: 12, fontWeight: 600, transition: "all 0.15s" });
const pillCount = { opacity: 0.75, fontWeight: 400 };
const sH = { margin: "0 0 4px", fontSize: 22, fontWeight: 800, color: "#0f172a", fontFamily: "Georgia,serif" };
const sSub = { margin: "0 0 22px", fontSize: 13, color: "#94a3b8" };
const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", fontSize: 14, color: "#1e293b", outline: "none", boxSizing: "border-box", fontFamily: "inherit", background: "#fafbff" };
const formLabel = { display: "block", fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 6 };

// ─── LOGIN SCREEN ─────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }) {
  const [sel, setSel] = useState(null);
  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#0f172a 0%,#1e1b4b 60%,#0f172a 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui,sans-serif" }}>
      <div style={{ background: "rgba(255,255,255,0.04)", border: "1.5px solid rgba(255,255,255,0.1)", borderRadius: 24, padding: "48px 40px", maxWidth: 480, width: "92%", backdropFilter: "blur(20px)" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.25em", color: "#7c3aed", textTransform: "uppercase", fontWeight: 700, marginBottom: 10 }}>TimeFlow</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#fff", fontFamily: "Georgia,serif", marginBottom: 8 }}>Welcome back</div>
          <div style={{ fontSize: 14, color: "#94a3b8" }}>Select your profile to continue</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 28 }}>
          {BASE_TEAM.map(m => (
            <div key={m.id} onClick={() => setSel(m.id)} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 18px", borderRadius: 14, border: `1.5px solid ${sel === m.id ? "#6d28d9" : "rgba(255,255,255,0.08)"}`, background: sel === m.id ? "rgba(109,40,217,0.18)" : "rgba(255,255,255,0.03)", cursor: "pointer", transition: "all 0.15s" }}>
              <Avatar member={m} size={40} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: "#fff", fontSize: 14 }}>
                  {m.name} {m.isYou && <span style={{ fontSize: 10, background: "#6d28d9", color: "#fff", borderRadius: 8, padding: "1px 7px", marginLeft: 6 }}>YOU</span>}
                </div>
                <div style={{ fontSize: 12, color: "#64748b" }}>{m.role} · {m.dept}</div>
              </div>
              {sel === m.id && <div style={{ color: "#7c3aed", fontSize: 20 }}>✓</div>}
            </div>
          ))}
        </div>
        <button disabled={!sel} onClick={() => onLogin(BASE_TEAM.find(m => m.id === sel))} style={{ width: "100%", padding: "14px", borderRadius: 14, border: "none", background: sel ? "linear-gradient(135deg,#6d28d9,#4f46e5)" : "#1e293b", color: sel ? "#fff" : "#475569", fontWeight: 700, fontSize: 15, cursor: sel ? "pointer" : "not-allowed", boxShadow: sel ? "0 4px 20px rgba(109,40,217,0.4)" : "none", transition: "all 0.2s" }}>
          {sel ? `Continue as ${BASE_TEAM.find(m => m.id === sel)?.name}` : "Select a profile to continue"}
        </button>
      </div>
    </div>
  );
}

// ─── BOOK MODAL ───────────────────────────────────────────────────────────────

function BookModal({ currentUser, allHolidays, onSave, onClose }) {
  const [type, setType] = useState("annual");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");

  const duration = startDate && endDate && endDate >= startDate ? dateRange(startDate, endDate).length : 0;

  const handleSave = () => {
    setError("");
    if (!startDate || !endDate) { setError("Please select start and end dates."); return; }
    if (endDate < startDate) { setError("End date must be on or after start date."); return; }
    if (!title.trim()) { setError("Please enter a title."); return; }
    const newDates = dateRange(startDate, endDate);
    for (const h of allHolidays.filter(h => h.memberId === currentUser.id)) {
      if (newDates.some(d => dateRange(h.date, h.endDate).includes(d))) {
        setError("This overlaps with an existing booking. Please adjust the dates."); return;
      }
    }
    onSave({ id: uid(), memberId: currentUser.id, type, title: title.trim(), date: startDate, endDate });
    onClose();
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(5px)" }}>
      <div style={{ background: "#fff", borderRadius: 22, padding: 38, maxWidth: 460, width: "92%", boxShadow: "0 30px 90px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 800, color: "#0f172a", fontFamily: "Georgia,serif" }}>Book Leave</div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>Booking as <strong style={{ color: "#6d28d9" }}>{currentUser.name}</strong></div>
          </div>
          <button onClick={onClose} style={{ background: "#f1f5f9", border: "none", borderRadius: 10, width: 34, height: 34, cursor: "pointer", fontSize: 20, color: "#64748b", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={formLabel}>Leave Type</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {Object.entries(HOLIDAY_TYPES).filter(([k]) => k !== "public").map(([k, v]) => (
              <button key={k} onClick={() => setType(k)} style={{ ...pill(type === k, v.color, v.bg), padding: "6px 12px" }}>{v.label}</button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={formLabel}>Title / Description</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder={HOLIDAY_TYPES[type].label} style={inputStyle} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 18 }}>
          <div>
            <label style={formLabel}>Start Date</label>
            <input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); if (!endDate) setEndDate(e.target.value); }} style={inputStyle} />
          </div>
          <div>
            <label style={formLabel}>End Date</label>
            <input type="date" value={endDate} min={startDate} onChange={e => setEndDate(e.target.value)} style={inputStyle} />
          </div>
        </div>

        {duration > 0 && (
          <div style={{ background: "#f0f4fd", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#3b5ea6", fontWeight: 600 }}>
            📅 {duration} day{duration !== 1 ? "s" : ""} selected{duration > 5 ? ` · approx. ${Math.round(duration/5)} working week${Math.round(duration/5)>1?"s":""}` : ""}
          </div>
        )}

        {error && <div style={{ background: "#fdf0f0", border: "1px solid #e05c5c55", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#c0392b" }}>⚠ {error}</div>}

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "12px", borderRadius: 12, border: "1.5px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>Cancel</button>
          <button onClick={handleSave} style={{ flex: 2, padding: "12px", borderRadius: 12, border: "none", background: "linear-gradient(135deg,#6d28d9,#4f46e5)", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 14, boxShadow: "0 4px 14px rgba(109,40,217,0.35)" }}>Confirm Booking</button>
        </div>
      </div>
    </div>
  );
}

// ─── MY BOOKINGS ──────────────────────────────────────────────────────────────

function MyBookings({ currentUser, allHolidays, onBook, onDelete }) {
  const today = new Date().toISOString().slice(0,10);
  const mine = allHolidays.filter(h => h.memberId === currentUser.id && !String(h.id).startsWith("ph")).sort((a,b) => a.date.localeCompare(b.date));
  const upcoming = mine.filter(h => h.endDate >= today);
  const past = mine.filter(h => h.endDate < today);

  const Section = ({ title, items }) => items.length === 0 ? null : (
    <>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10, marginTop: 20 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map(h => {
          const t = HOLIDAY_TYPES[h.type];
          const dur = dateRange(h.date, h.endDate).length;
          const isPast = h.endDate < today;
          return (
            <div key={h.id} style={{ background: "#fff", borderRadius: 14, border: `1.5px solid ${t.color}44`, padding: "16px 20px", display: "flex", alignItems: "center", gap: 16, opacity: isPast ? 0.55 : 1 }}>
              <div style={{ width: 5, alignSelf: "stretch", borderRadius: 3, background: t.color, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{h.title}</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>{h.date} → {h.endDate} · {dur} day{dur!==1?"s":""}</div>
              </div>
              <Badge type={h.type} />
              {!isPast && <button onClick={() => onDelete(h.id)} style={{ background: "#fdf0f0", border: "none", borderRadius: 8, padding: "6px 14px", color: "#e05c5c", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Cancel</button>}
            </div>
          );
        })}
      </div>
    </>
  );

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <h2 style={sH}>My Bookings</h2>
        <button onClick={onBook} style={bookBtn}>+ Book Leave</button>
      </div>
      <p style={sSub}>Your personal leave history. Cancel upcoming bookings anytime.</p>
      {mine.length === 0 ? (
        <div style={{ background: "#fff", borderRadius: 20, padding: 56, textAlign: "center", border: "1.5px solid #e2e8f0" }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>🏖️</div>
          <div style={{ fontWeight: 800, color: "#1e293b", fontSize: 18, marginBottom: 8 }}>No bookings yet</div>
          <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 24 }}>Use the button below to book your first leave.</div>
          <button onClick={onBook} style={bookBtn}>+ Book Leave</button>
        </div>
      ) : (
        <>
          <Section title="Upcoming" items={upcoming} />
          <Section title="Past" items={past} />
        </>
      )}
    </div>
  );
}

// ─── HOLIDAYS OVERVIEW ────────────────────────────────────────────────────────

function HolidaysOverview({ allHolidays, currentUser, onBook, onDelete }) {
  const [selType, setSelType] = useState("all");
  const filtered = useMemo(() => allHolidays.filter(h => selType === "all" || h.type === selType).sort((a,b) => a.date.localeCompare(b.date)), [selType, allHolidays]);
  const counts = useMemo(() => { const c={}; Object.keys(HOLIDAY_TYPES).forEach(k => c[k]=0); allHolidays.forEach(h => c[h.type]++); return c; }, [allHolidays]);

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <h2 style={sH}>Holiday Overview</h2>
        <button onClick={onBook} style={bookBtn}>+ Book Leave</button>
      </div>
      <p style={sSub}>All leave entries across your organization — filter by type below.</p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 26 }}>
        <button onClick={() => setSelType("all")} style={pill(selType === "all", "#334155", "#f1f5f9")}>All <span style={pillCount}>({allHolidays.length})</span></button>
        {Object.entries(HOLIDAY_TYPES).map(([k, v]) => (
          <button key={k} onClick={() => setSelType(k)} style={pill(selType === k, v.color, v.bg)}>{v.label} <span style={pillCount}>({counts[k]})</span></button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(148px,1fr))", gap: 14, marginBottom: 30 }}>
        {Object.entries(HOLIDAY_TYPES).map(([k, v]) => (
          <div key={k} onClick={() => setSelType(k)} style={{ background: selType === k ? v.color : "#fff", border: `1.5px solid ${selType === k ? v.color : "#e2e8f0"}`, borderRadius: 14, padding: "15px 18px", cursor: "pointer", transition: "all 0.18s", boxShadow: selType === k ? `0 4px 20px ${v.color}44` : "none" }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: selType === k ? "#fff" : v.color, fontFamily: "monospace" }}>{counts[k]}</div>
            <div style={{ fontSize: 12, color: selType === k ? "#ffffffcc" : "#64748b", fontWeight: 600, marginTop: 4 }}>{v.label}</div>
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", borderRadius: 16, border: "1.5px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              {["Type","Title","Team Member","Start","End","Days",""].map((h,i) => (
                <th key={i} style={{ padding: "11px 14px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1.5px solid #e2e8f0" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((h, i) => {
              const member = h.memberId ? BASE_TEAM.find(m => m.id === h.memberId) : null;
              const dur = dateRange(h.date, h.endDate).length;
              const canDel = h.memberId === currentUser.id && !String(h.id).startsWith("ph") && !String(h.id).startsWith("h");
              return (
                <tr key={h.id} style={{ background: i%2===0?"#fff":"#fafafa", borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "11px 14px" }}><Badge type={h.type} /></td>
                  <td style={{ padding: "11px 14px", fontWeight: 600, color: "#1e293b", fontSize: 14 }}>{h.title}</td>
                  <td style={{ padding: "11px 14px" }}>
                    {member ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Avatar member={member} size={26} />
                        <span style={{ fontSize: 13 }}>{member.name}{member.id === currentUser.id ? <span style={{ fontSize: 10, color: "#6d28d9", fontWeight: 700 }}> · You</span> : ""}</span>
                      </div>
                    ) : <span style={{ fontSize: 12, color: "#94a3b8", fontStyle: "italic" }}>Organisation Wide</span>}
                  </td>
                  <td style={{ padding: "11px 14px", fontSize: 12, color: "#475569", fontFamily: "monospace" }}>{h.date}</td>
                  <td style={{ padding: "11px 14px", fontSize: 12, color: "#475569", fontFamily: "monospace" }}>{h.endDate}</td>
                  <td style={{ padding: "11px 14px" }}><span style={{ background: "#f1f5f9", borderRadius: 8, padding: "2px 8px", fontWeight: 600, fontSize: 12 }}>{dur}d</span></td>
                  <td style={{ padding: "11px 14px" }}>
                    {canDel && <button onClick={() => onDelete(h.id)} style={{ background: "#fdf0f0", border: "none", borderRadius: 8, padding: "4px 10px", color: "#e05c5c", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>Cancel</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>No entries for this type.</div>}
      </div>
    </div>
  );
}

// ─── TEAM CALENDAR ────────────────────────────────────────────────────────────

function TeamCalendar({ allHolidays, currentUser, onBook }) {
  const [month, setMonth] = useState(new Date().getMonth());
  const year = 2025;
  const dim = getDaysInMonth(year, month);
  const dayNums = Array.from({ length: dim }, (_, i) => i+1);

  const memberMap = useMemo(() => {
    const map = {};
    BASE_TEAM.forEach(m => { map[m.id] = {}; });
    allHolidays.forEach(h => {
      if (!h.memberId) return;
      dateRange(h.date, h.endDate).forEach(d => { if (map[h.memberId]) map[h.memberId][d] = h.type; });
    });
    return map;
  }, [allHolidays]);

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <div>
          <h2 style={sH}>Team Calendar</h2>
          <p style={sSub}>All absences across your reporting organization.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={onBook} style={{ ...bookBtn, padding: "9px 16px", marginRight: 6 }}>+ Book</button>
          <button onClick={() => setMonth(m => Math.max(0,m-1))} style={navBtn}>‹</button>
          <span style={{ fontWeight: 700, fontSize: 15, color: "#1e293b", minWidth: 128, textAlign: "center" }}>{MONTHS[month]} {year}</span>
          <button onClick={() => setMonth(m => Math.min(11,m+1))} style={navBtn}>›</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 18 }}>
        {Object.entries(HOLIDAY_TYPES).map(([k, v]) => (
          <div key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#64748b" }}>
            <div style={{ width: 12, height: 12, borderRadius: 3, background: v.color }} />{v.label}
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", borderRadius: 16, border: "1.5px solid #e2e8f0", overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              <th style={{ padding: "12px 16px", textAlign: "left", minWidth: 185, borderRight: "1.5px solid #e2e8f0", borderBottom: "1.5px solid #e2e8f0", fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Team Member</th>
              {dayNums.map(d => {
                const ds = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
                const dow = new Date(ds).getDay();
                const isWE = dow===0||dow===6;
                return <th key={d} style={{ padding: "7px 1px", textAlign: "center", minWidth: 30, borderBottom: "1.5px solid #e2e8f0", fontSize: 10, fontWeight: 600, color: isWE?"#cbd5e1":"#94a3b8", background: isWE?"#f8fafc":"transparent" }}>
                  <div>{d}</div><div style={{ fontSize: 8 }}>{DAYS_SHORT[(dow+6)%7]}</div>
                </th>;
              })}
            </tr>
          </thead>
          <tbody>
            {BASE_TEAM.map((member, mi) => (
              <tr key={member.id} style={{ borderBottom: "1px solid #f1f5f9", background: member.id === currentUser.id ? "#faf5ff" : mi%2===0?"#fff":"#fafbff" }}>
                <td style={{ padding: "9px 16px", borderRight: "1.5px solid #e2e8f0" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Avatar member={{ ...member, isYou: member.id === currentUser.id }} size={30} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: member.id===currentUser.id?"#6d28d9":"#1e293b" }}>{member.name}{member.id===currentUser.id?" 👑":""}</div>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>{member.role}</div>
                    </div>
                  </div>
                </td>
                {dayNums.map(d => {
                  const ds = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
                  const type = memberMap[member.id]?.[ds];
                  const dow = new Date(ds).getDay();
                  const isWE = dow===0||dow===6;
                  const t = type ? HOLIDAY_TYPES[type] : null;
                  return <td key={d} style={{ padding: "3px 2px", textAlign: "center", background: isWE?"#f8fafc":"transparent" }}>
                    {t && <div title={t.label} style={{ width: 22, height: 22, borderRadius: 5, background: t.color, margin: "0 auto", opacity: 0.85 }} />}
                  </td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── YEAR CALENDAR ────────────────────────────────────────────────────────────

function YearCalendar({ allHolidays, onBook }) {
  const [view, setView] = useState("year");
  const [selMonth, setSelMonth] = useState(0);
  const [selDay, setSelDay] = useState(null);
  const year = 2025;

  const allDates = useMemo(() => {
    const map = {};
    allHolidays.forEach(h => { dateRange(h.date, h.endDate).forEach(d => { if (!map[d]) map[d]=[]; map[d].push(h); }); });
    return map;
  }, [allHolidays]);

  if (view === "day") {
    const dH = allDates[selDay] || [];
    return (
      <div style={{ padding: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
          <button onClick={() => setView("month")} style={{ ...navBtn, fontSize: 13, padding: "8px 14px", borderRadius: 10 }}>← Back</button>
          <h2 style={{ ...sH, margin: 0 }}>{selDay}</h2>
          <button onClick={onBook} style={{ ...bookBtn, marginLeft: "auto" }}>+ Book Leave</button>
        </div>
        {dH.length === 0 ? (
          <div style={{ background: "#fff", borderRadius: 16, padding: 48, textAlign: "center", color: "#94a3b8", border: "1.5px solid #e2e8f0" }}>No leave entries on this day.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {dH.map(h => {
              const member = h.memberId ? BASE_TEAM.find(m => m.id === h.memberId) : null;
              const t = HOLIDAY_TYPES[h.type];
              return (
                <div key={h.id} style={{ background: "#fff", borderRadius: 14, border: `1.5px solid ${t.color}55`, padding: "17px 22px", display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 5, height: 44, borderRadius: 3, background: t.color, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{h.title}</div>
                    <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>{h.date} → {h.endDate}</div>
                  </div>
                  <Badge type={h.type} />
                  {member && <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Avatar member={member} size={30} /><span style={{ fontSize: 13 }}>{member.name}</span></div>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (view === "month") {
    const dim = getDaysInMonth(year, selMonth);
    const fd = getFirstDayOfMonth(year, selMonth);
    const cells = [...Array(fd).fill(null), ...Array.from({length:dim},(_,i)=>i+1)];
    while (cells.length%7!==0) cells.push(null);
    return (
      <div style={{ padding: 32 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button onClick={() => setView("year")} style={{ ...navBtn, fontSize: 13, padding: "8px 14px", borderRadius: 10 }}>← Year</button>
            <h2 style={{ ...sH, margin: 0 }}>{MONTHS[selMonth]} {year}</h2>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={onBook} style={{ ...bookBtn, padding: "9px 16px", marginRight: 6 }}>+ Book</button>
            <button onClick={() => setSelMonth(m => Math.max(0,m-1))} style={navBtn}>‹</button>
            <button onClick={() => setSelMonth(m => Math.min(11,m+1))} style={navBtn}>›</button>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 6 }}>
          {DAYS_SHORT.map(d => <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 700, color: "#94a3b8", padding: "4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const ds = `${year}-${String(selMonth+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
            const entries = allDates[ds] || [];
            const dow = new Date(ds).getDay();
            const isWE = dow===0||dow===6;
            return (
              <div key={i} onClick={() => { setSelDay(ds); setView("day"); }}
                style={{ minHeight: 78, background: isWE?"#f8fafc":"#fff", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "8px 10px", cursor: "pointer" }}
                onMouseEnter={e => e.currentTarget.style.borderColor="#a78bfa"}
                onMouseLeave={e => e.currentTarget.style.borderColor="#e2e8f0"}>
                <div style={{ fontSize: 13, fontWeight: 600, color: isWE?"#cbd5e1":"#1e293b", marginBottom: 4 }}>{d}</div>
                {entries.slice(0,2).map((h,hi) => { const t=HOLIDAY_TYPES[h.type]; return <div key={hi} style={{ fontSize: 10, background: t.bg, color: t.color, borderRadius: 4, padding: "1px 5px", marginBottom: 2, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.title}</div>; })}
                {entries.length>2 && <div style={{ fontSize: 10, color: "#94a3b8" }}>+{entries.length-2} more</div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h2 style={sH}>Year at a Glance — {year}</h2>
        <button onClick={onBook} style={bookBtn}>+ Book Leave</button>
      </div>
      <p style={sSub}>Click any month to expand, click a day to see details.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(255px,1fr))", gap: 16 }}>
        {MONTHS.map((mn, mi) => {
          const dim = getDaysInMonth(year, mi);
          const fd = getFirstDayOfMonth(year, mi);
          const cells = [...Array(fd).fill(null), ...Array.from({length:dim},(_,i)=>i+1)];
          return (
            <div key={mi} style={{ background: "#fff", borderRadius: 14, border: "1.5px solid #e2e8f0", overflow: "hidden" }}>
              <div onClick={() => { setSelMonth(mi); setView("month"); }} style={{ background: "#f8fafc", padding: "10px 14px", fontWeight: 700, fontSize: 14, color: "#1e293b", cursor: "pointer", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between" }}
                onMouseEnter={e => e.currentTarget.style.background="#ede9fe"}
                onMouseLeave={e => e.currentTarget.style.background="#f8fafc"}>
                {mn} <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>→</span>
              </div>
              <div style={{ padding: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1, marginBottom: 2 }}>
                  {DAYS_SHORT.map(d => <div key={d} style={{ textAlign: "center", fontSize: 8, color: "#cbd5e1", fontWeight: 700 }}>{d[0]}</div>)}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1 }}>
                  {cells.map((d, i) => {
                    if (!d) return <div key={i} />;
                    const ds = `${year}-${String(mi+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
                    const entries = allDates[ds] || [];
                    const dow = new Date(ds).getDay();
                    const isWE = dow===0||dow===6;
                    const t = entries[0] ? HOLIDAY_TYPES[entries[0].type] : null;
                    return <div key={i} onClick={() => { setSelDay(ds); setView("day"); }} title={entries.map(e=>e.title).join(", ")} style={{ width: "100%", aspectRatio: "1", borderRadius: 3, cursor: entries.length?"pointer":"default", background: t?t.color:isWE?"#f1f5f9":"transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: t?"#fff":isWE?"#cbd5e1":"#64748b", fontWeight: 600 }}>{d}</div>;
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────

const NAV = [
  { id: "my",       label: "My Bookings",     icon: "✈️" },
  { id: "holidays", label: "Holiday Overview", icon: "🗓" },
  { id: "team",     label: "Team Calendar",   icon: "👥" },
  { id: "year",     label: "Year Calendar",   icon: "📆" },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("my");
  const [bookings, setBookings] = useState(() => loadBookings());
  const [showModal, setShowModal] = useState(false);

  const allHolidays = useMemo(() => [...BASE_HOLIDAYS, ...bookings], [bookings]);

  const handleSave = (b) => { const u = [...bookings, b]; setBookings(u); saveBookings(u); };
  const handleDelete = (id) => { const u = bookings.filter(b => b.id !== id); setBookings(u); saveBookings(u); };

  if (!user) return <LoginScreen onLogin={u => setUser(u)} />;

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "system-ui,sans-serif", display: "flex" }}>
      {/* Sidebar */}
      <div style={{ width: 232, background: "#0f172a", flexShrink: 0, display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ padding: "26px 20px 18px", borderBottom: "1px solid #1e293b" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.22em", color: "#7c3aed", textTransform: "uppercase", fontWeight: 700 }}>TimeFlow</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", fontFamily: "Georgia,serif", marginTop: 2 }}>Leave Management</div>
        </div>

        <div style={{ padding: "14px 16px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar member={{ ...user, isYou: true }} size={36} />
          <div>
            <div style={{ fontSize: 13, color: "#fff", fontWeight: 700 }}>{user.name}</div>
            <div style={{ fontSize: 11, color: "#7c3aed" }}>{user.role}</div>
          </div>
        </div>

        <nav style={{ padding: "14px 12px", flex: 1 }}>
          {NAV.map(item => (
            <button key={item.id} onClick={() => setActive(item.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 11, padding: "11px 13px", borderRadius: 10, border: "none", background: active === item.id ? "#6d28d9" : "transparent", color: active === item.id ? "#fff" : "#94a3b8", cursor: "pointer", fontSize: 13, fontWeight: 600, textAlign: "left", marginBottom: 3, transition: "all 0.15s", boxShadow: active === item.id ? "0 4px 14px #6d28d944" : "none" }}>
              <span style={{ fontSize: 15 }}>{item.icon}</span>{item.label}
            </button>
          ))}
          <button onClick={() => setShowModal(true)} style={{ ...bookBtn, width: "100%", marginTop: 16, display: "block", textAlign: "center" }}>+ Book Leave</button>
        </nav>

        <div style={{ padding: "12px 16px 22px", borderTop: "1px solid #1e293b" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#475569", textTransform: "uppercase", fontWeight: 700, marginBottom: 10 }}>Team</div>
          {BASE_TEAM.map(m => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
              <Avatar member={{ ...m, isYou: m.id === user.id }} size={24} />
              <div>
                <div style={{ fontSize: 11, color: m.id===user.id?"#a78bfa":"#e2e8f0", fontWeight: 600 }}>{m.name}</div>
                <div style={{ fontSize: 10, color: "#475569" }}>{m.role}</div>
              </div>
            </div>
          ))}
          <button onClick={() => setUser(null)} style={{ marginTop: 12, width: "100%", background: "transparent", border: "1px solid #1e293b", borderRadius: 8, padding: "7px", color: "#475569", cursor: "pointer", fontSize: 11, fontWeight: 600 }}>↩ Switch User</button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        {active === "my"       && <MyBookings currentUser={user} allHolidays={allHolidays} onBook={() => setShowModal(true)} onDelete={handleDelete} />}
        {active === "holidays" && <HolidaysOverview allHolidays={allHolidays} currentUser={user} onBook={() => setShowModal(true)} onDelete={handleDelete} />}
        {active === "team"     && <TeamCalendar allHolidays={allHolidays} currentUser={user} onBook={() => setShowModal(true)} />}
        {active === "year"     && <YearCalendar allHolidays={allHolidays} onBook={() => setShowModal(true)} />}
      </div>

      {showModal && <BookModal currentUser={user} allHolidays={allHolidays} onSave={handleSave} onClose={() => setShowModal(false)} />}
    </div>
  );
}
