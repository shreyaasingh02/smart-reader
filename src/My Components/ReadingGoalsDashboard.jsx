import React from "react";

const DAILY_GOAL_MINUTES = 20;
const DAILY_GOAL_SECONDS = DAILY_GOAL_MINUTES * 60;

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getTodayForDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getStorageKey = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const identity = user._id || user.id || user.email || "guest";
    return `smartReaderActivity_${identity}`;
  } catch {
    return "smartReaderActivity_guest";
  }
};

const loadActivity = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
};

const getStreak = (activity) => {
  const today = getToday();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  let cursor = activity[today]?.seconds > 0 ? new Date() : yesterday;
  let streak = 0;

  while (true) {
    const key = getTodayForDate(cursor);
    if (!activity[key] || activity[key].seconds <= 0) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
};

const getBestStreak = (activity) => {
  const dates = Object.keys(activity)
    .filter((date) => activity[date]?.seconds > 0)
    .sort();

  let best = 0;
  let current = 0;
  let previousDate = null;

  dates.forEach((date) => {
    const currentDate = new Date(`${date}T12:00:00`);
    if (previousDate) {
      const difference =
        (currentDate - previousDate) / (1000 * 60 * 60 * 24);
      current = difference === 1 ? current + 1 : 1;
    } else {
      current = 1;
    }
    best = Math.max(best, current);
    previousDate = currentDate;
  });

  return best;
};

const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes === 0) return `${remainingSeconds}s`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

export default function ReadingGoalsDashboard({ isReading = false }) {
  const storageKey = getStorageKey();
  const [activity, setActivity] = React.useState(() => loadActivity(storageKey));

  React.useEffect(() => {
    setActivity(loadActivity(storageKey));
  }, [storageKey]);

  React.useEffect(() => {
    if (!isReading) return undefined;

    const timer = setInterval(() => {
      setActivity((previous) => {
        const updated = { ...previous };
        const today = getToday();
        updated[today] = {
          seconds: (updated[today]?.seconds || 0) + 10,
        };
        localStorage.setItem(storageKey, JSON.stringify(updated));
        return updated;
      });
    }, 10000);

    return () => clearInterval(timer);
  }, [isReading, storageKey]);

  const todaySeconds = activity[getToday()]?.seconds || 0;
  const progress = Math.min(
    100,
    Math.round((todaySeconds / DAILY_GOAL_SECONDS) * 100)
  );

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = getTodayForDate(date);
    return {
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      seconds: activity[key]?.seconds || 0,
      date: key,
    };
  });

  const maxSeconds = Math.max(
    DAILY_GOAL_SECONDS,
    ...weeklyActivity.map((day) => day.seconds)
  );

  return (
    <section className="relative w-full overflow-hidden rounded-[24px] border border-[#383838] bg-[#1D1D1D] p-5 text-[#F5E6C8] shadow-[0_18px_45px_rgba(0,0,0,0.24)] sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#D9B26F]/[0.05] blur-3xl" />

      <header className="relative mb-6 flex items-start justify-between gap-3">
        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.24em] text-[#D9B26F]">
            Your reading journey
          </p>
          <h2 className="font-lora text-2xl font-semibold leading-tight sm:text-[28px]">
            Reading Goals
          </h2>
          <p className="mt-2 text-sm text-[#B4B4B4]">
            Build a little reading ritual, every day.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#D9B26F]/20 bg-[#2D2A24] px-3 py-2 text-[11px] text-[#E8D2A9]">
          <span className={`h-2 w-2 rounded-full ${isReading ? "bg-[#D9B26F] animate-pulse" : "bg-[#777]"}`} />
          {isReading ? "Session active" : "Session paused"}
        </span>
      </header>

      <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-white/[0.055] bg-[#252525] p-4">
          <div className="flex items-center justify-between text-xs text-[#B4B4B4]">
            <span>Today's reading</span><span className="text-lg text-[#D9B26F]">◷</span>
          </div>
          <p className="mt-4 font-lora text-3xl font-semibold text-[#F5E6C8]">{formatTime(todaySeconds)}</p>
          <p className="mt-2 text-[11px] text-[#8E8E8E]">Time spent today</p>
        </article>

        <article className="rounded-2xl border border-white/[0.055] bg-[#252525] p-4">
          <div className="flex items-center justify-between text-xs text-[#B4B4B4]">
            <span>Current streak</span><span className="text-lg">♨</span>
          </div>
          <p className="mt-4 font-lora text-3xl font-semibold">{getStreak(activity)} <span className="text-sm font-normal text-[#B4B4B4]">days</span></p>
          <p className="mt-2 text-[11px] text-[#8E8E8E]">Keep the rhythm going</p>
        </article>

        <article className="rounded-2xl border border-white/[0.055] bg-[#252525] p-4">
          <div className="flex items-center justify-between text-xs text-[#B4B4B4]">
            <span>Personal best</span><span className="text-lg text-[#D9B26F]">♛</span>
          </div>
          <p className="mt-4 font-lora text-3xl font-semibold">{getBestStreak(activity)} <span className="text-sm font-normal text-[#B4B4B4]">days</span></p>
          <p className="mt-2 text-[11px] text-[#8E8E8E]">Your best reading streak</p>
        </article>
      </div>

      <article className="relative mt-4 rounded-2xl border border-[#D9B26F]/25 bg-[#29251F] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D9B26F]">Today's intention</p>
            <h3 className="mt-2 font-lora text-xl font-semibold">Make room for a good book.</h3>
            <p className="mt-1 text-xs text-[#B4B4B4]">Your daily goal is {DAILY_GOAL_MINUTES} minutes.</p>
          </div>
          <div className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center rounded-full border border-[#D9B26F]/45 bg-[#1D1D1D]">
            <span className="font-lora text-lg font-semibold text-[#D9B26F]">{progress}%</span>
            <span className="text-[8px] uppercase tracking-wider text-[#B4B4B4]">Done</span>
          </div>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#151515]">
          <div className="h-full rounded-full bg-gradient-to-r from-[#A97835] to-[#E4C17F] transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#B4B4B4]">
            {todaySeconds >= DAILY_GOAL_SECONDS ? "Daily goal completed — lovely work!" : `${formatTime(Math.max(0, DAILY_GOAL_SECONDS - todaySeconds))} left to reach your goal`}
          </span>
          <span className="text-[#D9B26F]">{formatTime(todaySeconds)} / 20 min</span>
        </div>
      </article>

      <article className="relative mt-4 rounded-2xl border border-white/[0.055] bg-[#222222] p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h3 className="font-lora text-lg font-semibold">Your reading week</h3>
            <p className="mt-1 text-xs text-[#929292]">A glimpse of your last seven days.</p>
          </div>
          <span className="rounded-full border border-[#D9B26F]/20 px-3 py-1 text-[9px] uppercase tracking-[0.18em] text-[#D9B26F]">7 days</span>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-2 sm:gap-3">
          {weeklyActivity.map((day) => {
            const barHeight = day.seconds > 0 ? Math.max(9, (day.seconds / maxSeconds) * 100) : 0;
            return (
              <div key={day.date} className="flex min-w-0 flex-col items-center">
                <span className="text-[10px] text-[#B4B4B4]">{day.label}</span>
                <div className="mt-3 flex h-24 w-full items-end rounded-lg border border-white/[0.035] bg-[#171717] p-1">
                  <div className="w-full rounded-md bg-gradient-to-t from-[#A97835] to-[#E4C17F] transition-all duration-500" style={{ height: `${barHeight}%` }} />
                </div>
                <span className="mt-2 text-center text-[9px] text-[#929292]">{day.seconds > 0 ? formatTime(day.seconds) : "—"}</span>
              </div>
            );
          })}
        </div>
      </article>

      <p className="relative mt-5 text-center text-[9px] uppercase tracking-[0.2em] text-[#686868]">
        Smart Reader · One page at a time
      </p>
    </section>
  );
}
