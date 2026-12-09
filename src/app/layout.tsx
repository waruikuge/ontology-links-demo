import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "オントロジー体験デモ｜オブジェクト × 関連 × 実行統制で理解するAIエージェント業務完遂",
  description:
    "コンビニ1店舗の明日分発注業務を題材に、オブジェクト指向のオントロジー（属性・アクション・権限のカプセル化と関連リンク探索）がAIエージェントの業務完遂をどう変えるか体験できるデモ",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="dark h-full antialiased">
      <body className="min-h-full bg-[#060b14] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
