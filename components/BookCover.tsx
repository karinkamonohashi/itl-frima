// 写真の代わりに、色付きの「本の表紙」を描く
export default function BookCover({
  title,
  color,
  size = "md",
}: {
  title: string;
  color: string;
  size?: "md" | "lg";
}) {
  return (
    <div
      className="relative flex aspect-[3/4] w-full items-center overflow-hidden rounded-md shadow-sm"
      style={{ background: color }}
    >
      <div className="absolute inset-y-0 left-0 w-[8%] bg-black/20" />
      <p
        className={`relative px-[14%] font-bold leading-snug text-white ${
          size === "lg" ? "text-2xl" : "text-sm"
        }`}
      >
        {title}
      </p>
      <div className="absolute bottom-[10%] left-[14%] right-[14%] h-px bg-white/40" />
    </div>
  );
}
