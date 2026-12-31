"use client";

import { useSyncExternalStore } from "react";
import { COURSES, getGuide, getServerGuide, startCourse, subscribeGuide, type Course } from "@/lib/demo-guide";
import { useT } from "./LangProvider";

const ICONS: Record<Course, string> = {
  take: "M6 7h12l1 13H5zM9 7a3 3 0 0 1 6 0",
  give: "M12 5v14M5 12h14",
  find: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.5 16.5L21 21",
};

// 「ためしてみる」の3つのコース。押すと、次に押す所を光らせる案内（DemoGuide）が始まる
export default function DemoCourses() {
  const t = useT();
  const { course, done } = useSyncExternalStore(subscribeGuide, getGuide, getServerGuide);
  return (
    <ul className="mt-2 grid grid-cols-3 gap-2 md:gap-3">
      {COURSES.map((c) => (
        <li key={c}>
          <button
            type="button"
            onClick={() => startCourse(c)}
            aria-pressed={course === c}
            className="flex h-full w-full flex-col gap-1.5 rounded-xl bg-surface p-3 text-left ring-1 ring-zinc-300 transition-colors hover:bg-zinc-50 md:flex-row md:items-center md:gap-3 md:px-4 dark:ring-zinc-700 dark:hover:bg-zinc-900"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white dark:bg-brand-400 dark:text-brand-950" aria-hidden>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONS[c]} />
              </svg>
            </span>
            <span className="text-[13px] font-semibold leading-snug [word-break:auto-phrase] md:text-sm">
              {t.demo.courses[c]}
              {done.includes(c) && <span className="ml-1 font-normal text-zinc-500">{t.demo.done}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
