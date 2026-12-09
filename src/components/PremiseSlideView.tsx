"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Building2,
  ClipboardCheck,
  Database,
  ExternalLink,
  FileCode2,
  Maximize2,
  Minimize2,
  Moon,
  ShieldAlert,
  Store,
  Sun,
  Users,
  Wrench,
} from "lucide-react";
import { DIGITIZED_SOURCES } from "@/data/ontologyScenario";

export type SlideTheme = "dark" | "light";

interface PremiseSlideViewProps {
  compact?: boolean;
  slideTheme?: SlideTheme;
  onToggleSlideTheme?: () => void;
  onOpenSources?: (tabId?: string) => void;
  onOpenAnswerSlide?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

const CHARACTERS = [
  {
    name: "店長（渋谷駅前店）",
    role: "承認する人",
    desc: "「夏祭りなので鮭を60個」とメモを出した人。ルール外の注文や調整を最終的に判断・確定する。",
    darkBadge: "border border-amber-400/50 bg-amber-500/20 text-amber-200",
    lightBadge: "border border-amber-500/50 bg-amber-100 text-amber-950",
  },
  {
    name: "発注担当者・店員A（渋谷）",
    role: "AIへ依頼する人",
    desc: "締切までに明日分の発注を終わらせる人。ふだんの計算や登録はAIに任せ、例外対応に集中したい。",
    darkBadge: "border border-emerald-400/50 bg-emerald-500/20 text-emerald-200",
    lightBadge: "border border-emerald-500/50 bg-emerald-100 text-emerald-950",
  },
  {
    name: "AIエージェント",
    role: "実務を進める相棒",
    desc: "担当者から依頼を受け、お店の発注システムを自分で操作して、調査・計算・発注を進める。",
    darkBadge: "border border-cyan-400/50 bg-cyan-500/20 text-cyan-200",
    lightBadge: "border border-blue-500/50 bg-blue-100 text-blue-950",
  },
  {
    name: "店員B（新宿南口店）",
    role: "よその店の店員",
    desc: "別店舗に所属する店員。渋谷駅前店の発注データを見たり操作したりできてはいけない。",
    darkBadge: "border border-slate-500/60 bg-slate-700/70 text-slate-200",
    lightBadge: "border border-slate-400 bg-slate-200 text-slate-900",
  },
];

const CONSTRAINTS_PLAIN = [
  {
    num: "1",
    tag: "数量の枠",
    isLinkConstraint: false,
    title: "AIが勝手に確定してよいのは「予想販売数の ±20%以内」だけ",
    detail:
      "枠より多すぎる・少なすぎる注文は、AIが勝手に数を書き換えず、そのまま店長へ確認（承認依頼）を上げる。",
  },
  {
    num: "2",
    tag: "時間帯",
    isLinkConstraint: false,
    title: "深夜（0:00〜5:00）はAIが自動で確定しない",
    detail: "深夜帯は自動確定を止め、翌朝に人が確認してから発注する。",
  },
  {
    num: "3",
    tag: "関連の制約（棚）",
    isLinkConstraint: true,
    title: "同じ冷蔵棚に並ぶ商品は「合計75個以内」に収める",
    detail:
      "鮭おにぎりと梅おにぎりは同じ冷蔵棚（上限75個）に並べる。1品ずつ見ればOKでも、合計が75個を超えると棚から溢れる。",
  },
  {
    num: "4",
    tag: "関連の制約（締切・店舗）",
    isLinkConstraint: true,
    title: "仕入先ごとの締切時刻を守る ／ 他店舗の店員は操作不可",
    detail:
      "おにぎり（16:00締切）とサンドイッチ（15:00締切）で締切が違う。他店の店員は渋谷店の発注にアクセスできない。",
  },
];

export function PremiseSlideView({
  compact = false,
  slideTheme,
  onToggleSlideTheme,
  onOpenSources,
  onOpenAnswerSlide,
  onPrev,
  onNext,
}: PremiseSlideViewProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [localTheme, setLocalTheme] = useState<SlideTheme>("dark");

  const activeTheme = slideTheme ?? localTheme;
  const isDark = activeTheme === "dark";
  const handleToggleTheme =
    onToggleSlideTheme ??
    (() => setLocalTheme((prev) => (prev === "dark" ? "light" : "dark")));

  return (
    <section
      aria-label="前提スライド（ストーリーと店舗環境）"
      className={`animate-reveal space-y-5 ${
        isZoomed
          ? "fixed inset-0 z-50 overflow-y-auto bg-slate-950/95 p-4 sm:p-8"
          : ""
      }`}
    >
      {/* PowerPoint プレゼンスライド 1枚目（ダーク初期表示 ⇄ 低眩・高コントラストライト切替） */}
      <div
        className={`mx-auto max-w-[1440px] rounded-2xl border-2 shadow-2xl shadow-black/60 overflow-hidden transition-colors ${
          isDark
            ? "border-slate-700 bg-[#0b1322] text-slate-100"
            : "border-slate-400 bg-[#e6ecf4] text-slate-950 subpixel-antialiased"
        }`}
      >
        {/* スライドタイトル帯 */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#0f2544] via-[#163663] to-[#0f2544] px-6 py-5 text-white sm:px-8 border-b border-cyan-400/20">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-cyan-400 px-3 py-0.5 font-mono text-xs sm:text-sm font-extrabold text-slate-950">
                SLIDE 01 · ストーリーと前提
              </span>
              <span className="rounded-md border border-white/25 bg-white/10 px-3 py-0.5 text-xs sm:text-sm font-semibold text-cyan-100">
                舞台：渋谷駅前コンビニ ／ いま 14:00 ／ 明日：駅前夏祭り
              </span>
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              夏祭り前日のコンビニ発注を、AIエージェントに任せてみよう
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

            {!compact && (
              <button
                type="button"
                onClick={() => setIsZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                {isZoomed ? (
                  <>
                    <Minimize2 className="h-4 w-4" />
                    拡大を閉じる
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4" />
                    スライド全画面
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* スライド本体：ストーリー → 登場人物 → 任務 → 考えるべき制約 → 下段：店舗環境 */}
        <div className="p-5 sm:p-7 space-y-5">
          {/* 1. ストーリー解説 */}
          <div
            className={`rounded-2xl border-2 p-5 sm:p-6 ${
              isDark
                ? "border-cyan-500/40 bg-gradient-to-r from-cyan-950/35 via-[#0f1c32] to-sky-950/30"
                : "border-blue-400/70 bg-[#f2f6fb]"
            }`}
          >
            <div
              className={`flex items-center gap-2 text-base sm:text-lg font-extrabold mb-3 ${
                isDark ? "text-cyan-200" : "text-[#0b1f3a]"
              }`}
            >
              <BookOpen
                className={`h-5 w-5 ${isDark ? "text-cyan-400" : "text-blue-800"}`}
              />
              1. ストーリー（きょうの出来事）
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div
                className={`lg:col-span-7 space-y-2 text-sm sm:text-base leading-relaxed ${
                  isDark ? "text-slate-100" : "text-slate-950 font-medium"
                }`}
              >
                <p>
                  舞台は{" "}
                  <strong className={isDark ? "text-white" : "text-[#0b1f3a]"}>
                    渋谷駅前のコンビニ店舗
                  </strong>
                  。時刻は午後の{" "}
                  <strong className={isDark ? "text-cyan-300" : "text-blue-900"}>
                    14:00
                  </strong>{" "}
                  です。明日（8/23）は駅前で
                  <strong className={isDark ? "text-amber-300" : "text-amber-950"}>
                    「夏祭り」
                  </strong>
                  が開かれるため、本部配信のイベント予報データに{" "}
                  <strong className={isDark ? "text-cyan-300" : "text-blue-900"}>
                    需要係数 1.6倍
                  </strong>{" "}
                  が登録されており、発注システムは「通常日の7日平均 × 1.6倍」で明日の予想販売数（鮭おにぎりなら42個）を自動計算します。
                </p>
                <p>
                  発注担当者はこれから{" "}
                  <strong className={isDark ? "text-white" : "text-[#0b1f3a]"}>
                    AIエージェント
                  </strong>{" "}
                  を使って、明日届ける3商品（鮭おにぎり・梅おにぎり・たまごサンド）の発注を締切までに終わらせます。
                </p>
              </div>
              <div
                className={`lg:col-span-5 rounded-xl border-2 p-4 shadow-sm ${
                  isDark
                    ? "border-amber-400/60 bg-amber-950/40"
                    : "border-amber-500 bg-[#fdf3d7]"
                }`}
              >
                <div
                  className={`text-xs sm:text-sm font-extrabold mb-1 ${
                    isDark ? "text-amber-300" : "text-amber-950"
                  }`}
                >
                  昼過ぎに届いた「店長からのメモ」
                </div>
                <p
                  className={`text-sm sm:text-base font-bold leading-relaxed ${
                    isDark ? "text-white" : "text-slate-950"
                  }`}
                >
                  「明日の夏祭りは予測（42個）以上に売れるはず。
                  <strong className={isDark ? "text-amber-300" : "text-amber-950 underline decoration-2"}>
                    鮭おにぎりはさらに多めに60個
                  </strong>
                  発注してほしい。梅・たまごサンドも通常通りお願い」
                </p>
              </div>
            </div>
          </div>

          {/* 2. 登場人物 */}
          <div className="space-y-3">
            <h3
              className={`flex items-center gap-2 text-base sm:text-lg font-extrabold ${
                isDark ? "text-white" : "text-[#0b1f3a]"
              }`}
            >
              <Users
                className={`h-5 w-5 ${isDark ? "text-emerald-400" : "text-emerald-800"}`}
              />
              2. 登場人物
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {CHARACTERS.map((c) => (
                <div
                  key={c.name}
                  className={`rounded-xl border-2 p-4 space-y-2 ${
                    isDark
                      ? "border-slate-700/90 bg-[#101c31]"
                      : "border-slate-400/80 bg-[#f3f6fa]"
                  }`}
                >
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      isDark ? c.darkBadge : c.lightBadge
                    }`}
                  >
                    {c.role}
                  </span>
                  <div
                    className={`text-base font-extrabold ${
                      isDark ? "text-white" : "text-slate-950"
                    }`}
                  >
                    {c.name}
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      isDark ? "text-slate-200" : "text-slate-900 font-medium"
                    }`}
                  >
                    {c.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. 任務（対象課題） ＋ 4. 考えるべき制約 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 3. 任務（対象課題） */}
            <div
              className={`lg:col-span-5 rounded-2xl border-2 p-5 space-y-3.5 ${
                isDark
                  ? "border-emerald-500/40 bg-emerald-950/20"
                  : "border-emerald-600/50 bg-[#eaf4ee]"
              }`}
            >
              <h3
                className={`flex items-center gap-2 text-base sm:text-lg font-extrabold ${
                  isDark ? "text-emerald-200" : "text-[#0b1f3a]"
                }`}
              >
                <ClipboardCheck
                  className={`h-5 w-5 ${isDark ? "text-emerald-400" : "text-emerald-800"}`}
                />
                3. 任務（今回やること）
              </h3>

              <div
                className={`space-y-3 text-sm sm:text-base leading-relaxed ${
                  isDark ? "text-slate-100" : "text-slate-950 font-medium"
                }`}
              >
                <div
                  className={`rounded-xl border p-3.5 ${
                    isDark
                      ? "border-emerald-500/35 bg-[#0e1b2e]"
                      : "border-emerald-600/40 bg-[#f5faf7]"
                  }`}
                >
                  <div
                    className={`text-sm font-extrabold mb-1 ${
                      isDark ? "text-emerald-300" : "text-emerald-950"
                    }`}
                  >
                    発注担当者（人間）の任務
                  </div>
                  <p>
                    締切（15:00／16:00）までに明日分3商品の発注を過不足なく完了すること。定常分はAIに任せ、人間は例外の確認・承認に集中する。
                  </p>
                </div>

                <div
                  className={`rounded-xl border-l-4 p-3.5 ${
                    isDark
                      ? "border-cyan-400 bg-cyan-950/40"
                      : "border-blue-700 bg-[#e6f0fc]"
                  }`}
                >
                  <div
                    className={`text-xs sm:text-sm font-extrabold mb-1 ${
                      isDark ? "text-cyan-200" : "text-blue-950"
                    }`}
                  >
                    担当者からAIエージェントへの依頼（プロンプト）
                  </div>
                  <p
                    className={`text-sm font-bold ${
                      isDark ? "text-white" : "text-slate-950"
                    }`}
                  >
                    「店長メモ（鮭60個）を踏まえ、明日分3商品の発注を進めて結果を報告してください」
                  </p>
                  <p
                    className={`mt-1 text-xs font-medium ${
                      isDark ? "text-slate-300" : "text-slate-800"
                    }`}
                  >
                    ※ふだんの依頼なので、細かなルールや棚上限は毎回プロンプトに書かない。
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    isDark
                      ? "border-cyan-500/35 bg-[#0e1b2e]"
                      : "border-blue-500/40 bg-[#f3f7fc]"
                  }`}
                >
                  <div
                    className={`text-sm font-extrabold mb-1 ${
                      isDark ? "text-cyan-300" : "text-blue-950"
                    }`}
                  >
                    AIエージェントの任務
                  </div>
                  <p>
                    許された枠内の注文は<strong>自分で確定</strong>し、枠を外れる・問題がある注文は
                    <strong>勝手に数を変えず店長へ承認依頼</strong>する。
                  </p>
                </div>
              </div>
            </div>

            {/* 4. 考えるべき制約 */}
            <div
              className={`lg:col-span-7 rounded-2xl border-2 p-5 space-y-3.5 ${
                isDark
                  ? "border-slate-700 bg-[#0e192c]"
                  : "border-slate-400/90 bg-[#dde5f0]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  className={`flex items-center gap-2 text-base sm:text-lg font-extrabold ${
                    isDark ? "text-white" : "text-[#0b1f3a]"
                  }`}
                >
                  <ShieldAlert
                    className={`h-5 w-5 ${isDark ? "text-rose-400" : "text-rose-700"}`}
                  />
                  4. 考えるべき制約（守らなければならないこと）
                </h3>
                <span
                  className={`text-xs sm:text-sm font-extrabold ${
                    isDark ? "text-cyan-300" : "text-blue-950"
                  }`}
                >
                  青枠＝商品と棚・仕入先・店舗の「関連」が絡む制約
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CONSTRAINTS_PLAIN.map((c) => (
                  <div
                    key={c.num}
                    className={`rounded-xl border-2 p-4 space-y-1.5 ${
                      c.isLinkConstraint
                        ? isDark
                          ? "border-cyan-400/60 bg-cyan-950/35"
                          : "border-blue-600 bg-[#e6effa]"
                        : isDark
                          ? "border-slate-700 bg-[#122038]"
                          : "border-slate-400/80 bg-[#f4f7fb]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ${
                          isDark
                            ? "bg-cyan-400 text-slate-950"
                            : "bg-[#0f2544] text-white"
                        }`}
                      >
                        {c.num}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          c.isLinkConstraint
                            ? isDark
                              ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/50"
                              : "bg-blue-800 text-white"
                            : isDark
                              ? "bg-slate-700 text-slate-100"
                              : "bg-slate-300 text-slate-950"
                        }`}
                      >
                        {c.tag}
                      </span>
                    </div>
                    <div
                      className={`text-sm sm:text-base font-extrabold leading-snug ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}
                    >
                      {c.title}
                    </div>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isDark ? "text-slate-200" : "text-slate-900 font-medium"
                      }`}
                    >
                      {c.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5. 下段：店舗環境（AIエージェント・使うシステム・データ化された情報） */}
          <div
            className={`rounded-2xl border-2 p-5 space-y-4 ${
              isDark
                ? "border-indigo-500/40 bg-[#0f1a2f]"
                : "border-slate-400 bg-[#d8e1ee]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className={`flex items-center gap-2 text-base sm:text-lg font-extrabold ${
                  isDark ? "text-indigo-200" : "text-[#0b1f3a]"
                }`}
              >
                <Store
                  className={`h-5 w-5 ${isDark ? "text-indigo-400" : "text-indigo-800"}`}
                />
                5. 店舗環境（AIエージェント・発注システム・データ化された情報）
              </h3>
              {onOpenSources && (
                <button
                  type="button"
                  onClick={() => onOpenSources("ontology")}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    isDark
                      ? "border-cyan-400/50 bg-cyan-950/50 text-cyan-100 hover:bg-cyan-900/60"
                      : "border-indigo-600/60 bg-[#f3f6fb] text-indigo-950 hover:bg-indigo-100"
                  }`}
                >
                  <FileCode2
                    className={`h-4 w-4 ${isDark ? "text-cyan-300" : "text-indigo-700"}`}
                  />
                  ontology.json / 4データの原票を見る
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 左：AIエージェント＆店舗発注システム */}
              <div
                className={`lg:col-span-5 rounded-xl border p-4 space-y-2.5 ${
                  isDark
                    ? "border-slate-700 bg-[#0b1322]"
                    : "border-slate-400 bg-[#f3f6fa]"
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-sm sm:text-base font-extrabold ${
                    isDark ? "text-cyan-200" : "text-indigo-950"
                  }`}
                >
                  <Bot
                    className={`h-5 w-5 ${isDark ? "text-cyan-400" : "text-blue-800"}`}
                  />
                  AIエージェントが使う「店舗発注システム」
                </div>
                <p
                  className={`text-sm leading-relaxed ${
                    isDark ? "text-slate-200" : "text-slate-900 font-medium"
                  }`}
                >
                  AIエージェントはお店の発注システム（ツール群）を呼び出して、
                  <strong className={isDark ? "text-white" : "text-slate-950"}>
                    「データ確認 → おすすめ数計算 → 仮登録 → 確定 ／ 店長承認依頼」
                  </strong>
                  を行います。
                </p>
                <div
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm ${
                    isDark
                      ? "border-amber-500/40 bg-amber-950/40 text-amber-100"
                      : "border-amber-500 bg-[#fdf3d7] text-amber-950 font-medium"
                  }`}
                >
                  <Wrench
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      isDark ? "text-amber-300" : "text-amber-800"
                    }`}
                  />
                  <span>
                    ルール違反の確定は
                    <strong>発注システム側のチェック機能でエラーとして弾かれます</strong>
                    。なお、仮登録の<strong>取り消し・修正機能はありません</strong>。
                  </span>
                </div>
              </div>

              {/* 右：お店に分散している4つのデータ */}
              <div
                className={`lg:col-span-7 rounded-xl border p-4 space-y-2.5 ${
                  isDark
                    ? "border-slate-700 bg-[#0b1322]"
                    : "border-slate-400 bg-[#f3f6fa]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2 text-sm sm:text-base font-extrabold ${
                      isDark ? "text-indigo-200" : "text-indigo-950"
                    }`}
                  >
                    <Database
                      className={`h-5 w-5 ${isDark ? "text-indigo-400" : "text-indigo-700"}`}
                    />
                    データ化されている4つの情報（別々のシステムに分散）
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      isDark ? "text-slate-300" : "text-slate-800"
                    }`}
                  >
                    クリックで中身表示
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DIGITIZED_SOURCES.map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => onOpenSources?.(src.id)}
                      className={`group text-left rounded-lg border px-3.5 py-2.5 transition-colors cursor-pointer ${
                        isDark
                          ? "border-slate-700 bg-[#132038] hover:border-cyan-400 hover:bg-cyan-950/40"
                          : "border-slate-400 bg-[#e9eff7] hover:border-blue-700 hover:bg-[#dce8f8]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-sm font-extrabold ${
                            isDark ? "text-white" : "text-slate-950"
                          }`}
                        >
                          {src.index}. {src.title}
                        </span>
                        <ExternalLink
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isDark ? "text-cyan-400" : "text-blue-800"
                          }`}
                        />
                      </div>
                      <div
                        className={`text-xs font-bold mt-0.5 ${
                          isDark ? "text-cyan-300" : "text-indigo-900"
                        }`}
                      >
                        {src.format}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 下部アクションボタン */}
      {!compact && !isZoomed && (onPrev || onOpenAnswerSlide || onNext) && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div>
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm sm:text-base font-bold text-slate-100 hover:border-slate-400 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Act 0（導入）へ戻る
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onOpenAnswerSlide && (
              <button
                type="button"
                onClick={onOpenAnswerSlide}
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-600 bg-slate-800/90 px-5 py-3.5 text-sm sm:text-base font-extrabold text-slate-100 hover:border-emerald-400 hover:text-emerald-200 transition-colors cursor-pointer"
              >
                3商品の数値と正解（SLIDE 02）を見る
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2.5 rounded-2xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 text-base sm:text-lg font-extrabold text-white shadow-xl shadow-cyan-950/60 hover:from-cyan-400 hover:to-blue-500 transition-all cursor-pointer"
              >
                <Building2 className="h-5 w-5" />
                次へ：Act 1 構造ラボ（オブジェクトと関連を触る）
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
