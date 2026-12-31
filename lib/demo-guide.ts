// デモ版の「ためしてみる」の案内の記録（どのコースの途中か・どれが終わったか）。
// 画面を移っても続くように、このタブの sessionStorage に入れる。サーバーには送らない

export const COURSES = ["take", "give", "find"] as const; // もらう・ゆずる・探す
export type Course = (typeof COURSES)[number];
export type GuideState = {
  course: Course | null;
  trade?: string; // もらう・ゆずるの途中で開いた取引（つづきに戻る時に使う）
  posted?: boolean; // 「探しています」に書いたか
  opened?: boolean; // お知らせの一覧を開いたか
  done: Course[];
};

const KEY = "demo-guide";
const EMPTY: GuideState = { course: null, done: [] };
const listeners = new Set<() => void>();
let state: GuideState | null = null;

export function getGuide(): GuideState {
  if (!state) {
    try {
      state = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") } as GuideState;
    } catch {
      state = EMPTY;
    }
  }
  return state;
}
export const getServerGuide = () => EMPTY;

export function subscribeGuide(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function save(next: GuideState) {
  state = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {} // 保存できないブラウザでも、画面を読み直すまでは動く
  listeners.forEach((fn) => fn());
}

export const startCourse = (course: Course) => save({ course, done: getGuide().done });
export const stopCourse = () => save({ course: null, done: getGuide().done });
export const remember = (memo: Pick<GuideState, "trade" | "posted" | "opened">) => save({ ...getGuide(), ...memo });
export const finishCourse = (course: Course) => save({ ...getGuide(), done: [...new Set([...getGuide().done, course])] });
export const resetGuide = () => save(EMPTY);
