import { photoUrl } from "@/lib/photos";

// 人のアイコン。写真を設定していればその写真、なければ名前の1文字目を、人ごとに決まった色の上に出す。
// 色を決めるのはここだけ。アイコンを出す画面は、必ずこの部品を使う（画面ごとに色がちがわないように）

// 白い文字が読める濃さ（コントラスト 4.5 以上）の色だけ。明るい画面でも暗い画面でも同じ色を使う
const COLORS = ["#2f7175", "#4666a8", "#80569a", "#a84e62", "#8c6220", "#46774f"]; // 青緑・青・紫・えんじ・黄土・緑

// ユーザーの ID から決めるので、同じ人はいつも同じ色になる
function avatarColor(userId: string) {
  let h = 0;
  for (const ch of userId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

// photo は保存した場所（パス）。まだ送っていない写真を見せる時は、かわりに preview に URL を渡す。
// 大きさと文字の大きさは className で渡す（例："h-9 w-9 text-sm"）
export default function Avatar({ userId, name, photo, preview, className }: { userId: string; name: string; photo?: string | null; preview?: string; className: string }) {
  const src = preview ?? (photo ? photoUrl(photo) : null);
  return (
    <div
      aria-hidden // すぐ横に名前があるので、読み上げでは飛ばす
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white ${className}`}
      style={{ backgroundColor: avatarColor(userId) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        [...name][0]
      )}
    </div>
  );
}
