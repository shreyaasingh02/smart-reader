import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { GOAL_SECONDS, formatTime, getStreaks, getUser, localDate, useActivity } from "../lib/activity";

const NAV = [
  { to: "/", label: "Home", icon: "🏠", end: true },
  { to: "/reader", label: "Reader", icon: "📖" },
  { to: "/progress", label: "Progress", icon: "📈" },
];

const TITLES = { "/": "Home", "/reader": "Reader", "/progress": "Progress" };

function MiniRing({ pct }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center">
      <svg width="46" height="46" className="-rotate-90">
        <circle cx="23" cy="23" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle cx="23" cy="23" r={r} fill="none" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <em className="absolute text-[13px] font-bold not-italic">{pct}%</em>
    </div>
  );
}

export default function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isReader = pathname === "/reader";
  const user = getUser();
  const firstName = (user.name || "Reader").trim().split(" ")[0];

  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [menu, setMenu] = useState(false);
  const { map, reload } = useActivity(60);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  // keep the sidebar goal ring fresh while someone reads
  useEffect(() => {
    const t = setInterval(reload, 60000);
    return () => clearInterval(t);
  }, [reload]);

  const today = map[localDate()] || {};
  const seconds = today.seconds || 0;
  const pct = Math.min(100, Math.round((seconds / GOAL_SECONDS) * 100));
  const { current } = getStreaks(map);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("lastBookId");
    navigate("/login");
  };

  return (
    <div className="flex h-screen bg-bg font-inter text-ink">
      {/* Sidebar (laptop) */}
      <aside data-shell className="hidden w-[232px] shrink-0 flex-col gap-1.5 border-r border-line bg-panel p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 pb-5 font-lora text-xl font-bold">
          <i className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold to-gold2 not-italic text-on">✦</i>
          <span className="truncate">{firstName}’s Library</span>
        </div>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-3 font-medium transition ${
                isActive ? "bg-card text-ink shadow-[inset_3px_0_0_var(--gold)]" : "text-mute hover:bg-card hover:text-ink"
              }`}>
            <span>{n.icon}</span>
            {n.label}
          </NavLink>
        ))}
        <div className="flex-1" />
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5">
          <MiniRing pct={pct} />
          <div className="text-sm">
            <b className="block">Daily goal</b>
            <span className="text-mute">
              {seconds >= GOAL_SECONDS ? "Done! 🎉" : `${formatTime(GOAL_SECONDS - seconds)} to go`}
            </span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header data-shell
          className={`${isReader ? "hidden md:flex" : "flex"} items-center gap-3 border-b border-line bg-bg px-4 py-3 md:px-9`}>
          <h2 className="flex-1 font-lora text-xl font-bold">{TITLES[pathname] || "Smart Reader"}</h2>
          <span className="hidden whitespace-nowrap rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium min-[420px]:inline">
            🔥 {current} day streak
          </span>
          <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Switch light or dark theme"
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card">◐</button>
          <div className="relative">
            <button onClick={() => setMenu(!menu)} aria-label="Profile"
              className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-gold to-gold2 font-bold text-on">
              {firstName[0]?.toUpperCase()}
            </button>
            {menu && (
              <div className="absolute right-0 top-12 z-50 w-44 rounded-xl border border-line bg-card p-2 shadow-lg">
                <p className="truncate px-2 py-1 text-sm text-mute">{user.email}</p>
                <button onClick={logout} className="w-full rounded-lg p-2 text-left hover:bg-panel">Logout</button>
              </div>
            )}
          </div>
        </header>

        <main className={`min-h-0 flex-1 ${isReader ? "overflow-hidden" : "overflow-y-auto pb-20 md:pb-0"}`}>
          <Outlet />
        </main>
      </div>

      {/* Bottom tabs (phone). Hidden in the reader to give the page the full screen. */}
      {!isReader && (
        <nav data-shell className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-panel p-1.5 md:hidden">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-5 py-1.5 text-xs ${isActive ? "bg-card text-gold" : "text-mute"}`}>
              <span className="text-lg">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}