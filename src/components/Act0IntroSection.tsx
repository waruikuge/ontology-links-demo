"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  RESTAURANT_INTRO,
  THREE_WAY_COMPARISON,
} from "@/data/ontologyScenario";

interface Act0IntroSectionProps {
  onPrev: () => void;
  onNext: () => void;
}

export function Act0IntroSection({ onPrev, onNext }: Act0IntroSectionProps) {
  const [noShowRanWithout, setNoShowRanWithout] = useState(false);
  const [noShowStepWith, setNoShowStepWith] = useState(0);
  const [managerApprovedFee, setManagerApprovedFee] = useState(false);

  const handleRunWithOntology = () => {
    setManagerApprovedFee(false);
    setNoShowStepWith(RESTAURANT_INTRO.withOntology.steps.length);
  };

  return (
    <section className="animate-reveal space-y-6">
      {/* 1. 飲食店のドタキャン比較ミニデモ（AIエージェント同士の比較） */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-7 shadow-xl space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full border border-indigo-400/50 bg-indigo-500/15 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-indigo-200">
            Act 0：導入（30秒で直感をつかむ）
          </span>
          <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-white leading-snug">
            まずは身近な「飲食店の無断キャンセル（金曜19時・4名）」を例に、左右のボタンを押してAIエージェントの振る舞いの違いを体感してください。
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            左右とも<strong>同じ業務依頼プロンプト</strong>と<strong>同じ業務ツール（API）</strong>を持つAIエージェントです。違いは「オントロジー（関連オブジェクト）＋実行統制ハーネス」の有無だけです。
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-xl border-2 border-amber-500/40 bg-amber-950/25 px-5 py-3.5 text-sm sm:text-base text-amber-100">
          <Clock className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300">発生状況：</strong>
            {RESTAURANT_INTRO.situation}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* 左：オントロジー＋ハーネスなし（規程テキスト＋API直結AIエージェント） */}
          <div className="rounded-2xl border-2 border-rose-500/40 bg-rose-950/10 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 text-base sm:text-lg font-extrabold text-rose-100">
                <Bot className="h-5 w-5 text-rose-400 shrink-0 mt-1" />
                <span>{RESTAURANT_INTRO.withoutOntology.title}</span>
              </div>
              <span className="shrink-0 rounded-full border border-rose-400/50 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-100">
                {RESTAURANT_INTRO.withoutOntology.badge}
              </span>
            </div>

            {/* 実際に渡すプロンプト＋API一覧＋規程テキスト（なし） */}
            <div className="rounded-xl border border-rose-500/30 bg-[#050911] p-3.5 space-y-1.5">
              <div className="text-xs font-extrabold text-rose-300">
                {RESTAURANT_INTRO.withoutOntology.promptLabel}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed text-slate-200">
                {RESTAURANT_INTRO.withoutOntology.promptText}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setNoShowRanWithout(true)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-rose-400/70 bg-rose-600/80 px-4 py-3 text-sm sm:text-base font-extrabold text-white hover:bg-rose-500 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                オントロジーなしAIエージェントを実行する
              </button>
              {noShowRanWithout && (
                <button
                  type="button"
                  onClick={() => setNoShowRanWithout(false)}
                  aria-label="リセット"
                  className="rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-3 text-sm font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>

            {noShowRanWithout && (
              <div className="animate-reveal space-y-3">
                <ol className="space-y-2.5">
                  {RESTAURANT_INTRO.withoutOntology.steps.map((s, idx) => (
                    <li
                      key={s.action}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm sm:text-base ${
                        s.status === "error"
                          ? "border-rose-500/60 bg-rose-950/40 text-rose-100"
                          : s.status === "warn"
                            ? "border-amber-400/50 bg-amber-950/30 text-amber-100"
                            : "border-slate-700 bg-slate-950/80 text-slate-100"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          s.status === "error"
                            ? "bg-rose-500/30 text-rose-200"
                            : s.status === "warn"
                              ? "bg-amber-500/30 text-amber-200"
                              : "bg-slate-800 text-emerald-300"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex-1 space-y-0.5">
                        <div
                          className={`text-xs font-extrabold ${
                            s.status === "error"
                              ? "text-rose-300"
                              : s.status === "warn"
                                ? "text-amber-300"
                                : "text-emerald-300"
                          }`}
                        >
                          {s.layer}
                        </div>
                        <div className="leading-relaxed">{s.action}</div>
                      </div>
                      {s.status === "error" ? (
                        <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                      ) : s.status === "warn" ? (
                        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                    </li>
                  ))}
                </ol>

                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/50 bg-rose-950/35 p-3.5 text-sm text-rose-100 leading-relaxed">
                  <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                  <span>{RESTAURANT_INTRO.withoutOntology.limitation}</span>
                </div>
              </div>
            )}
          </div>

          {/* 右：オントロジー＋ハーネスありAIエージェント */}
          <div className="rounded-2xl border-2 border-cyan-400/50 bg-cyan-950/15 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 text-base sm:text-lg font-extrabold text-cyan-200">
                <Sparkles className="h-5 w-5 text-cyan-400 shrink-0 mt-1" />
                <span>{RESTAURANT_INTRO.withOntology.title}</span>
              </div>
              <span className="shrink-0 rounded-full bg-cyan-500/20 border border-cyan-400/50 px-3 py-1 text-xs font-bold text-cyan-100">
                {RESTAURANT_INTRO.withOntology.badge}
              </span>
            </div>

            {/* 実際に渡すプロンプト＋オントロジー構造（あり） */}
            <div className="rounded-xl border border-cyan-500/40 bg-[#050911] p-3.5 space-y-1.5">
              <div className="text-xs font-extrabold text-cyan-300">
                {RESTAURANT_INTRO.withOntology.promptLabel}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed text-cyan-100">
                {RESTAURANT_INTRO.withOntology.promptText}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRunWithOntology}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-3 text-sm sm:text-base font-extrabold text-white hover:from-cyan-400 hover:to-blue-500 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                オントロジー＋ハーネスありAIエージェントを実行する
              </button>
              {noShowStepWith > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setNoShowStepWith(0);
                    setManagerApprovedFee(false);
                  }}
                  aria-label="リセット"
                  className="rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-3 text-sm font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>

            {noShowStepWith > 0 && (
              <div className="animate-reveal space-y-3">
                <ol className="space-y-2.5">
                  {RESTAURANT_INTRO.withOntology.steps
                    .slice(0, noShowStepWith)
                    .map((s, idx) => (
                      <li
                        key={s.action}
                        className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm sm:text-base ${
                          s.status === "approval"
                            ? "border-amber-400/50 bg-amber-950/25 text-amber-100"
                            : "border-slate-700 bg-slate-950/80 text-slate-100"
                        }`}
                      >
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800 font-mono text-xs font-bold text-cyan-300">
                          {idx + 1}
                        </span>
                        <div className="flex-1 space-y-0.5">
                          <div className="text-xs font-extrabold text-cyan-300">
                            {s.layer}
                          </div>
                          <div className="leading-relaxed">{s.action}</div>
                        </div>
                        {s.status === "done" ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <UserCheck className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                        )}
                      </li>
                    ))}
                </ol>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-slate-900/90 px-4 py-3 text-sm">
                  <span className="font-bold text-slate-100">
                    {managerApprovedFee
                      ? "✓ 店長承認済み：予約ID 0917-4 へのキャンセル料請求を確定しました。"
                      : "店長承認待ち：キャンセル料（50%）を請求しますか？"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setManagerApprovedFee((v) => !v)}
                    className={`rounded-xl px-4 py-2 text-sm font-extrabold transition-colors cursor-pointer ${
                      managerApprovedFee
                        ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/50"
                        : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                    }`}
                  >
                    {managerApprovedFee ? "承認済（戻す）" : "店長として承認する"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. なぜDWHでもRAG（テキスト注入）でも足りないのか（3軸比較マトリクス） */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-7 shadow-xl space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-lg sm:text-2xl font-extrabold text-white">
            なぜDWHでも、RAG（ルール文書のプロンプト投入）でも足りないのか？
          </h3>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            RAGで検索した規程抜粋を渡すのも、ルール文書全文をプロンプトへ貼るのも、本質的にはどちらも<strong>「非構造化テキストをプロンプトへ注入してLLMの読解に任せる」</strong>アプローチです（全文投入＝検索漏れゼロのRAG）。
            しかし別システムをまたぐ物理制約や権限は、<strong>関連を持つオブジェクト（オントロジー）と、それを解釈して事前検証する実行統制ハーネス</strong>が揃って初めて確実に効かせられます。
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] table-fixed text-left text-sm sm:text-base border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-700 text-slate-300">
                <th className="py-3 pr-4 font-extrabold w-[16%]">比較軸</th>
                <th className="py-3 px-4 font-extrabold w-[22%]">
                  DWH / データ基盤
                  <span className="block text-xs font-normal text-slate-400">
                    （集計・参照）
                  </span>
                </th>
                <th className="py-3 px-4 font-extrabold text-amber-200 w-[31%]">
                  RAG / ルール文書のプロンプト投入
                  <span className="block text-xs font-normal text-amber-200/75">
                    （非構造化テキストのコンテキスト注入）
                  </span>
                </th>
                <th className="py-3 pl-4 pr-3 font-extrabold text-cyan-300 bg-cyan-950/30 rounded-t-xl w-[31%]">
                  オントロジー ＋ 実行統制ハーネス
                  <span className="block text-xs font-normal text-cyan-200/80">
                    （関連を持つオブジェクト × 決定論ハーネス）
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {THREE_WAY_COMPARISON.map((row) => (
                <tr key={row.axis}>
                  <td className="py-3.5 pr-4 font-bold text-slate-100">
                    {row.axis}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 leading-relaxed">
                    {row.dwh}
                  </td>
                  <td className="py-3.5 px-4 text-amber-100 leading-relaxed">
                    {row.textInjection}
                  </td>
                  <td className="py-3.5 pl-4 pr-3 font-bold text-cyan-100 bg-cyan-950/30 leading-relaxed">
                    {row.ontology}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* フッターナビ */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm sm:text-base font-bold text-slate-100 hover:border-slate-400 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          前提スライドへ戻る
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 text-base font-extrabold text-white shadow-lg hover:from-cyan-400 hover:to-blue-500 transition-colors cursor-pointer"
        >
          次へ：Act 1 構造ラボ（オブジェクトと関連を触る）
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
