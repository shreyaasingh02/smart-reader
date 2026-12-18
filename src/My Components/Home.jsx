import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL, authHeaders, markBookOpened, onBecameVisible } from "../lib/activity";
import AddBookModal from "./AddBookModal";
import Library from "../cozy/Library";

const started = (b) => (b.lastPage || 1) > 1;
const pct = (b) => (b.totalPages && started(b) ? Math.min(100, Math.round((b.lastPage / b.totalPages) * 100)) : 0);

export default function Home() {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [showAdd, setShowAdd] = useState(false);

  const loadBooks = async () => {
    try {
      const res = await fetch(`${API_URL}/api/books`, { headers: authHeaders(false) });
      if (res.status === 401) return navigate("/login");
      const data = await res.json();
      setBooks(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log("Could not load books", error);
    }
  };

  useEffect(() => {
    loadBooks();
    return onBecameVisible(loadBooks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async (book) => {
    localStorage.setItem("lastBookId", book._id);
    await markBookOpened(book._id);
    navigate("/reader");
  };

  const remove = async (book) => {
    if (!window.confirm(`Remove “${book.title}” from your library?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/books/${book._id}`, { method: "DELETE", headers: authHeaders(false) });
      if (!res.ok) throw new Error();
      setBooks((prev) => prev.filter((b) => b._id !== book._id));
      if (localStorage.getItem("lastBookId") === book._id) localStorage.removeItem("lastBookId");
    } catch {
      window.alert("Could not delete the book. Please try again.");
    }
  };

  // Finished books that were last read in the current month
  const month = new Date().toDateString().slice(4, 7) + new Date().getFullYear();
  const finished = books.filter((b) => {
    const d = new Date(b.lastReadAt || 0);
    return pct(b) === 100 && d.toDateString().slice(4, 7) + d.getFullYear() === month;
  }).length;

  return (
    <>
      <Library
        books={books.map((b) => ({ ...b, progress: pct(b) }))}
        booksThisMonth={finished || null}
        onOpen={open}
        onAdd={() => setShowAdd(true)}
        onRemove={remove}
      />
      {showAdd && (
        <div className="cz-modal">
        <AddBookModal
          onClose={() => setShowAdd(false)}
          onAdded={() => {
            setShowAdd(false);
            loadBooks();
          }}
        />
        </div>
      )}
    </>
  );
}
