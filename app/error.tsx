"use client"; // エラー画面は、ブラウザ側の部品にする決まり

import Link from "next/link";
import { useEffect } from "react";
import ErrorNotice, { mainButton, subButton } from "@/components/ErrorNotice";
import { useT } from "@/components/LangProvider";

// ページを作っている途中でエラーになった時の画面。上と下のメニューは、そのまま残る
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorNotice title={t.errors.title} body={t.errors.body}>
      <button type="button" onClick={() => retry()} className={mainButton}>
        {t.errors.retry}
      </button>
      <Link href="/" className={subButton}>
        {t.errors.home}
      </Link>
    </ErrorNotice>
  );
}
