const GRADIENTS = [
  "from-[#ee7a2c] to-[#b52d17]",
  "from-[#1c5a63] to-[#0b2229]",
  "from-[#e03a3a] to-[#8c1522]",
  "from-[#6a4cc4] to-[#2c1d63]",
  "from-[#2fa37a] to-[#0f4a3a]",
];

export function BookCover({ book, className = "" }) {
  const index = (book?.title || "").length % GRADIENTS.length;

  if (book?.coverUrl) {
    return (
      <img
        src={book.coverUrl}
        alt={book.title || "Book cover"}
        className={`object-cover shadow-[0_14px_30px_rgba(0,0,0,0.35)] ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex items-end bg-gradient-to-br ${GRADIENTS[index]} p-3 font-lora font-bold leading-tight text-white shadow-[0_14px_30px_rgba(0,0,0,0.35)] ${className}`}
    >
      {book?.title}
    </div>
  );
}

export default BookCover;