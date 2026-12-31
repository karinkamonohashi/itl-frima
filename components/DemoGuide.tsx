"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { COURSES, finishCourse, getGuide, getServerGuide, remember, startCourse, stopCourse, subscribeGuide, type GuideState } from "@/lib/demo-guide";
import type { Dict } from "@/lib/i18n";
import { useT } from "./LangProvider";

// デモ版の案内。次に押す本物のボタンを光らせて、ひとことだけ出す。
// 画面を勝手に移したり、かわりに押したりはしない。
// 今どこにいるかは、記録ではなく「画面に何が出ているか」で決めるので、戻っても寄り道しても続けられる。
// 光らせる所の目印は、それぞれの部品につけた data-guide

type StepKey = keyof Dict["demo"]["steps"];
type Step = { key: StepKey; el: HTMLElement; n: number; example?: string };
type Found = Step | "done" | null;
// 枠とふきだしの場所。stuck = ヘッダーや下のメニューのように、スクロールしても動かない所にある物。
// それ以外はページの中の位置で置くので、スクロールするとページと一緒に動く（後から追いかけて揺れない）
type Box = { top: number; left: number; width: number; height: number; stuck: boolean; below: boolean };
type View = { key: StepKey | "done" | "lost"; n: number; box: Box | null; button: "example" | "next" | "show" | null };

const TOTAL = { take: 5, give: 13, find: 5 };
const HEADER = 56;

// 画面に見えている物だけを探す（前に開いた画面は、隠れて裏に残っているため）
function find<T extends HTMLElement = HTMLElement>(selector: string): T | null {
  for (const el of document.querySelectorAll<T>(selector)) if (el.getClientRects().length) return el;
  return null;
}
const mark = (name: string) => find(`[data-guide="${name}"]`);
// 書き終わった欄か（書いている途中に、次へ動かさない）
const filled = (el: HTMLInputElement) => !!el.value.trim() && document.activeElement !== el;

// 取引の画面：日時を相談する → 送る → 会って渡したら押す（もらう側もゆずる側も同じ流れ）
function inTrade(n: number, say: StepKey): Found {
  if (mark("completed")) return "done";
  const handed = mark("handed");
  if (!handed) return null;
  if (mark("mine")) return { key: handed.dataset.paid ? "handedPaid" : "handed", el: handed, n: n + 2 };
  const input = find<HTMLInputElement>('[data-guide="chat-input"]');
  const send = mark("chat-send");
  if (input?.value.trim() && send) return { key: "send", el: send, n: n + 1 };
  const words = mark("suggest");
  return words && { key: say, el: words, n };
}

function locate(g: GuideState, path: string, t: Dict): Found {
  const ex = t.demo.examples;
  if (g.course === "take") {
    if (path === "/") {
      const el = mark("card");
      return el && { key: "card", el, n: 0 };
    }
    if (path.startsWith("/listings/")) {
      const el = mark("want");
      return el && { key: "want", el, n: 1 };
    }
    if (path.startsWith("/trades/")) return inTrade(2, "sayAccepted");
  }

  if (g.course === "give") {
    if (path === "/sell") {
      const photos = find<HTMLElement>('[data-guide="photos"]');
      const course = find<HTMLInputElement>("input[name=course]");
      const title = find<HTMLInputElement>("input[name=title]");
      const price = find<HTMLInputElement>("input[name=price]");
      const submit = mark("sell-submit");
      if (!photos || !title || !submit) return null;
      const noPhoto = photos.querySelector<HTMLInputElement>("input[name=photos]")?.value === "[]";
      const started = [course, title].some((x) => x && (x.value || document.activeElement === x));
      if (noPhoto && !started) return { key: "photos", el: photos, n: 1 };
      if (course && !filled(course)) return { key: "course", el: course, n: 2, example: ex.sellCourse };
      if (!filled(title)) return { key: "title", el: title, n: 3, example: ex.sellTitle };
      if (price && !filled(price)) return { key: "price", el: price.parentElement!, n: 4, example: "500" };
      return { key: "submit", el: submit, n: 5 };
    }
    if (path.startsWith("/listings/")) {
      const requests = mark("requests");
      if (requests) return { key: "requests", el: requests, n: 8 };
      const text = find<HTMLTextAreaElement>('[data-guide="comment"]');
      if (!mark("my-listing") || !text || mark("my-comment")) return null;
      const send = mark("comment-send");
      if (text.value.trim() && send) return { key: "send", el: send, n: 7 };
      return { key: "answer", el: text, n: 6, example: ex.answer };
    }
    if (path === "/trades") {
      const el = mark("request-row");
      return el && { key: "openRequest", el, n: 9 };
    }
    if (path.startsWith("/trades/")) {
      const accept = mark("accept");
      return accept ? { key: "accept", el: accept, n: 10 } : inTrade(11, "say");
    }
    const sell = mark("nav-sell");
    return sell && { key: "sell", el: sell, n: 0 };
  }

  if (g.course === "find") {
    if (g.posted) {
      if (g.opened && path.startsWith("/listings/")) return mark("want") ? "done" : null;
      if (path === "/notifications") {
        const el = mark("notice");
        return el && { key: "openNotice", el, n: 4 };
      }
      const el = mark("bell");
      return el && { key: "bell", el, n: 3 };
    }
    if (path === "/wanted") {
      const form = find("[data-guide=wanted-form]");
      const title = form?.querySelector<HTMLInputElement>("input[name=title]");
      const course = form?.querySelector<HTMLInputElement>("input[name=course]");
      const submit = form?.querySelector<HTMLElement>("button");
      if (!title || !course || !submit) return null;
      if (!filled(title) && !filled(course)) return { key: "wantedTitle", el: title, n: 1, example: ex.wantedTitle };
      return { key: "wantedSubmit", el: submit, n: 2 };
    }
    const el = mark("wanted");
    return el && { key: "wanted", el, n: 0 };
  }
  return null;
}

// 見えている範囲（ヘッダーと、スクロールする欄の中だけ）に入っているか
function onScreen(el: HTMLElement, r: DOMRect) {
  let top = el.closest("header") ? 0 : HEADER;
  let bottom = window.innerHeight;
  const nav = find("nav.fixed");
  if (nav && !nav.contains(el)) bottom = nav.getBoundingClientRect().top;
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p !== document.body && /auto|scroll/.test(getComputedStyle(p).overflowY)) {
      const c = p.getBoundingClientRect();
      top = Math.max(top, c.top);
      bottom = Math.min(bottom, c.bottom);
    }
  }
  const middle = r.top + Math.min(r.height / 2, 60);
  return middle > top && middle < bottom;
}

function isStuck(el: HTMLElement) {
  for (let p: HTMLElement | null = el; p; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) return true;
  return false;
}

// 枠の場所を測る。ふきだしの上下は、はみ出す時だけ変える（スクロール中に行ったり来たりしないように）
function measure(el: HTMLElement, r: DOMRect, before: boolean | null): Box {
  const roomBelow = r.bottom + 90 < window.innerHeight;
  const roomAbove = r.top - 80 > HEADER;
  const below = before === null ? r.bottom + 170 < window.innerHeight || !roomAbove : before ? roomBelow || !roomAbove : !roomAbove && roomBelow;
  const stuck = isStuck(el);
  const left = Math.max(2, Math.round(r.left) - 6);
  const right = Math.min(document.documentElement.clientWidth - 2, Math.round(r.right) + 6);
  return { top: Math.round(r.top + (stuck ? 0 : window.scrollY)) - 6, left, width: right - left, height: Math.round(r.height) + 12, stuck, below };
}

// 例を入れる。人が打った時と同じように、React にも伝える
function type(el: HTMLElement, value: string) {
  const input = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : el.querySelector("input");
  if (!input) return;
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

const inputOf = (el: HTMLElement) => (el.matches("input,textarea") ? el : el.querySelector("input")) as HTMLInputElement | null;

export default function DemoGuide() {
  const guide = useSyncExternalStore(subscribeGuide, getGuide, getServerGuide);
  const path = usePathname();
  const router = useRouter();
  const t = useT();
  const [view, setView] = useState<View | null>(null);
  const target = useRef<Step | null>(null);
  const { course } = guide;

  useEffect(() => {
    if (!course) return;
    let lastKey = "";
    let since = Date.now(); // 今の案内になった時刻
    let refreshed = 0;
    let below: boolean | null = null; // 今のふきだしの向き

    const tick = () => {
      const g = getGuide();
      // 地図や中止の画面が開いている間は、じゃまをしない
      if (find("[role=dialog]")) return setView(null);
      if (g.course === "find" && !g.posted && mark("posted")) remember({ posted: true });
      if (g.posted && !g.opened && path === "/notifications") remember({ opened: true });
      const id = path.match(/^\/trades\/(.+)/)?.[1];
      if (id && id !== g.trade && g.course !== "find") remember({ trade: id });

      const found = locate(getGuide(), path, t);
      const key = found === "done" ? "done" : (found?.key ?? "lost");
      if (key !== lastKey) {
        lastKey = key;
        since = Date.now();
        refreshed = 0;
        below = null;
        if (found && found !== "done") {
          const r = found.el.getBoundingClientRect();
          if (!onScreen(found.el, r)) found.el.scrollIntoView({ block: "center" });
        }
      }
      const waited = Date.now() - since;

      if (found === "done") {
        target.current = null;
        if (!getGuide().done.includes(course)) finishCourse(course);
        return setView((v) => (v?.key === "done" ? v : { key: "done", n: TOTAL[course], box: null, button: null }));
      }
      if (!found) {
        target.current = null;
        // 返事をした後、見本の人のリクエストが届くまで、画面を取り直す
        if (course === "give" && mark("my-comment") && refreshed < 5 && waited > 1200 * (refreshed + 1)) {
          refreshed++;
          router.refresh();
        }
        // 読み込み中にちらつかないように、少し待ってから「つづきへ」を出す
        return setView((v) => (waited < 2500 ? null : v?.key === "lost" ? v : { key: "lost", n: 0, box: null, button: null }));
      }

      target.current = found;
      let r = found.el.getBoundingClientRect();
      // チャットは新しいメッセージが届くと下に動くので、変わってすぐの間は見える所に戻す
      if (!onScreen(found.el, r) && waited > 300 && waited < 1500) {
        found.el.scrollIntoView({ block: "center" });
        r = found.el.getBoundingClientRect();
      }
      const box = onScreen(found.el, r) ? measure(found.el, r, below) : null;
      if (box) below = box.below;
      const input = found.example ? inputOf(found.el) : null;
      const button = !box ? "show" : !input ? null : input.value.trim() ? "next" : "example";
      const next: View = { key: found.key, n: found.n, box, button };
      setView((v) => (JSON.stringify(v) === JSON.stringify(next) ? v : next));
    };

    // 描くたびに、光らせている物が動いていないか見る。動いていなければ何もしない
    let frame = 0;
    let last = 0;
    let spot = "";
    const watch = (now: number) => {
      const el = target.current?.el;
      const r = el?.isConnected ? el.getBoundingClientRect() : null;
      const at = r ? `${r.top + window.scrollY},${r.top},${r.left},${r.width},${r.height}` : "";
      if (at !== spot || now - last > 120) {
        spot = at;
        last = now;
        tick();
      }
      frame = requestAnimationFrame(watch);
    };
    frame = requestAnimationFrame(watch);
    window.addEventListener("scroll", tick, true);
    window.addEventListener("resize", tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", tick, true);
      window.removeEventListener("resize", tick);
    };
  }, [course, path, router, t]);

  if (!course || !view) return null;
  const { box } = view;
  const d = t.demo;
  const text = view.key === "done" ? d.finished[course] : view.key === "lost" ? d.lost : d.steps[view.key];
  const next = COURSES.find((c) => c !== course && !guide.done.includes(c));

  function press() {
    const s = target.current;
    if (!s) return;
    if (view?.button === "show") s.el.scrollIntoView({ block: "center" });
    else if (view?.button === "example" && s.example) type(s.el, s.example);
    else inputOf(s.el)?.blur();
  }

  // ふきだしは、光らせた所の下。画面の下の方なら、入力欄やメニューを隠さないように上。光らせる所がなければ、ヘッダーのすぐ下
  const width = Math.min(280, window.innerWidth - 24);
  const left = box ? Math.min(Math.max(12, box.left + box.width / 2 - width / 2), window.innerWidth - width - 12) : (window.innerWidth - width) / 2;
  const below = !!box?.below;
  const place: React.CSSProperties = !box
    ? { top: HEADER + 10 }
    : below
      ? { top: box.top + box.height + 10 }
      : { top: box.top - 10, transform: "translateY(-100%)" };
  const position = box && !box.stuck ? "absolute" : "fixed";
  const arrow = box ? Math.min(Math.max(18, box.left + box.width / 2 - left), width - 18) : 0;
  const link = "h-9 rounded-full bg-white px-4 text-sm font-bold text-blue-700";

  return (
    <>
      {box && (
        <div
          aria-hidden
          className={`pointer-events-none ${position} z-40 rounded-xl border-4 border-blue-600`}
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      )}
      <div data-demo-guide className={`${position} z-40 rounded-xl bg-blue-600 text-white shadow-xl`} style={{ ...place, left, width }}>
        {box && (
          <span
            aria-hidden
            className={`absolute h-3 w-3 -translate-x-1/2 rotate-45 bg-blue-600 ${below ? "-top-1.5" : "-bottom-1.5"}`}
            style={{ left: arrow }}
          />
        )}
        <div className="relative flex min-h-11 items-center gap-2 py-1.5 pl-4 pr-1">
          <p role="status" className="min-w-0 flex-1 text-sm font-bold leading-snug [word-break:auto-phrase]">
            {text}
          </p>
          {view.button && (
            <button type="button" onClick={press} className="h-8 shrink-0 rounded-full bg-white px-3 text-xs font-bold text-blue-700">
              {d.buttons[view.button]}
            </button>
          )}
          <button type="button" onClick={stopCourse} aria-label={d.stop} className="flex h-9 w-9 shrink-0 items-center justify-center text-lg">
            ×
          </button>
        </div>
        {(view.key === "done" || view.key === "lost") && (
          <div className="px-4 pb-3">
            {view.key === "lost" ? (
              <button type="button" onClick={() => router.push(guide.trade ? `/trades/${guide.trade}` : "/")} className={link}>
                {d.resume}
              </button>
            ) : (
              next && (
                <button
                  type="button"
                  onClick={() => {
                    startCourse(next);
                    router.push("/");
                  }}
                  className={link}
                >
                  {d.next(d.courses[next])}
                </button>
              )
            )}
          </div>
        )}
        {/* あとどのくらいか */}
        <div className="mx-4 mb-2 h-1 overflow-hidden rounded-full bg-white/30" aria-hidden>
          <div className="h-full rounded-full bg-white transition-[width]" style={{ width: `${(view.n / TOTAL[course]) * 100}%` }} hidden={view.key === "lost"} />
        </div>
      </div>
    </>
  );
}
