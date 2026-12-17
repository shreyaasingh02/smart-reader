import React, { useEffect, useMemo, useState } from "react";

const GOAL_MINUTES = 20;
const keyForDate = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const getUserKey = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user._id || user.id || user.email || "guest";
  } catch {
    return "guest";
  }
};
const readActivity = () => {
  try {
    return JSON.parse(localStorage.getItem(`smartReaderActivity_${getUserKey()}`) || "{}");
  } catch {
    return {};
  }
};
const readBookSeconds = (id) => Number(localStorage.getItem(`smartReaderBookTime_${id}`) || 0);
const formatTime = (seconds = 0) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 1) return `${secs}s`;
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};
const streakFor = (activity) => {
  let date = activity[keyForDate()]?.seconds > 0 ? new Date() : new Date(Date.now() - 86400000);
  let count = 0;
  while (activity[keyForDate(date)]?.seconds > 0) {
    count++;
    date.setDate(date.getDate() - 1);
  }
  return count;
};
const bestStreakFor = (activity) => {
  const dates = Object.keys(activity).filter((date) => activity[date]?.seconds > 0).sort();
  let best = 0, current = 0, previous = null;
  dates.forEach((value) => {
    const date = new Date(`${value}T12:00:00`);
    current = previous && (date - previous) / 86400000 === 1 ? current + 1 : 1;
    best = Math.max(best, current);
    previous = date;
  });
  return best;
};

function NavButton({ active, icon, children, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`group flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all md:w-full md:flex-col md:justify-center md:gap-1.5 md:py-4 md:text-[11px] ${
        active
          ? "bg-[#D9B26F]/15 text-[#F0CC8C] md:rounded-r-none md:border-r-2 md:border-[#D9B26F]"
          : "text-[#A7A39B] hover:bg-white/[0.045] hover:text-[#F5E6C8]"
      }`}
    >
      <span className="text-xl leading-none">{icon}</span>
      <span>{children}</span>
    </button>
  );
}

function SmallStat({ label, value, hint }) {
  return (
    <div className="py-3 sm:py-4">
      <p className="text-[10px] uppercase tracking-[0.16em] text-[#9F9A90]">{label}</p>
      <p className="mt-2 font-serif text-2xl text-[#F0D19A] sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-[#969188]">{hint}</p>}
    </div>
  );
}

export default function ReadingDashboardLayout({
  selectedBook,
  isReading = false,
  onBack,
  books = [],
  onSelectBook,
}) {
  const [activeView, setActiveView] = useState("Dashboard");
  const [activity, setActivity] = useState(readActivity);
  const [bookSeconds, setBookSeconds] = useState(() => selectedBook?._id ? readBookSeconds(selectedBook._id) : 0);

  useEffect(() => {
    const update = () => {
      setActivity(readActivity());
      setBookSeconds(selectedBook?._id ? readBookSeconds(selectedBook._id) : 0);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [selectedBook?._id]);

  const todaySeconds = activity[keyForDate()]?.seconds || 0;
  const progress = Math.min(100, Math.round(todaySeconds / (GOAL_MINUTES * 60) * 100));
  const streak = streakFor(activity);
  const bestStreak = bestStreakFor(activity);
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const key = keyForDate(date);
    return {
      key,
      day: date.toLocaleDateString("en-US", { weekday: "short" }),
      date: date.getDate(),
      seconds: activity[key]?.seconds || 0,
    };
  }), [activity]);
  const maxWeek = Math.max(60, ...week.map((d) => d.seconds));
  const page = selectedBook?.lastPage || 1;
  const totalPages = selectedBook?.totalPages || 0;
  const pageProgress = totalPages ? Math.min(100, Math.round(page / totalPages * 100)) : 0;
  const weeklySeconds = week.reduce((total, day) => total + day.seconds, 0);
  const estimatedPagesRead = selectedBook ? Math.max(0, page - 1) : 0;

  const selectView = (view) => {
    if (view === "Reader") {
      onBack?.();
      return;
    }
    setActiveView(view);
  };

  return (
    <>
      <style>{`
        @keyframes srFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes srProgress {
          from { width: 0; }
        }
        @keyframes srSoftGlow {
          0%, 100% { box-shadow: 0 0 0 rgba(217,178,111,0); }
          50% { box-shadow: 0 0 22px rgba(217,178,111,.08); }
        }
        .sr-dashboard-enter { animation: srFadeUp .48s ease-out both; }
        .sr-delay-1 { animation-delay: .06s; }
        .sr-delay-2 { animation-delay: .12s; }
        .sr-delay-3 { animation-delay: .18s; }
        .sr-delay-4 { animation-delay: .24s; }
        .sr-panel { transition: transform .22s ease, border-color .22s ease, background-color .22s ease, box-shadow .22s ease; }
        .sr-panel:hover { transform: translateY(-2px); border-color: rgba(217,178,111,.32); box-shadow: 0 10px 28px rgba(0,0,0,.13); }
        .sr-progress-fill { animation: srProgress .9s cubic-bezier(.2,.7,.2,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .sr-dashboard-enter, .sr-progress-fill, .sr-delay-1, .sr-delay-2, .sr-delay-3, .sr-delay-4 { animation: none !important; }
          .sr-panel { transition: none !important; }
          .sr-panel:hover { transform: none; }
        }
      `}</style>
      <div className="fixed inset-0 z-[100] h-[100dvh] w-screen overflow-hidden bg-[#0B0B0A] text-[#F5EBDD]">
      <div className="flex h-full w-full flex-col overflow-hidden md:flex-row">
        {/* Compact, working navigation */}
        <aside className="z-10 flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#10100F] px-3 py-2 md:w-[92px] md:flex-col md:justify-start md:border-b-0 md:border-r md:px-2 md:py-5">
          <button
            title="Smart Reader dashboard"
            onClick={() => setActiveView("Dashboard")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D9B26F] text-xl text-[#E7C27E] md:mb-7 md:h-11 md:w-11"
          >▤</button>
          <nav className="flex items-center gap-1 md:w-full md:flex-col md:items-stretch md:gap-2">
            <NavButton active={activeView === "Dashboard"} icon="⌂" onClick={() => selectView("Dashboard")}>Dashboard</NavButton>
            <NavButton active={activeView === "Collection"} icon="▤" onClick={() => selectView("Collection")}>Collection</NavButton>
            <NavButton active={false} icon="‹" onClick={() => selectView("Reader")}>Reader</NavButton>
            <NavButton active={activeView === "Settings"} icon="⚙" onClick={() => selectView("Settings")}>Settings</NavButton>
          </nav>
          <button onClick={onBack} className="ml-2 shrink-0 rounded-full border border-[#D9B26F]/50 px-3 py-2 text-xs text-[#E8C783] hover:bg-[#D9B26F]/10 md:ml-0 md:mt-auto md:w-full">
            <span className="md:hidden">← Reader</span><span className="hidden md:inline">← Reader</span>
          </button>
        </aside>

        {activeView === "Dashboard" && (
          <main className="sr-dashboard-enter min-h-0 min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto min-h-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
              <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.28em] text-[#D9B26F]">A little time for yourself</p>
                  <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight sm:text-4xl">Your reading nook<span className="text-[#D9B26F]">.</span></h1>
                  <p className="mt-2 text-sm text-[#A7A197]">Small chapters. Slow mornings. A world of your own.</p>
                </div>
                <p className="text-xs text-[#A7A197]">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
              </header>

              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-12">
                {/* Activity / completion */}
                <section className="sr-panel rounded-2xl border border-white/[0.09] bg-[#191918] p-5 sm:p-6 2xl:col-span-7 sr-delay-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9B26F]">Your reading rhythm</p>
                    <span className="font-serif text-2xl text-[#D9B26F]">↗</span>
                  </div>
                  <div className="mt-6 grid grid-cols-1 items-end gap-6 sm:grid-cols-[1fr_1fr]">
                    <div>
                      <div className="flex h-36 items-end justify-between gap-3 border-b border-white/15 px-2">
                        {week.map((day, index) => (
                          <div key={day.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                            <div className={`w-full max-w-8 rounded-t-md transition-all ${index === 6 ? "bg-[#E8C783]" : "bg-[#77766F]"}`} style={{ height: day.seconds ? `${Math.max(7, day.seconds / maxWeek * 82)}%` : "4px", opacity: day.seconds ? 1 : 0.35 }} />
                            <span className="text-[10px] text-[#A7A197]">{day.day}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-[11px] text-[#8F8B83]">Your last seven days</p>
                    </div>
                    <div className="pb-1">
                      <p className="text-xs text-[#A7A197]">Time you've made for reading</p>
                      <p className="mt-2 max-w-xs font-serif text-3xl leading-tight sm:text-4xl">Every chapter brings you closer.</p>
                      <p className="mt-3 text-xs text-[#A7A197]">You've read for <span className="text-[#E8C783]">{formatTime(todaySeconds)}</span> today.</p>
                    </div>
                  </div>
                </section>

                {/* Focus goal */}
                <section className="flex flex-col justify-between sr-panel rounded-2xl border border-white/[0.09] bg-[#1C1B18] p-5 sm:p-6 2xl:col-span-5 sr-delay-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9B26F]">Reading habits</p>
                    <p className="text-right text-[10px] text-[#A7A197]">Today<br/><span className="text-[#E8C783]">{formatTime(todaySeconds)}</span></p>
                  </div>
                  <div className="flex flex-1 items-center justify-center gap-5 py-5">
                    <p className="font-serif text-5xl text-[#F0D19A]">{progress}<span className="text-2xl">%</span></p>
                    <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-full bg-[#F0D19A] text-center text-[#242019] shadow-[0_0_0_8px_rgba(217,178,111,.08)]">
                      <span className="font-serif text-sm">Focus goal</span>
                      <span className="font-serif text-xl">{GOAL_MINUTES} min</span>
                    </div>
                  </div>
                  <p className="text-center text-xs text-[#A7A197]">A gentle reminder to make space for yourself.</p>
                </section>

                {/* Streak stats, no excessive box grid */}
                <section className="sr-panel grid grid-cols-2 gap-4 rounded-2xl border border-white/[0.09] bg-[#191918] p-5 sm:p-6 2xl:col-span-4 sr-delay-1">
                  <SmallStat label="Current streak" value={`${streak} days`} hint="Consecutive reading days" />
                  <div className="border-l border-white/[0.09] pl-5">
                    <SmallStat label="Personal best" value={`${bestStreak} days`} hint="Your longest streak" />
                  </div>
                </section>

                {/* Goal */}
                <section className="sr-panel rounded-2xl border border-white/[0.09] bg-[#191918] p-5 sm:p-6 2xl:col-span-8 sr-delay-2">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9B26F]">A little daily promise</p>
                      <h2 className="mt-2 font-serif text-2xl">Twenty minutes just for you.</h2>
                      <p className="mt-1 text-xs text-[#A7A197]">No rush. Just one page at a time.</p>
                    </div>
                    <p className="font-serif text-3xl text-[#E8C783]">{progress}%</p>
                  </div>
                  <div className="mt-6 h-2 overflow-hidden rounded-full bg-[#30302D]">
                    <div className="sr-progress-fill h-full rounded-full bg-[#D9B26F] transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="mt-3 flex justify-between gap-3 text-[11px] text-[#A7A197]">
                    <span>{todaySeconds >= GOAL_MINUTES * 60 ? "You reached your goal today. Lovely." : `${formatTime(Math.max(0, GOAL_MINUTES * 60 - todaySeconds))} to go`}</span>
                    <span>{formatTime(todaySeconds)} / 20 min</span>
                  </div>
                </section>

                {/* Quick reading details */}
                <section className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.07] bg-[#141413] p-4 sm:grid-cols-3 sm:gap-5 sm:px-6 2xl:col-span-12 sr-dashboard-enter sr-delay-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9B26F]/10 text-lg text-[#D9B26F]">◷</span>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-[#969188]">This week's reading</p>
                      <p className="mt-1 font-serif text-xl text-[#F0D19A]">{formatTime(weeklySeconds)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-white/[0.08] sm:border-l sm:pl-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9B26F]/10 text-lg text-[#D9B26F]">▤</span>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-[#969188]">Books in your library</p>
                      <p className="mt-1 font-serif text-xl text-[#F0D19A]">{books.length}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-white/[0.08] sm:border-l sm:pl-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9B26F]/10 text-lg text-[#D9B26F]">✧</span>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-[#969188]">Pages in current book</p>
                      <p className="mt-1 font-serif text-xl text-[#F0D19A]">{selectedBook ? `${estimatedPagesRead}` : "—"}</p>
                    </div>
                  </div>
                </section>

                {/* Currently reading */}
                <section className="sr-panel rounded-2xl border border-white/[0.09] bg-[#191918] p-5 sm:p-6 2xl:col-span-12 sr-delay-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9B26F]">On your nightstand</p>
                      <h2 className="mt-2 font-serif text-2xl">Currently reading</h2>
                    </div>
                    <span className="text-[10px] text-[#A7A197]">{isReading ? "● SESSION ACTIVE" : "○ SESSION PAUSED"}</span>
                  </div>
                  {selectedBook ? (
                    <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                      {selectedBook.coverUrl ? <img src={selectedBook.coverUrl} alt={selectedBook.title || "Book cover"} className="h-36 w-24 rounded-md border border-[#D9B26F]/25 object-cover shadow-lg" /> : <div className="flex h-36 w-24 items-center justify-center rounded-md bg-[#292821] text-3xl text-[#D9B26F]">▤</div>}
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-serif text-2xl sm:text-3xl">{selectedBook.title || "Untitled book"}</h3>
                        <p className="mt-2 text-sm text-[#A7A197]">Your time with this book</p>
                        <p className="mt-1 font-serif text-3xl text-[#E8C783]">{formatTime(bookSeconds)}</p>
                        <div className="mt-4 h-1.5 max-w-xl overflow-hidden rounded-full bg-[#30302D]">
                          <div className="sr-progress-fill h-full rounded-full bg-[#D9B26F]" style={{ width: `${pageProgress}%` }} />
                        </div>
                        <p className="mt-2 text-[11px] text-[#8F8B83]">Page {page}{totalPages ? ` of ${totalPages} · ${pageProgress}% complete` : ""}</p>
                      </div>
                      <button onClick={onBack} className="self-start rounded-full border border-[#D9B26F]/50 px-4 py-2 text-xs text-[#E8C783] transition hover:bg-[#D9B26F]/10 sm:self-center">Continue reading ↗</button>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-[#A7A197]">Choose a book from your collection to see its reading time here.</p>
                  )}
                </section>
              </div>
              <p className="mt-6 text-center text-[9px] uppercase tracking-[0.24em] text-[#67645E]">Smart Reader · A quieter place to read</p>
            </div>
          </main>
        )}

        {activeView === "Collection" && (
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-9">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#D9B26F]">Your little library</p>
              <h1 className="mt-2 font-serif text-4xl">Book collection<span className="text-[#D9B26F]">.</span></h1>
              <p className="mt-2 text-sm text-[#A7A197]">Choose a story to pick up where you left off.</p>
              {books.length ? (
                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                  {books.map((book) => (
                    <button key={book._id} onClick={() => { onSelectBook?.(book); onBack?.(); }} className={`sr-panel group rounded-2xl border p-3 text-left transition hover:-translate-y-1 hover:border-[#D9B26F]/50 ${selectedBook?._id === book._id ? "border-[#D9B26F]/50 bg-[#29251F]" : "border-white/[0.09] bg-[#191918]"}`}>
                      {book.coverUrl ? <img src={book.coverUrl} alt={book.title || "Book cover"} className="aspect-[3/4] w-full rounded-lg object-cover" /> : <div className="flex aspect-[3/4] w-full items-center justify-center rounded-lg bg-[#292821] text-4xl text-[#D9B26F]">▤</div>}
                      <p className="mt-3 line-clamp-2 font-serif text-base">{book.title || "Untitled book"}</p>
                      <p className="mt-1 text-[10px] text-[#A7A197]">{book._id === selectedBook?._id ? "Currently open" : "Open this book →"}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-8 rounded-2xl border border-white/[0.09] bg-[#191918] p-8 text-sm text-[#A7A197]">No books were passed to this dashboard. Your library data is still available in the reader.</div>
              )}
            </div>
          </main>
        )}

        {activeView === "Settings" && (
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl px-5 py-6 sm:px-8 sm:py-9">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#D9B26F]">Make it yours</p>
              <h1 className="mt-2 font-serif text-4xl">Reading settings<span className="text-[#D9B26F]">.</span></h1>
              <p className="mt-2 text-sm text-[#A7A197]">A few details about your reading ritual.</p>
              <div className="mt-8 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.09] bg-[#191918] px-5">
                <div className="flex items-center justify-between gap-4 py-5">
                  <div><p className="text-sm">Daily reading goal</p><p className="mt-1 text-xs text-[#A7A197]">Your current target is 20 minutes each day.</p></div>
                  <span className="font-serif text-xl text-[#E8C783]">20 min</span>
                </div>
                <div className="flex items-center justify-between gap-4 py-5">
                  <div><p className="text-sm">Dashboard theme</p><p className="mt-1 text-xs text-[#A7A197]">Warm charcoal with muted gold accents.</p></div>
                  <span className="h-7 w-16 rounded-full border border-[#D9B26F]/40 bg-gradient-to-r from-[#151515] to-[#D9B26F]" />
                </div>
                <div className="py-5"><p className="text-sm">Reading activity storage</p><p className="mt-1 text-xs leading-relaxed text-[#A7A197]">This dashboard uses the existing localStorage activity in this browser. It does not sync reading time across devices.</p></div>
              </div>
              <button onClick={() => setActiveView("Dashboard")} className="mt-5 rounded-full bg-[#D9B26F] px-5 py-2.5 text-sm text-[#17130C] hover:bg-[#E6C98E]">Back to dashboard</button>
            </div>
          </main>
        )}
      </div>
      </div>
    </>
  );
}
