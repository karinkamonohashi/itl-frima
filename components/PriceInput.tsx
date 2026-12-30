"use client";

// 値段を入れる欄。左に ¥、右に大きめの数字。
// type="number" は、上下の矢印が出たり、スクロールで値段が変わったりするので使わない。
// 値は入力欄がそのまま持つ（エラーの時に、書いた内容を戻すしくみと合わせるため）

const MAX = 100000;

// 数字だけを残す。全角（５００）は半角に直し、「1,500円」のような貼り付けも 1500 にする
function onlyDigits(s: string) {
  return s
    .normalize("NFKC")
    .replace(/\..*$/, "") // 500.00 が 50000 にならないように、小数点から後ろは捨てる
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 6);
}

export default function PriceInput({ name, defaultValue, placeholder, tooBig }: { name: string; defaultValue?: number; placeholder?: string; tooBig: string }) {
  const clean = (el: HTMLInputElement) => {
    const v = onlyDigits(el.value);
    if (v !== el.value) el.value = v;
    el.setCustomValidity(Number(v) > MAX ? tooBig : "");
  };
  return (
    <div className="mt-2 flex h-14 items-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 focus-within:outline-2 focus-within:outline-brand-700 dark:border-zinc-700 dark:bg-zinc-900 dark:focus-within:outline-brand-400">
      <span className="text-2xl font-semibold text-zinc-500" aria-hidden>
        ¥
      </span>
      <input
        name={name}
        type="text"
        inputMode="numeric" // スマホでは、数字のキーボードを出す
        autoComplete="off"
        required
        defaultValue={defaultValue}
        placeholder={placeholder}
        // 日本語入力で変換している途中はさわらない。決まってから直す
        onChange={(e) => {
          if (!(e.nativeEvent as InputEvent).isComposing) clean(e.currentTarget);
        }}
        onCompositionEnd={(e) => clean(e.currentTarget)}
        onBlur={(e) => clean(e.currentTarget)}
        className="h-full w-full min-w-0 bg-transparent text-right text-2xl font-semibold tabular-nums outline-none placeholder:font-normal"
      />
    </div>
  );
}
