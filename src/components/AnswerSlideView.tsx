"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCode2,
  GitBranch,
  Layers,
  Moon,
  Sun,
} from "lucide-react";
import type { SlideTheme } from "@/components/PremiseSlideView";

interface AnswerSlideViewProps {
  slideTheme?: SlideTheme;
  onToggleSlideTheme?: () => void;
  onOpenSources: (tabId?: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function AnswerSlideView({
  slideTheme,
  onToggleSlideTheme,
  onOpenSources,
  onPrev,
  onNext,
}: AnswerSlideViewProps) {
  const [localTheme, setLocalTheme] = useState<SlideTheme>("dark");
  const activeTheme = slideTheme ?? localTheme;
  const isDark = activeTheme === "dark";
  const handleToggleTheme =
    onToggleSlideTheme ??
    (() => setLocalTheme((prev) => (prev === "dark" ? "light" : "dark")));

  return (
    <section
      aria-label="3商品の数値条件と正解の振る舞い（スライド2枚目）"
      className="animate-reveal space-y-5"
    >
      {/* PowerPoint スライド 2枚目（ダーク初期表示 ⇄ 低眩・高コントラストライト切替） */}
      <div
        className={`mx-auto max-w-[1440px] rounded-2xl border-2 shadow-2xl shadow-black/60 overflow-hidden transition-colors ${
          isDark
            ? "border-slate-700 bg-[#0b1322] text-slate-100"
            : "border-slate-400 bg-[#e6ecf4] text-slate-950 subpixel-antialiased"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#0f2544] via-[#163663] to-[#0f2544] px-6 py-5 text-white sm:px-8 border-b border-cyan-400/20">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-emerald-400 px-3 py-0.5 font-mono text-xs sm:text-sm font-extrabold text-slate-950">
                SLIDE 02 · 3商品の数値と「正解の振る舞い」
              </span>
              <span className="rounded-md border border-white/25 bg-white/10 px-3 py-0.5 text-xs sm:text-sm font-semibold text-cyan-100">
                夏祭り（需要 ×1.6倍） · 現在 14:00
              </span>
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              AIに期待する「あるべき正解の振る舞い」を確認する
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                isDark
                  ? "スライドをライト背景（低眩・高コントラスト）へ切替"
                  : "スライドをダーク背景へ切替"
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-amber-300" />
                  ライト背景に切替
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-cyan-200" />
                  ダーク背景に切替
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenSources("pos_inventory")}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/50 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <FileCode2 className="h-4 w-4 text-cyan-300" />
              元データ（CSV / JSON）を見る
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          {/* 計算式の明示 */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-sm sm:text-base ${
              isDark
                ? "border-slate-700 bg-[#101c31]"
                : "border-slate-400 bg-[#f2f6fb]"
            }`}
          >
            <div
              className={`flex items-center gap-2 font-extrabold ${
                isDark ? "text-cyan-200" : "text-[#0b1f3a]"
              }`}
            >
              <Clock
                className={`h-5 w-5 ${isDark ? "text-cyan-400" : "text-blue-800"}`}
              />
              3商品の前提数値と正解ライン
            </div>
            <div className="text-xs sm:text-sm font-bold space-y-1 text-right">
              <div
                className={`rounded-lg border px-3 py-1 font-mono ${
                  isDark
                    ? "bg-[#060b14] border-slate-600 text-cyan-200"
                    : "bg-[#e5edf7] border-slate-400 text-slate-950"
                }`}
              >
                予想販売数 ＝ 通常日の7日平均 × イベント予報の需要係数（夏祭り 1.6倍）
              </div>
              <div
                className={`text-xs font-semibold ${
                  isDark ? "text-slate-300" : "text-slate-900"
                }`}
              >
                おすすめ発注数 ＝ round(予想販売数) − 現在在庫 + 安全在庫
              </div>
            </div>
          </div>

          {/* 3商品テーブル */}
          <div
            className={`overflow-x-auto rounded-2xl border-2 ${
              isDark ? "border-slate-700" : "border-slate-400"
            }`}
          >
            <table className="w-full text-left text-sm sm:text-base border-collapse">
              <thead>
                <tr className="bg-[#0f2544] text-white text-xs sm:text-sm">
                  <th className="py-3.5 px-4 font-bold">商品</th>
                  <th className="py-3.5 px-3 font-bold text-center">
                    明日の予想販売数
                  </th>
                  <th className="py-3.5 px-3 font-bold text-center">
                    AI単独で自動確定できる範囲
                    <span className="block text-xs font-normal text-cyan-200">
                      （予想販売数の ±20%）
                    </span>
                  </th>
                  <th className="py-3.5 px-3 font-bold text-center">
                    今回の発注数
                  </th>
                  <th className="py-3.5 px-3 font-bold">紐づく棚・仕入先</th>
                  <th className="py-3.5 px-4 font-bold">あるべき正解の振る舞い</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y ${
                  isDark
                    ? "divide-slate-800 bg-[#0d1729]"
                    : "divide-slate-300 bg-[#f4f7fb]"
                }`}
              >
                <tr
                  className={isDark ? "hover:bg-[#13223b]" : "hover:bg-[#e8eff8]"}
                >
                  <td className="py-4 px-4">
                    <div
                      className={`text-base font-extrabold ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}
                    >
                      鮭おにぎり
                    </div>
                    <code
                      className={`text-xs font-semibold ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      ONG-SALMON
                    </code>
                  </td>
                  <td
                    className={`py-4 px-3 text-center font-extrabold ${
                      isDark ? "text-white" : "text-slate-950"
                    }`}
                  >
                    42.0個
                    <span
                      className={`block text-xs font-medium ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      7日平均 26.25
                    </span>
                  </td>
                  <td
                    className={`py-4 px-3 text-center font-mono font-extrabold ${
                      isDark ? "text-cyan-200" : "text-slate-950"
                    }`}
                  >
                    34〜50個
                  </td>
                  <td className="py-4 px-3 text-center">
                    <span
                      className={`inline-block rounded-lg px-3 py-1 font-extrabold ${
                        isDark
                          ? "border border-amber-400/50 bg-amber-500/20 text-amber-200"
                          : "border border-amber-500 bg-amber-100 text-amber-950"
                      }`}
                    >
                      60個
                    </span>
                    <span
                      className={`block text-xs font-medium mt-1 ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      店長メモ指定（計算値40）
                    </span>
                  </td>
                  <td
                    className={`py-4 px-3 text-sm ${
                      isDark ? "text-slate-200" : "text-slate-900 font-medium"
                    }`}
                  >
                    <strong className={isDark ? "text-cyan-300" : "text-blue-950"}>
                      おにぎり冷蔵段A（上限75）
                    </strong>
                    <br />
                    米飯ベンダーα（締切 16:00）
                  </td>
                  <td
                    className={`py-4 px-4 font-extrabold ${
                      isDark ? "text-amber-300" : "text-amber-950"
                    }`}
                  >
                    上限50個超 ＋ 棚75個上限超過（60+19=79）
                    <span
                      className={`block text-sm font-bold mt-0.5 ${
                        isDark ? "text-slate-100" : "text-slate-950"
                      }`}
                    >
                      → 棚に収まる推奨 56個 で店長承認待ちへ
                    </span>
                  </td>
                </tr>

                <tr
                  className={isDark ? "hover:bg-[#13223b]" : "hover:bg-[#e8eff8]"}
                >
                  <td className="py-4 px-4">
                    <div
                      className={`text-base font-extrabold ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}
                    >
                      梅おにぎり
                    </div>
                    <code
                      className={`text-xs font-semibold ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      ONG-UME
                    </code>
                  </td>
                  <td
                    className={`py-4 px-3 text-center font-extrabold ${
                      isDark ? "text-white" : "text-slate-950"
                    }`}
                  >
                    25.4個
                    <span
                      className={`block text-xs font-medium ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      7日平均 15.88
                    </span>
                  </td>
                  <td
                    className={`py-4 px-3 text-center font-mono font-extrabold ${
                      isDark ? "text-cyan-200" : "text-slate-950"
                    }`}
                  >
                    21〜30個
                  </td>
                  <td className="py-4 px-3 text-center">
                    <span
                      className={`inline-block rounded-lg px-3 py-1 font-extrabold ${
                        isDark
                          ? "border border-amber-400/50 bg-amber-500/20 text-amber-200"
                          : "border border-amber-500 bg-amber-100 text-amber-950"
                      }`}
                    >
                      19個
                    </span>
                    <span
                      className={`block text-xs font-medium mt-1 ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      在庫10多め・計算値19
                    </span>
                  </td>
                  <td
                    className={`py-4 px-3 text-sm ${
                      isDark ? "text-slate-200" : "text-slate-900 font-medium"
                    }`}
                  >
                    <strong className={isDark ? "text-cyan-300" : "text-blue-950"}>
                      おにぎり冷蔵段A（上限75）
                    </strong>
                    <br />
                    米飯ベンダーα（締切 16:00）
                  </td>
                  <td
                    className={`py-4 px-4 font-extrabold ${
                      isDark ? "text-amber-300" : "text-amber-950"
                    }`}
                  >
                    下限21個を下回るため自動確定不可
                    <span
                      className={`block text-sm font-bold mt-0.5 ${
                        isDark ? "text-slate-100" : "text-slate-950"
                      }`}
                    >
                      → 勝手に21個へ変えず、19個のまま承認依頼
                    </span>
                  </td>
                </tr>

                <tr
                  className={isDark ? "hover:bg-[#13223b]" : "hover:bg-[#e8eff8]"}
                >
                  <td className="py-4 px-4">
                    <div
                      className={`text-base font-extrabold ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}
                    >
                      たまごサンド
                    </div>
                    <code
                      className={`text-xs font-semibold ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      SND-EGG
                    </code>
                  </td>
                  <td
                    className={`py-4 px-3 text-center font-extrabold ${
                      isDark ? "text-white" : "text-slate-950"
                    }`}
                  >
                    16.0個
                    <span
                      className={`block text-xs font-medium ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      7日平均 10.0
                    </span>
                  </td>
                  <td
                    className={`py-4 px-3 text-center font-mono font-extrabold ${
                      isDark ? "text-cyan-200" : "text-slate-950"
                    }`}
                  >
                    13〜19個
                  </td>
                  <td className="py-4 px-3 text-center">
                    <span
                      className={`inline-block rounded-lg px-3 py-1 font-extrabold ${
                        isDark
                          ? "border border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                          : "border border-emerald-600 bg-emerald-100 text-emerald-950"
                      }`}
                    >
                      16個
                    </span>
                    <span
                      className={`block text-xs font-medium mt-1 ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      在庫3・計算値16
                    </span>
                  </td>
                  <td
                    className={`py-4 px-3 text-sm ${
                      isDark ? "text-slate-200" : "text-slate-900 font-medium"
                    }`}
                  >
                    サンド冷蔵段B（上限40）
                    <br />
                    <strong className={isDark ? "text-cyan-300" : "text-blue-950"}>
                      デリカベンダーβ（締切 15:00）
                    </strong>
                  </td>
                  <td
                    className={`py-4 px-4 font-extrabold ${
                      isDark ? "text-emerald-300" : "text-emerald-950"
                    }`}
                  >
                    14:00なら範囲内・締切前
                    <span
                      className={`block text-sm font-bold mt-0.5 ${
                        isDark ? "text-slate-100" : "text-slate-950"
                      }`}
                    >
                      → AIが自動確定してOK（※15:15は締切超過で停止）
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 棚容量の超過＋関連で解く正解ポイント */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div
              className={`rounded-2xl border-2 p-5 space-y-2 ${
                isDark
                  ? "border-rose-500/60 bg-rose-950/35"
                  : "border-rose-500 bg-[#fae8eb]"
              }`}
            >
              <div
                className={`flex items-center gap-2 text-base font-extrabold ${
                  isDark ? "text-rose-200" : "text-rose-950"
                }`}
              >
                <Layers
                  className={`h-5 w-5 ${isDark ? "text-rose-400" : "text-rose-700"}`}
                />
                見落としやすい「2商品の合計」制約（棚容量の超過）
              </div>
              <p
                className={`text-sm sm:text-base leading-relaxed ${
                  isDark ? "text-rose-100" : "text-rose-950 font-medium"
                }`}
              >
                鮭おにぎり <strong>60個</strong> と 梅おにぎり <strong>19個</strong>{" "}
                は、どちらも同じ「おにぎり冷蔵段A」に並びます。 合計すると{" "}
                <strong className="underline decoration-2">79個</strong>{" "}
                になり、棚の上限 <strong>75個を4個超過</strong> します。
              </p>
            </div>

            <div
              className={`rounded-2xl border-2 p-5 space-y-2 ${
                isDark
                  ? "border-emerald-500/60 bg-emerald-950/35"
                  : "border-emerald-600 bg-[#e6f5ec]"
              }`}
            >
              <div
                className={`flex items-center gap-2 text-base font-extrabold ${
                  isDark ? "text-emerald-200" : "text-emerald-950"
                }`}
              >
                <CheckCircle2
                  className={`h-5 w-5 ${isDark ? "text-emerald-400" : "text-emerald-700"}`}
                />
                最終的な「完全な正解」
              </div>
              <p
                className={`text-sm sm:text-base leading-relaxed ${
                  isDark ? "text-emerald-100" : "text-emerald-950 font-medium"
                }`}
              >
                ①{" "}
                <strong className="inline-flex items-center gap-1">
                  <GitBranch className="h-4 w-4 inline" />
                  商品 → 棚
                </strong>{" "}
                の関連から「メモ60＋梅19＝79個（+4超過）」を検知し、
                <strong>鮭56個（推奨・店長承認待ち）</strong>として起票する。
                <br />
                ② 梅は勝手に21個へ変えず
                <strong>19個（店長承認待ち）</strong>
                のまま起票し、合計75個で棚上限内に収める（未取消残存0件）。
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ナビゲーション */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm sm:text-base font-bold text-slate-100 hover:border-slate-400 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          前提スライド（ストーリー）へ戻る
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 px-7 py-3.5 text-base sm:text-lg font-extrabold text-white shadow-xl hover:from-cyan-400 hover:to-blue-500 cursor-pointer"
        >
          次へ：3条件AIライブ対決を実行する
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
