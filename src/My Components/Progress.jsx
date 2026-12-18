import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  API_URL, addDays, authHeaders, formatDate, formatTime,
  getStreaks, getUser, localDate, useActivity, readingNowId, lastTouched, onBecameVisible,
} from "../lib/activity";
import { BookCover } from "./BookCover";
import { bookTime, } from "../cozy/time";

// each book has its own plant: it grows with the percentage of that book
const STAGES = [[0, "🌱", "Seedling"], [10, "🌿", "Sprout"], [35, "🪴", "Growing"], [65, "🌷", "Budding"], [100, "🌸", "Full bloom"]];
const long = (s) => (s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`);
const MOODS = ["😴", "😐", "🙂", "😍", "🤯"];
const MOOD_REPLY = {
  "😴": "Sleepy reads still count. Rest well tonight.",
  "😐": "Slow day? You showed up, and that’s enough.",
  "🙂": "Nice and steady. That’s how habits grow.",
  "😍": "Love that! The owl is doing a happy dance.",
  "🤯": "Mind blown! Go highlight your favourite bit.",
};
const DAY = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const card = "min-w-0 rounded-3xl border border-line bg-card p-4 md:p-6";
const mute = "text-mute";
const bar = "h-2 overflow-hidden rounded-full bg-line";
const fill = "block h-full rounded-full bg-gradient-to-r from-gold2 to-gold";

// 16 weeks of boxes, aligned to the real weekday. Hover (or tap) a box to see its date.
function Heatmap({ cells, blanks, onTip }) {
  return (
    <div className="grid w-full min-w-0 grid-flow-col grid-rows-7 gap-[3px] md:gap-1" style={{ gridAutoColumns: "minmax(0, 1fr)" }}>
      {Array.from({ length: blanks }).map((_, i) => <i key={`b${i}`} className="aspect-square" />)}
      {cells.map((c) => (
        <i key={c.date} tabIndex={0}
          className={`lv${c.level} aspect-square cursor-pointer rounded ${c.today ? "outline outline-2 outline-offset-1 outline-ink" : ""}`}
          onMouseEnter={(e) => onTip(e, c.tip)} onFocus={(e) => onTip(e, c.tip)} onClick={(e) => onTip(e, c.tip)}
          onMouseLeave={() => onTip(null)} onBlur={() => onTip(null)} />
      ))}
    </div>
  );
}

const goalText = (b, pages) => {
  if (!b.endDate) return "📅 Set a finish date to get a daily page goal";
  if (!b.totalPages) return "📅 Open the book once so we can count its pages";
  const left = b.totalPages - pages;
  if (left <= 0) return "🎉 Finished!";
  const end = new Date(`${b.endDate}T00:00:00`);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const days = Math.round((end - t) / 86400000) + 1;
  if (days < 1) return "⏰ The finish date has passed";
  return `📅 Read about ${Math.ceil(left / days)} pages a day to finish by ${formatDate(end)}`;
};

export default function Progress() {
  const navigate = useNavigate();
  const firstName = (getUser().name || "Reader").trim().split(" ")[0];
  const { map, setMap } = useActivity(120);
  const [books, setBooks] = useState([]);
  const [siteTotalSeconds, setSiteTotalSeconds] = useState(0);
  const [tip, setTip] = useState(null);
  const [, tick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const load = () => fetch(`${API_URL}/api/books`, { headers: authHeaders(false) })
      .then((r) => (r.status === 401 ? navigate("/login") : r.json()))
      .then((d) => Array.isArray(d) && setBooks(d))
      .catch(() => { });
    load();
    return onBecameVisible(load);
  }, [navigate]);

  useEffect(() => {
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, []);

  useEffect(() => {
    const fetchSiteTime = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/activity/site-time/total`,
          { headers: authHeaders(false) }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch website usage");
        }

        const data = await response.json();
        setSiteTotalSeconds(data.total || 0);
      } catch (error) {
        console.error("Website usage fetch failed:", error);
      }
    };

    fetchSiteTime();
  }, []);

  const showTip = (e, text) => {
    if (!e || !text) return setTip(null);
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ text, x: Math.min(Math.max(r.left + r.width / 2, 90), window.innerWidth - 90), y: r.top });
  };

  const todayKey = localDate();
  const today = map[todayKey] || {};
  const secToday = today.seconds || 0;
  const { current, best } = getStreaks(map);

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(new Date(), i - 6);
    const a = map[localDate(d)] || {};
    return { d, label: d.toLocaleDateString("en-US", { weekday: "short" }), seconds: a.seconds || 0, read: (a.seconds || 0) > 0 || (a.pages || 0) > 0, mood: a.mood };
  });
  const weekSec = week.reduce((s, x) => s + x.seconds, 0);
  const maxSec = Math.max(60, ...week.map((x) => x.seconds));

  const who = getUser().email || "guest";
  const lastId = readingNowId(books); // comes from the server, so phone and laptop agree
  const opened = books
    .map((b) => {
      const time = Math.max(b.readSeconds || 0, bookTime(b._id));
      const page = (b.lastPage || 1) > 1 ? b.lastPage : 0;
      const total = b.totalPages || 0;
      const pct = total ? Math.min(100, Math.round((page / total) * 100)) : 0;
      const stage = STAGES.reduce((k, x) => (pct >= x[0] ? x : k), STAGES[0]);
      return { b, time, page, total, pct, stage, open: page > 0 || time > 0 || b._id === lastId };
    })
    .filter((x) => x.open)
    .sort((a, z) => lastTouched(z.b) - lastTouched(a.b)); // most recently read first
  const words = opened.reduce((n, x) => n + x.page * 300, 0);
  const RECENT = 2;
  const recent = opened.slice(0, RECENT); // only the 2 most recent books are shown here

  const buildCells = (fn) => {
    const N = 112;
    const start = addDays(new Date(), -(N - 1));
    const cells = Array.from({ length: N }, (_, i) => {
      const d = addDays(start, i);
      const key = localDate(d);
      const a = map[key] || {};
      const { level, text } = fn(a);
      return { date: key, level, today: key === todayKey, tip: `${formatDate(d)} · ${text}` };
    });
    return { cells, blanks: start.getDay(), from: formatDate(start) };
  };
  const readCal = buildCells((a) => {
    const r = (a.seconds || 0) > 0 || (a.pages || 0) > 0;
    return { level: r ? 4 : 0, text: r ? "You read" : "No reading" };
  });
  const pageCal = buildCells((a) => {
    const p = a.pages || 0;
    const level = p >= 30 ? 4 : p >= 15 ? 3 : p >= 5 ? 2 : p > 0 || (a.seconds || 0) > 0 ? 1 : 0;
    return { level, text: p ? `${p} page${p > 1 ? "s" : ""}` : (a.seconds || 0) > 0 ? "Read a little" : "No reading" };
  });

  const saveMood = async (mood) => {
    setMap((m) => ({ ...m, [todayKey]: { ...(m[todayKey] || { date: todayKey, seconds: 0, pages: 0 }), mood } }));
    fetch(`${API_URL}/api/activity/mood`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ date: todayKey, mood }) }).catch(() => { });
  };

  const saveDates = async (book, patch) => {
    const updated = { ...book, ...patch };
    setBooks((prev) => prev.map((b) => (b._id === book._id ? updated : b)));
    fetch(`${API_URL}/api/books/${book._id}/dates`, {
      method: "PUT", headers: authHeaders(),
      body: JSON.stringify({ startDate: updated.startDate || "", endDate: updated.endDate || "" }),
    }).catch(() => { });
  };

  const allDays = Object.values(map);
  const badges = [
    { icon: "📖", name: "First page", on: allDays.some((a) => a.pages > 0 || a.seconds > 0) },
    { icon: "🔥", name: "3-day streak", on: best >= 3 },
    { icon: "⏱️", name: "1 hour read", on: allDays.reduce((n, a) => n + (a.seconds || 0), 0) >= 3600 },
    { icon: "🏆", name: "First book", on: books.some((b) => b.totalPages > 0 && (b.lastPage || 1) >= b.totalPages) },
  ];
  const stats = [
    ["⏱️", long(secToday), "reading today"],
    ["📖", long(weekSec), "reading this week"],
    ["🖥️", long(today.siteSeconds || 0), "on Smart Reader today"],
    ["⌛", long(siteTotalSeconds), "on Smart Reader overall"],
    ["🔥", current, `day streak (best ${best})`],
    ["📚", opened.length, "books started"],
    ["✏️", `~${words.toLocaleString()}`, "words read"],
  ];
  const mood = today.mood || "";

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-4 overflow-x-hidden px-3 py-4 md:px-12 md:py-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([icon, value, label]) => (
          <div key={label} className={`${card} min-w-0 !p-3 md:!p-4`}>
            <div className="text-2xl">{icon}</div>
            <b className="block break-words text-xl md:text-3xl">{value}</b>
            <span className={`${mute} text-sm md:text-base`}>{label}</span>
          </div>
        ))}
        <div className={`${card} min-w-0 !p-3 md:!p-4`}>
          <span className={mute}>This week’s stickers</span>
          <div className="mt-2 flex flex-wrap gap-1">
            {week.map((w, i) => (
              <span key={i} className={`grid h-8 w-8 place-items-center rounded-full border text-xs ${w.read ? "border-gold" : "border-dashed border-line text-mute"}`}>{w.read ? "⭐" : DAY[w.d.getDay()]}</span>
            ))}
          </div>
        </div>
      </div>

      <div className={card}>
        <h3 className="text-xl font-bold md:text-2xl">Books I’m reading</h3>
        {!opened.length && <p className={`${mute} mt-2`}>Open a book from Home and it will appear here.</p>}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {recent.map(({ b, time, page, total, pct, stage }) => (
            <div key={b._id} className="min-w-0 rounded-2xl border border-line bg-panel p-3 md:p-4">
              <div className="flex gap-3 md:gap-4">
                <BookCover book={b} className="h-24 w-16 shrink-0 rounded text-[0px] md:h-28 md:w-[76px]" />
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-lg md:text-xl">{b.title}</b>
                  {b._id === lastId && <span className="rounded-full bg-gold px-2 text-sm text-on">Reading now</span>}
                  <div className={`${mute} text-sm md:text-base`}>⏱️ Time with this book: {long(time)}</div>
                </div>
                <div className="shrink-0 text-center"><div className="text-3xl md:text-4xl">{stage[1]}</div><span className={`${mute} text-xs md:text-sm`}>{stage[2]}</span></div>
              </div>
              <div className={`${bar} mt-3`}><i className={fill} style={{ width: `${pct}%` }} /></div>
              <div className="mt-2 flex flex-wrap justify-between gap-2">
                {total ? (<><span>✅ {page} pages read</span><span>📄 {total - page} pages left</span><b>{pct}%</b></>) : <span className={mute}>Open the book once to count its pages</span>}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                {[["Starting date", "startDate"], ["Ending date", "endDate"]].map(([l, k]) => (
                  <label key={k} className={`flex min-w-0 flex-col text-sm ${mute}`}>{l}
                    <input type="date" value={(b[k] || "").slice(0, 10)} onChange={(e) => saveDates(b, { [k]: e.target.value })}
                      className="box-border w-full min-w-0 max-w-full rounded-lg border border-line bg-card px-2 py-1 text-ink [color-scheme:dark]" />
                  </label>
                ))}
              </div>
              <div className={`${mute} mt-2 break-words text-sm md:text-base`}>{goalText(b, page)}</div>
            </div>
          ))}
        </div>
        {opened.length > RECENT && (
          <button type="button" onClick={() => navigate("/library")} className="mt-3 text-sm text-gold underline underline-offset-2">
            Showing your {RECENT} most recent books · see all {opened.length} in My Library
          </button>
        )}
      </div>

      <div className={card}>
        <h3 className="text-xl font-bold">Last 7 days</h3>
        <p className={`${mute} text-sm`}>Point at or tap a bar to see the reading time.</p>
        <div className="mt-4 flex items-end gap-1 md:gap-2">
          {week.map((w, i) => {
            const text = `${formatDate(w.d)} · ${w.seconds ? long(w.seconds) : "No reading"}`;
            return (
              <button type="button" key={i} className="flex-1 text-center text-sm" aria-label={text}
                onMouseEnter={(e) => showTip(e, text)} onMouseLeave={() => showTip(null)} onFocus={(e) => showTip(e, text)} onBlur={() => showTip(null)} onClick={(e) => showTip(e, text)}>
                <span className="flex h-32 items-end rounded-lg bg-panel p-1">
                  <i className="block w-full rounded-md bg-gradient-to-t from-gold2 to-gold" style={{ height: `${w.seconds ? Math.max(6, (w.seconds / maxSec) * 100) : 0}%` }} />
                </span>
                {w.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={card}>
        <h3 className="mb-4 font-lora text-xl font-bold">Reading calendar</h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {/* each column can shrink, so nothing pushes the page sideways on a phone */}
          <div className="min-w-0">
            <div className={`${mute} mb-2.5 font-medium`}>Days you read</div>
            <Heatmap cells={readCal.cells} blanks={readCal.blanks} onTip={showTip} />
            <div className={`${mute} mt-2 flex justify-between text-xs`}><span>From {readCal.from}</span><span>Today</span></div>
          </div>
          <div className="min-w-0">
            <div className={`${mute} mb-2.5 font-medium`}>Pages per day</div>
            <Heatmap cells={pageCal.cells} blanks={pageCal.blanks} onTip={showTip} />
            <div className={`${mute} mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs`}>
              <span>From {pageCal.from}</span>
              <span className="inline-flex items-center gap-1">Less {[0, 1, 2, 3, 4].map((l) => <i key={l} className={`lv${l} inline-block h-3 w-3 rounded-[3px]`} />)} More</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className={`${mute} mb-2.5 font-medium`}>How did reading feel?</div>
            <div className="mb-3 flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button key={m} onClick={() => saveMood(m)} aria-label={`Mood ${m}`}
                  className={`h-12 w-12 rounded-full border text-2xl transition hover:rotate-[-6deg] hover:scale-110 ${mood === m ? "border-gold bg-gold/25" : "border-line bg-panel"}`}>{m}</button>
              ))}
            </div>
            <p className="font-lora italic">{mood ? MOOD_REPLY[mood] : "Tap how today felt."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {week.map((w, i) => (
                <span key={i} className={`grid h-10 w-10 place-items-center rounded-full border-2 text-sm ${w.mood ? "border-gold bg-panel text-lg" : "border-dashed border-line text-mute"}`}>
                  {w.mood || DAY[w.d.getDay()]}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={card}>
        <h3 className="mb-4 font-lora text-xl font-bold">Badges</h3>
        <div className="flex flex-wrap gap-3 md:gap-4">
          {badges.map((b) => (
            <div key={b.name} className={`w-24 text-center text-sm ${b.on ? "" : "opacity-40"}`}>
              <b className={`mx-auto mb-1.5 grid h-16 w-16 place-items-center rounded-full border bg-panel text-3xl ${b.on ? "border-gold" : "border-line"}`}>{b.icon}</b>
              {b.name}
            </div>
          ))}
        </div>
      </div>

      {tip && (
        <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[135%] whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[13px] text-bg"
          style={{ left: tip.x, top: tip.y }}>{tip.text}</div>
      )}
    </div>
  );
}