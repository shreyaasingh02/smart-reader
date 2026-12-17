import React, { useEffect, useState } from "react";

const getKey = (bookId) => `smartReaderBookTime_${bookId}`;

export default function BookSpecificReadingStats({ book }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!book?._id) {
      setSeconds(0);
      return undefined;
    }

    const refresh = () => {
      setSeconds(Number(localStorage.getItem(getKey(book._id)) || 0));
    };

    refresh();
    const interval = setInterval(refresh, 1000);
    return () => clearInterval(interval);
  }, [book?._id]);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const page = book?.lastPage || 1;
  const totalPages = book?.totalPages || 0;
  const pageProgress = totalPages
    ? Math.min(100, Math.round((page / totalPages) * 100))
    : 0;

  return (
    <section className="relative w-full overflow-hidden rounded-[24px] border border-[#383838] bg-[#1D1D1D] p-5 text-[#F5E6C8] shadow-[0_18px_45px_rgba(0,0,0,0.24)] sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#D9B26F]/[0.05] blur-3xl" />

      <header className="relative mb-6">
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.24em] text-[#D9B26F]">Your personal library</p>
        <h2 className="font-lora text-2xl font-semibold leading-tight sm:text-[28px]">
          Currently <span className="text-[#D9B26F]">Reading</span>
        </h2>
        <p className="mt-2 text-sm text-[#B4B4B4]">Every book has its own journey.</p>
      </header>

      {book ? (
        <>
          <article className="relative overflow-hidden rounded-2xl border border-[#D9B26F]/20 bg-[#29251F] p-4 sm:p-5">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="shrink-0 rounded-lg border border-[#D9B26F]/25 bg-[#171717] p-1.5 shadow-lg">
                {book.coverUrl ? (
                  <img src={book.coverUrl} alt={book.title || "Book cover"} className="h-32 w-[88px] rounded-md object-cover sm:h-40 sm:w-28" />
                ) : (
                  <div className="flex h-32 w-[88px] items-center justify-center rounded-md bg-[#2D2D2D] text-3xl text-[#D9B26F]">▤</div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#D9B26F]">Selected book</p>
                <h3 className="mt-3 break-words font-lora text-xl font-semibold leading-snug sm:text-2xl">{book.title || "Untitled book"}</h3>
                <p className="mt-3 text-xs leading-relaxed text-[#B4B4B4]">Your reading time and page progress, just for this title.</p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D9B26F]/20 bg-[#1D1D1D] px-3 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D9B26F]" />
                  <span className="text-[10px] text-[#E8D2A9]">Progress saved</span>
                </div>
              </div>
            </div>
          </article>

          <article className="relative mt-4 rounded-2xl border border-[#D9B26F]/25 bg-[#29251F] p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#B4B4B4]">Time with this book</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <p className="font-lora text-4xl font-semibold tracking-tight text-[#D9B26F] sm:text-5xl">
                {hours > 0 ? `${hours}h ` : ""}{minutes}<span className="ml-1 text-base font-normal text-[#B4B4B4]">min</span>
              </p>
              <span className="pb-1 text-xs text-[#B4B4B4]">{remainingSeconds}s</span>
            </div>
            <p className="mt-3 text-[11px] text-[#929292]">Recorded in this browser for this book.</p>
          </article>

          <article className="relative mt-4 rounded-2xl border border-white/[0.055] bg-[#252525] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#B4B4B4]">Reading progress</p>
                <p className="mt-2 font-lora text-2xl font-semibold">
                  Page {page}{totalPages > 0 && <span className="text-base font-normal text-[#929292]"> / {totalPages}</span>}
                </p>
              </div>
              {totalPages > 0 && <span className="font-lora text-xl text-[#D9B26F]">{pageProgress}%</span>}
            </div>

            {totalPages > 0 ? (
              <>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#151515]">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#A97835] to-[#E4C17F] transition-all duration-500" style={{ width: `${pageProgress}%` }} />
                </div>
                <p className="mt-3 text-[11px] text-[#929292]">{Math.max(0, totalPages - page)} pages remaining</p>
              </>
            ) : (
              <p className="mt-3 text-[11px] text-[#929292]">Page total will appear when available.</p>
            )}
          </article>
        </>
      ) : (
        <div className="relative rounded-2xl border border-dashed border-[#D9B26F]/25 bg-[#252525] px-5 py-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#D9B26F]/20 bg-[#1D1D1D] text-2xl text-[#D9B26F]">▤</div>
          <h3 className="mt-5 font-lora text-xl">Your next chapter awaits</h3>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-[#B4B4B4]">Select a book from your library to see its reading time and progress.</p>
        </div>
      )}

      <p className="relative mt-5 text-center text-[9px] uppercase tracking-[0.2em] text-[#686868]">Every book · Its own story</p>
    </section>
  );
}
