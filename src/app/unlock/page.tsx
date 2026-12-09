import type { Metadata } from "next";
import { UnlockForm } from "@/components/UnlockForm";

export const metadata: Metadata = {
  title: "認証｜オントロジー体験ライブデモ",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function UnlockPage() {
  return <UnlockForm />;
}
