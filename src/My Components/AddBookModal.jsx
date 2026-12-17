import { useState } from "react";
import { API_URL, authHeaders } from "../lib/activity";
import { generateCover } from "../lib/generateCover";

const inputCls =
  "w-full rounded-xl border border-line bg-panel px-3 py-2 text-ink outline-none focus:border-gold [color-scheme:dark_light]";

export default function AddBookModal({ onClose, onAdded }) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pickFile = (e) => {
    const f = e.target.files[0];
    setFile(f || null);
    if (f && !title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "));
  };

  const submit = async () => {
    if (!file) return setError("Please choose a PDF first");
    if (startDate && endDate && endDate < startDate) return setError("The finish date is before the start date");

    setBusy(true);
    setError("");
    try {
      const { blob, numPages } = await generateCover(file);
      const form = new FormData();
      form.append("pdf", file);
      form.append("cover", blob, `${file.name}.jpg`);
      if (title.trim()) form.append("title", title.trim());
      if (startDate) form.append("startDate", startDate);
      if (endDate) form.append("endDate", endDate);

      const res = await fetch(`${API_URL}/api/books`, {
        method: "POST",
        headers: authHeaders(false),
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");

      // Fill in the total pages straight away, so progress works before the first open
      if (data.book?._id && numPages) {
        await fetch(`${API_URL}/api/books/${data.book._id}/total-pages`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ totalPages: numPages }),
        }).catch(() => {});
      }
      onAdded();
    } catch (err) {
      setError(err.message || "Upload failed");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-3xl border border-line bg-card p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-lora text-2xl font-semibold">Add a new book 📚</h3>

        <label className="flex flex-col gap-1 text-sm text-mute">
          Book file (PDF)
          <input type="file" accept="application/pdf" onChange={pickFile} className={inputCls} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-mute">
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book title" className={inputCls} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm text-mute">
            Start date
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
          </label>
          <label className="flex flex-col gap-1 text-sm text-mute">
            Finish by
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputCls} />
          </label>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <button
            onClick={submit}
            disabled={busy}
            className="rounded-full bg-gradient-to-r from-gold2 to-gold px-6 py-3 font-semibold text-on disabled:opacity-60"
          >
            {busy ? "Adding…" : "Add book"}
          </button>
          <button onClick={onClose} disabled={busy} className="rounded-full border border-line px-6 py-3 font-medium hover:bg-panel">
            No, everything is fine
          </button>
        </div>
      </div>
    </div>
  );
}