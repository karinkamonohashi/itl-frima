// iTLフリマのマーク：黒い四角に、白い値札。値札には「iTL」（i だけ赤）、ひもを通す穴は黒。
// ブラウザのタブ（app/icon.svg）と、スマホのホーム画面（app/apple-icon.png）も同じ絵。
// 文字は図形で描いてあるので、どの端末でも同じ形に見える
export default function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="15" fill="#161616" />
      <g transform="rotate(-18 32 32)">
        <path d="M15 21h30a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H15l-8-11z" fill="#fff" />
        <circle cx="16" cy="32" r="3" fill="#161616" />
        <g transform="translate(35.5 32) scale(.36) translate(-34.5 -30)" fill="#161616">
          <circle cx="15" cy="15" r="5" fill="#e0283f" />
          <rect x="11" y="23" width="8" height="27" rx="4" fill="#e0283f" />
          <rect x="22" y="23" width="21" height="8" rx="3" />
          <rect x="28.5" y="23" width="8" height="27" rx="3" />
          <rect x="46" y="23" width="8" height="27" rx="3" />
          <rect x="46" y="42" width="13" height="8" rx="3" />
        </g>
      </g>
    </svg>
  );
}

// ヘッダー用：四角のわくなしで、値札だけを大きく出す。
// 明るい表示は黒い値札、暗い表示は白い値札。文字と穴はヘッダーの背景の色でぬく
export function LogoTag({ className = "h-10 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="7 15 47 34" className={className} aria-hidden>
      <g transform="rotate(-18 32 32)">
        <path d="M15 21h30a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H15l-8-11z" className="fill-zinc-900 dark:fill-white" />
        <circle cx="16" cy="32" r="3" className="fill-surface" />
        <g transform="translate(35.5 32) scale(.36) translate(-34.5 -30)">
          <g className="fill-[#ff4d5e] dark:fill-[#e0283f]">
            <circle cx="15" cy="15" r="5" />
            <rect x="11" y="23" width="8" height="27" rx="4" />
          </g>
          <g className="fill-surface">
            <rect x="22" y="23" width="21" height="8" rx="3" />
            <rect x="28.5" y="23" width="8" height="27" rx="3" />
            <rect x="46" y="23" width="8" height="27" rx="3" />
            <rect x="46" y="42" width="13" height="8" rx="3" />
          </g>
        </g>
      </g>
    </svg>
  );
}
