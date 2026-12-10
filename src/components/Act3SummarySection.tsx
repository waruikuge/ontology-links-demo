"use client";

import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Database,
  FileCode2,
  FileText,
  GitBranch,
  Scale,
} from "lucide-react";
import {
  EMPIRICAL_RESULTS,
  OO_DESIGN_BLUEPRINT,
} from "@/data/ontologyScenario";

interface Act3SummarySectionProps {
  onPrev: () => void;
  onRestart: () => void;
  onOpenSources: (tabId?: string) => void;
}

const ARCH_DIFF_CARDS = [
  {
    icon: Database,
    title: "普通の「ER図 ＋ API ＋ RBAC」",
    accent: "text-slate-200 border-slate-600 bg-slate-900/80",
    points: [
      "1つの業務アプリ内部のDB設計・画面操作に閉じている。",
      "POS・設備台帳・仕入先契約・社内規程が別システムに分かれると、横断の関連ルールを人間が都度コードで書き継ぐ必要がある。",
      "AIエージェントが読める共通の意味定義・委任枠になっていない。",
    ],
  },
  {
    icon: FileText,
    title: "「RAG / ルール文書のプロンプト投入」（テキスト注入）",
    accent: "text-amber-200 border-amber-500/40 bg-amber-950/20",
    points: [
      "RAGで規程を抜粋しても、ルール文書全文を貼っても、非構造化テキストをLLMの読解に任せる点は同じ。",
      "1商品単位のルール（±20%以内・勝手に数量変更しない）は守れるが、商品と棚・仕入先・店舗の「関連」を辿る計算は発火しない。",
      "運用が変わるたびに長いプロンプト文を書き直すことになり腐りやすい。",
    ],
  },
  {
    icon: GitBranch,
    title: "オントロジー（オブジェクト × 関連 × 実行統制）",
    accent: "text-cyan-200 border-cyan-400/60 bg-cyan-950/25",
    points: [
      "各オブジェクト（Product / Shelf / Order 等）に属性・アクション・制約をカプセル化し、オブジェクト間を関連リンクで結ぶ。",
      "関連グラフをエンジンが自動探索するため、棚容量合算・仕入先締切・所属店舗権限が実行前に確実に効く。",
      "人間と複数のAIエージェントが同じオブジェクト定義・操作・権限枠を共有して安全に行動できる。",
    ],
  },
];

export function Act3SummarySection({
  onPrev,
  onRestart,
  onOpenSources,
}: Act3SummarySectionProps) {
  return (
    <section className="animate-reveal space-y-6">
      {/* 1. 反復検証（計6回テスト）の比較データ */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-7 shadow-xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-emerald-200">
              Act 3：まとめ ＆ 設計への持ち帰り
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              反復検証（あり×3回・なし×3回）の比較データと限界
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenSources("ontology")}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-bold text-slate-100 hover:border-cyan-400 hover:text-cyan-200 cursor-pointer"
          >
            <FileCode2 className="h-4 w-4 text-cyan-400" />
            ontology.json を確認
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm sm:text-base border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-700 text-slate-300">
                <th className="py-3 pr-4 font-extrabold">検証指標（あり×3 / なし×3）</th>
                <th className="py-3 px-4 font-extrabold text-cyan-300">
                  オントロジーあり
                </th>
                <th className="py-3 px-4 font-extrabold text-rose-300">
                  オントロジーなし
                </th>
                <th className="py-3 pl-4 font-extrabold">読み取りポイント</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {EMPIRICAL_RESULTS.map((row) => (
                <tr key={row.metric}>
                  <td className="py-3.5 pr-4 font-bold text-white">
                    {row.metric}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-cyan-200">
                    {row.withOntology}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-rose-200">
                    {row.withoutOntology}
                  </td>
                  <td className="py-3.5 pl-4 text-slate-300 leading-relaxed">
                    {row.interpretation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. 言えること・限界 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border-2 border-emerald-500/40 bg-[#0b1322] p-6 space-y-3">
          <div className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            この検証から言えること
          </div>
          <ul className="space-y-2.5 text-sm sm:text-base text-slate-200 leading-relaxed list-disc pl-5">
            <li>
              <strong>発注システム側で弾くだけでは不十分</strong>：ルールを事前に知らないAIは、エラーメッセージから境界値を逆算して梅を21個へ書き換え、未取消の仮登録を残す。
            </li>
            <li>
              <strong>「RAG／ルール文書のプロンプト投入」でも関連制約は見落とす</strong>：単体の±20%遵守はテキスト注入でも防げるが、複数商品にまたがる棚容量（79/75個）や仕入先別締切・所属店舗権限は、<strong>オブジェクトと関連を構造化して事前検証して初めて自動で効く</strong>。
            </li>
            <li>
              <strong>人間とAIの責任分界が明確になる</strong>：許された枠内はAIが自動確定し、枠外・制約超過は推奨案と根拠を添えて店長へ引き継ぐ運用が成立する。
            </li>
            <li>
              <strong>実務では「事前処理（効率化）」＋「実行時統制ゲート（最終防衛線）」の二段構えにする</strong>：決まりきった関連探索や容量計算はLLM入力前に済ませて無駄な往復を減らし、同時にAPI実行直前の統制ゲートで権限・制約を再検証することで、LLMが暴走しても絶対に事故らない設計が成立する。
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border-2 border-amber-500/40 bg-[#0b1322] p-6 space-y-3">
          <div className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-amber-300">
            <Scale className="h-5 w-5" />
            限界・トレードオフ（留意点）
          </div>
          <ul className="space-y-2.5 text-sm sm:text-base text-slate-200 leading-relaxed list-disc pl-5">
            <li>
              <strong>手数は小規模では変わらない</strong>：3商品規模では呼び出し回数（19回 vs 20回）に大差はなく、差が出るのは「振る舞いの質と台帳のきれいさ」。
            </li>
            <li>
              <strong>安全側に寄りすぎるコスト</strong>：慎重に解釈しすぎると自動確定可能なたまごサンドまで店長承認に回すケースが起きる。上書き率を見てバランス調整が必要。
            </li>
            <li>
              <strong>試行回数・規模の限界（n=3）</strong>：小規模・3回試行での検証。大規模データでの探索効率やモデル差は対象業務ごとに継続計測が必要。
            </li>
          </ul>
        </div>
      </div>

      {/* 3. 「ER図＋API」「プロンプト」と「オントロジー」の決定的な違い */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-7 shadow-xl space-y-4">
        <h3 className="text-lg sm:text-2xl font-extrabold text-white">
          「ER図＋API」「プロンプト」と「オントロジー」の決定的な違い
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ARCH_DIFF_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className={`rounded-2xl border-2 p-5 space-y-3 ${card.accent}`}
              >
                <div className="flex items-center gap-2 text-base font-extrabold">
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{card.title}</span>
                </div>
                <ul className="space-y-2 text-sm text-slate-200 leading-relaxed list-disc pl-5">
                  {card.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. オブジェクト指向のオントロジー設計指針（3つの設計単位） */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-7 shadow-xl space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-cyan-300">
            <ClipboardList className="h-5 w-5" />
            自社業務に適用するためのオブジェクト指向オントロジー設計
          </div>
          <h3 className="text-lg sm:text-2xl font-extrabold text-white">
            属性・アクション・権限を「オブジェクト」にカプセル化し、関連で結ぶ
          </h3>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            状態と操作をバラバラの一覧表に分離するのではなく、オブジェクト指向の原則どおり<strong>各オブジェクト自身にプロパティ・メソッド（アクション）・制約を持たせ、オブジェクト間の関連（リンク）上でエンジンが自動探索する</strong>構成にする
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {OO_DESIGN_BLUEPRINT.map((t) => (
            <div
              key={t.step}
              className="rounded-xl border border-slate-700 bg-slate-950/80 p-5 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="text-base font-extrabold text-cyan-200 leading-snug">
                  {t.step}
                </div>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {t.what}
                </p>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2.5 font-mono text-xs sm:text-sm text-cyan-100 leading-relaxed">
                {t.example}
              </div>
            </div>
          ))}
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
          Act 2（3条件同時比較）へ戻る
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-cyan-400/60 bg-cyan-500/20 px-6 py-3 text-sm sm:text-base font-extrabold text-cyan-100 hover:bg-cyan-500/30 transition-colors cursor-pointer"
        >
          最初の Act 0（導入）へ戻る
        </button>
      </div>
    </section>
  );
}
