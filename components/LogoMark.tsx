// iTLフリマのマーク：値札に「iTL」（i だけ赤）。
// 文字は図形で描く（どの端末でも同じ形）。決まり：線の太さはぜんぶ 8、高さは 35 でそろえる、角の丸みは 1.5、文字の間は 6。
// 大学のロゴとはちがう形にする（ななめの切りこみは入れない）
// ブラウザのタブ（app/icon.svg）と、スマホのホーム画面（app/apple-icon.png）も同じ絵

// 文字の位置（横 64・縦 35 の箱の中）
type Box = [number, number, number, number]; // 左・上・横・縦
const I: Box[] = [[0, 0, 8, 8], [0, 12, 8, 23]];
const TL: Box[] = [[14, 0, 24, 8], [22, 0, 8, 35], [44, 0, 8, 35], [44, 27, 20, 8]];
// 値札の中に、文字の箱をおさめる
const LETTERS = "translate(34.5 32) scale(.37) translate(-32 -17.5)";
const TAG = "M15 21h30a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H15l-8-11z";

function Letters({ iCls, tlCls, iFill, tlFill }: { iCls?: string; tlCls?: string; iFill?: string; tlFill?: string }) {
  const r = ([x, y, w, h]: Box, cls?: string, fill?: string) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="1.5" className={cls} fill={fill} />
  );
  return (
    <g transform={LETTERS}>
      {I.map((b) => r(b, iCls, iFill))}
      {TL.map((b) => r(b, tlCls, tlFill))}
    </g>
  );
}

// 四角のアイコン（黒い四角に白い値札）
export default function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="15" fill="#161616" />
      <g transform="rotate(-18 32 32)">
        <path d={TAG} fill="#fff" />
        <circle cx="16" cy="32" r="3" fill="#161616" />
        <Letters iFill="#e0283f" tlFill="#161616" />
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
        <path d={TAG} className="fill-zinc-900 dark:fill-white" />
        <circle cx="16" cy="32" r="3" className="fill-surface" />
        <Letters iCls="fill-[#ff4d5e] dark:fill-[#e0283f]" tlCls="fill-surface" />
      </g>
    </svg>
  );
}
