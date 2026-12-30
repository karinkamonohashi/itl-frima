import Link from "next/link";
import ErrorNotice, { mainButton } from "@/components/ErrorNotice";
import { getT } from "@/lib/i18n-server";

// 無いページを開いた時、消された出品や、自分のものではない取引を開いた時の画面
export default async function NotFound() {
  const t = await getT();
  return (
    <ErrorNotice title={t.errors.notFoundTitle} body={t.errors.notFoundBody}>
      <Link href="/" className={mainButton}>
        {t.errors.home}
      </Link>
    </ErrorNotice>
  );
}
