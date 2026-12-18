import { useCallback, useEffect, useState } from "react";

export const API_URL = import.meta.env.VITE_API_URL || "";
export const GOAL_SECONDS = 20 * 60;

// When was this book last touched (opened or a page turned) on any device?
export const lastTouched = (b) =>
  Math.max(
    b?.lastOpenedAt ? new Date(b.lastOpenedAt).getTime() : 0,
    b?.lastReadAt ? new Date(b.lastReadAt).getTime() : 0
  );

// "Reading now" = the most recently touched book. Comes from the server, so phone and laptop agree.
export const readingNowId = (books = []) => {
  const flagged = books.find((b) => b.isReadingNow); // saved in the database
  if (flagged) return flagged._id;
  let best = null;
  let bestTime = 0;
  for (const b of books) {
    const t = lastTouched(b);
    if (t > bestTime) { best = b._id; bestTime = t; }
  }
  return best;
};

// Tell the server this book is now the one being read.
export const markBookOpened = (id) =>
  fetch(`${API_URL}/api/books/${id}/open`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  }).catch(() => {});

// Calls `fn` whenever the tab/app comes back to the foreground (so another device's changes show up).
export function onBecameVisible(fn) {
  const h = () => { if (document.visibilityState === "visible") fn(); };
  document.addEventListener("visibilitychange", h);
  window.addEventListener("focus", h);
  const poll = setInterval(h, 15000); // also re-check every 15s while the page is open
  return () => {
    clearInterval(poll);
    document.removeEventListener("visibilitychange", h);
    window.removeEventListener("focus", h);
  };
}

export const authHeaders = (json = true) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

// "YYYY-MM-DD" in the reader's own timezone (so a day matches their real day)
export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const formatDate = (d) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60);
  if (seconds < 60) return `${seconds}s`;
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

// Loads the last N days of reading activity from the server.
export function useActivity(days = 120) {
  const [map, setMap] = useState({});
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/activity?days=${days}`, { headers: authHeaders(false) });
      if (res.ok) {
        const list = await res.json();
        const m = {};
        list.forEach((a) => (m[a.date] = a));
        setMap(m);
      }
    } catch (error) {
      console.log("Could not load activity", error);
    }
    setLoaded(true);
  }, [days]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { map, setMap, reload, loaded };
}

const didRead = (a) => a && (a.seconds > 0 || a.pages > 0);

export const getStreaks = (map) => {
  let current = 0;
  let cursor = didRead(map[localDate()]) ? new Date() : addDays(new Date(), -1);
  while (didRead(map[localDate(cursor)])) {
    current++;
    cursor = addDays(cursor, -1);
  }

  const dates = Object.keys(map).filter((d) => didRead(map[d])).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  dates.forEach((d) => {
    const date = new Date(`${d}T12:00:00`);
    run = prev && Math.round((date - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = date;
  });
  return { current, best };
};

// Counts real reading time: every 30 seconds, but only while the tab is visible
// and the reader has touched the screen / keyboard in the last 90 seconds.
export function useReadingPing(bookId, enabled = true) {
  useEffect(() => {
    if (!bookId || !enabled) return undefined;

    let last = Date.now();
    const touch = () => {
      last = Date.now();
    };
    const events = ["mousemove", "keydown", "touchstart", "scroll", "click"];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));

    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - last > 90000) return;
      fetch(`${API_URL}/api/activity/ping`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ date: localDate(), seconds: 30, bookId }),
      }).catch(() => {});
    }, 30000);

    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, touch, { capture: true }));
    };
  }, [bookId, enabled]);
}