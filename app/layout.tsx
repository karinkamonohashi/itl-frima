import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "わうわう教科書",
  description: "中央大学の学生同士で教科書を譲り合う、学生による非公式サービス",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
