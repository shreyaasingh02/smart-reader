
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

export const Dashboard = () => {
    const navigate = useNavigate();

    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [currentBookId, setCurrentBookId] = useState(
        localStorage.getItem("lastBookId")
    );

    const user = JSON.parse(localStorage.getItem("user") || "{}");

    useEffect(() => {
        const fetchBooks = async () => {
            try {
                const token = localStorage.getItem("token");

                const response = await fetch(`${API_URL}/api/books`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const data = await response.json();

                if (response.status === 401) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    localStorage.removeItem("lastBookId");
                    navigate("/login");
                    return;
                }

                if (!response.ok) {
                    throw new Error(data.message || "Unable to load books");
                }

                setBooks(Array.isArray(data) ? data : data.books || []);

            } catch (err) {
                console.error(err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchBooks();
    }, [navigate]);

    const openBook = (book) => {
        localStorage.setItem("lastBookId", book._id);
        setCurrentBookId(book._id);
        navigate("/reader");
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("lastBookId");
        navigate("/login");
    };

    const getProgress = (book) => {
        const page = Number(book.lastPage || 1);
        const total = Number(book.totalPages || 0);

        if (!total) return 0;

        return Math.min(100, Math.round((page / total) * 100));
    };

    const currentBook = books.find(
        (book) => book._id === currentBookId
    );

    const filteredBooks = books.filter((book) =>
        book.title?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-[#171715] text-[#EDE6D9] flex font-sans">

            {/* LEFT SIDEBAR */}
            <aside className="hidden md:flex w-[250px] shrink-0 flex-col border-r border-[#343129] bg-[#201F1C] px-6 py-8">

                <div className="flex items-center gap-3 mb-14">
                    <div className="w-10 h-10 rounded-xl bg-[#D9B26F] flex items-center justify-center">
                        <span className="text-[#171715] text-xl">✦</span>
                    </div>

                    <div>
                        <h1 className="text-xl tracking-wide font-serif">
                            Smart Reader
                        </h1>
                        <p className="text-[10px] tracking-[3px] text-[#A89A7D] uppercase">
                            Your reading space
                        </p>
                    </div>
                </div>

                <p className="text-[10px] uppercase tracking-[2px] text-[#8F8778] mb-4">
                    Your space
                </p>

                <nav className="space-y-2">

                    <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#393329] text-[#E8C995] text-sm text-left">
                        <span>▤</span>
                        My Library
                    </button>

                    <button
                        onClick={() => currentBook && openBook(currentBook)}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#B8B0A3] hover:bg-[#302E29] hover:text-white transition text-sm text-left"
                    >
                        <span>◫</span>
                        Continue Reading
                    </button>

                    <button
                        onClick={() => currentBook && openBook(currentBook)}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#B8B0A3] hover:bg-[#302E29] hover:text-white transition text-sm text-left"
                    >
                        <span>◷</span>
                        Open Reader
                    </button>
                </nav>

                <div className="border-t border-[#39352D] my-7" />

                <p className="text-[10px] uppercase tracking-[2px] text-[#8F8778] mb-4">
                    Your collection
                </p>

                <div className="space-y-3 text-sm text-[#B8B0A3]">
                    <button
                        onClick={() => setSearch("")}
                        className="block hover:text-[#D9B26F] transition"
                    >
                        All Books
                    </button>

                    <button
                        onClick={() => setSearch("")}
                        className="block hover:text-[#D9B26F] transition"
                    >
                        Recently Added
                    </button>
                </div>

                <div className="mt-auto rounded-2xl bg-[#292720] border border-[#3B372D] p-4">
                    <div className="text-[#D9B26F] text-lg mb-2">✧</div>
                    <p className="font-serif text-base">A little reading every day.</p>
                    <p className="text-xs text-[#A89F90] mt-2 leading-5">
                        Make time for the stories that matter.
                    </p>
                </div>

                <button
                    onClick={logout}
                    className="mt-6 text-left text-sm text-[#A89F90] hover:text-red-300 transition"
                >
                    ↗ Log out
                </button>
            </aside>

            {/* MAIN CONTENT */}
            <main className="flex-1 min-w-0">

                {/* TOP BAR */}
                <header className="h-[76px] border-b border-[#343129] flex items-center justify-between px-5 md:px-10">

                    <div className="md:hidden font-serif text-lg">
                        <span className="text-[#D9B26F]">✦</span> Smart Reader
                    </div>

                    <div className="hidden md:block text-sm text-[#A89F90]">
                        Your personal reading library
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="w-9 h-9 rounded-full bg-[#393329] flex items-center justify-center text-[#E5C58E]">
                            {user?.name?.charAt(0)?.toUpperCase() || "R"}
                        </div>
                    </div>
                </header>

                <div className="max-w-[1250px] mx-auto px-5 md:px-10 py-10 animate-[fadeIn_.6s_ease-out]">

                    {/* WELCOME */}
                    <section className="mb-10">
                        <p className="uppercase text-[10px] tracking-[3px] text-[#D9B26F] mb-3">
                            A moment for yourself
                        </p>

                        <h2 className="text-3xl md:text-5xl font-serif font-normal leading-tight">
                            {user?.name
                                ? `Welcome back, ${user.name}.`
                                : "Welcome to your library."}
                        </h2>

                        <p className="text-[#A89F90] mt-3 text-sm md:text-base">
                            Find your next chapter, or continue an old favourite.
                        </p>
                    </section>

                    {/* CONTINUE READING */}
                    {currentBook && (
                        <section className="mb-14">

                            <div className="flex items-center gap-3 mb-5">
                                <h3 className="font-serif text-xl md:text-2xl">
                                    Continue reading
                                </h3>

                                <span className="text-[9px] tracking-wider uppercase bg-[#393329] text-[#D9B26F] px-3 py-1 rounded-full">
                                    Current book
                                </span>
                            </div>

                            <div className="relative overflow-hidden rounded-2xl border border-[#49402F] bg-[#25231E] p-5 md:p-7 flex flex-col sm:flex-row gap-6 items-center">

                                <div className="absolute -right-20 -top-24 w-72 h-72 rounded-full bg-[#D9B26F]/5 blur-3xl pointer-events-none" />

                                <img
                                    src={currentBook.coverUrl}
                                    alt={currentBook.title}
                                    className="relative w-28 h-40 object-cover rounded-md shadow-2xl"
                                />

                                <div className="relative flex-1 text-center sm:text-left w-full">

                                    <p className="text-[10px] uppercase tracking-[2px] text-[#D9B26F] mb-2">
                                        Pick up where you left off
                                    </p>

                                    <h3 className="font-serif text-2xl md:text-3xl">
                                        {currentBook.title}
                                    </h3>

                                    <p className="text-sm text-[#A89F90] mt-3">
                                        Page {currentBook.lastPage || 1}
                                        {currentBook.totalPages
                                            ? ` of ${currentBook.totalPages}`
                                            : ""}
                                    </p>

                                    <div className="max-w-md h-[3px] bg-[#494337] rounded-full mt-5 overflow-hidden">
                                        <div
                                            className="h-full bg-[#D9B26F] rounded-full transition-all duration-700"
                                            style={{ width: `${getProgress(currentBook)}%` }}
                                        />
                                    </div>

                                    <p className="text-xs text-[#A89F90] mt-2">
                                        {getProgress(currentBook)}% completed
                                    </p>
                                </div>

                                <button
                                    onClick={() => openBook(currentBook)}
                                    className="relative shrink-0 rounded-full bg-[#D9B26F] text-[#201F1C] px-7 py-3 text-sm font-medium hover:bg-[#E9CA98] hover:-translate-y-0.5 transition duration-300"
                                >
                                    Continue Reading →
                                </button>
                            </div>
                        </section>
                    )}

                    {/* BOOKSHELF HEADER */}
                    <section>

                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-7">

                            <div>
                                <p className="text-[10px] uppercase tracking-[3px] text-[#D9B26F] mb-2">
                                    Your collection
                                </p>

                                <h3 className="font-serif text-2xl md:text-3xl">
                                    Your bookshelf
                                </h3>

                                <p className="text-sm text-[#A89F90] mt-2">
                                    {books.length} {books.length === 1 ? "book" : "books"} in your library
                                </p>
                            </div>

                            <input
                                type="text"
                                placeholder="Find a book..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full sm:w-64 bg-[#24231F] border border-[#403C32] rounded-full px-5 py-3 text-sm outline-none focus:border-[#D9B26F] transition"
                            />
                        </div>

                        {loading ? (
                            <div className="py-20 text-center text-[#A89F90]">
                                Opening your bookshelf...
                            </div>
                        ) : error ? (
                            <div className="py-20 text-center text-red-300">
                                {error}
                            </div>
                        ) : filteredBooks.length === 0 ? (
                            <div className="py-20 text-center border border-dashed border-[#494337] rounded-2xl">
                                <div className="text-4xl mb-4">📖</div>
                                <h3 className="font-serif text-xl">
                                    {search ? "No books found" : "Your bookshelf is waiting"}
                                </h3>
                                <p className="text-sm text-[#A89F90] mt-2">
                                    {search
                                        ? "Try a different title."
                                        : "Your uploaded books will appear here."}
                                </p>
                                <button
                                    onClick={() => navigate("/reader")}
                                    className="mt-5 text-[#D9B26F] text-sm hover:underline"
                                >
                                    Open reader to add a book →
                                </button>
                            </div>
                        ) : (

                            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">

                                {filteredBooks.map((book, index) => {
                                    const isCurrent = book._id === currentBookId;
                                    const progress = getProgress(book);

                                    return (
                                        <button
                                            key={book._id}
                                            onClick={() => openBook(book)}
                                            style={{ animationDelay: `${index * 70}ms` }}
                                            className="group text-left animate-[fadeIn_.5s_ease-out_both]"
                                        >

                                            <div className={`relative aspect-[3/4] overflow-hidden rounded-lg bg-[#292720] transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl ${
                                                isCurrent
                                                    ? "ring-2 ring-[#D9B26F]"
                                                    : "ring-1 ring-[#454033] group-hover:ring-[#D9B26F]/60"
                                            }`}>

                                                {book.coverUrl ? (
                                                    <img
                                                        src={book.coverUrl}
                                                        alt={book.title}
                                                        loading="lazy"
                                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="h-full flex items-center justify-center p-4 text-center font-serif text-[#D9B26F]">
                                                        {book.title}
                                                    </div>
                                                )}

                                                {isCurrent && (
                                                    <div className="absolute top-3 left-3 bg-[#D9B26F] text-[#201F1C] px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider font-semibold">
                                                        Currently reading
                                                    </div>
                                                )}

                                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40">
                                                    <div
                                                        className="h-full bg-[#D9B26F] transition-all duration-700"
                                                        style={{ width: `${progress}%` }}
                                                    />
                                                </div>
                                            </div>

                                            <h4 className="font-serif text-base mt-4 leading-6 text-[#EDE6D9] group-hover:text-[#D9B26F] transition line-clamp-2">
                                                {book.title}
                                            </h4>

                                            <p className="text-xs text-[#8F8778] mt-1">
                                                {progress > 0
                                                    ? `${progress}% read`
                                                    : "Ready to begin"}
                                            </p>

                                        </button>
                                    );
                                })}

                            </div>
                        )}
                    </section>

                    <footer className="mt-20 pt-6 border-t border-[#343129] text-center text-xs text-[#777064]">
                        Made for the love of reading.
                    </footer>

                </div>
            </main>
        </div>
    );
};

export default Dashboard;
