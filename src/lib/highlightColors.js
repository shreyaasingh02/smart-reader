// 5 highlight colours, each with a category. The old 4 colours keep working
// (yellow / green / blue / pink), purple is new.
export const HIGHLIGHT_COLORS = [
  { hex: "#FFF176", label: "Important", emoji: "⭐" },
  { hex: "#A5D6A7", label: "Life lesson", emoji: "🌱" },
  { hex: "#CE93D8", label: "Impressive", emoji: "✨" },
  { hex: "#F48FB1", label: "Funny", emoji: "😄" },
  { hex: "#90CAF9", label: "Never knew this", emoji: "🤯" },
];

export const colorInfo = (hex) =>
  HIGHLIGHT_COLORS.find((c) => c.hex.toLowerCase() === String(hex || "").toLowerCase());