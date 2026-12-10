"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

interface TwoStageHarnessModalProps {
  open: boolean;
  onClose: () => void;
  salmonQty: number;
  adjustedSalmonQty: number;
  shelfCap: number;
  rawMemoOver: boolean;
  salmonWithinBand: boolean;
  simulateLlmViolation: boolean;
  onToggleViolation: () => void;
}

export function TwoStageHarnessModal({
  open,
  onClose,
  salmonQty,
  adjustedSalmonQty,
  shelfCap,
  rawMemoOver,
  salmonWithinBand,
  simulateLlmViolation,
  onToggleViolation,
}: TwoStageHarnessModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const totalShelfA = salmonQty + 19;
  const overCount = Math.max(0, totalShelfA - shelfCap);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(96vw,1120px)] max-h-[92vh] rounded-2xl border-2 border-cyan-500/50 bg-[#0b1322] p-0 text-slate-100 shadow-2xl"
    >
      {/* モーダルヘッダー */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-slate-900 px-5 py-4">
        <div className="space-y-0.5">
          <span className="inline-block rounded bg-cyan-500/20 px-2.5 py-0.5 text-xs font-extrabold text-cyan-200">
            条件③ オントロジーあり · アーキテクチャ詳細
          </span>
          <h3 className="text-base sm:text-xl font-extrabold text-white">
            二段構えの決定論ハーネス（第1段：事前検証 ＋ 第2段：実行時統制ゲート）
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="モーダルを閉じる"
          className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* モーダル本体 */}
      <div className="overflow-y-auto max-h-[82vh] p-5 sm:p-6 space-y-5">
        {/* SVG 実行パイプライン図 */}
        <div className="rounded-2xl border border-slate-700 bg-[#060c17] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm sm:text-base font-extrabold text-cyan-200">
              二段構え実行パイプライン図（効率化 × 最終防衛線）
            </div>
            <button
              type="button"
              onClick={onToggleViolation}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                simulateLlmViolation
                  ? "border-rose-300 bg-rose-500 text-white hover:bg-rose-400"
                  : "border-amber-400/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              {simulateLlmViolation
                ? "LLM暴走テスト：ON（通常パスへ戻す）"
                : "もしLLMが事前案を無視して暴走したら？"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 980 265"
              role="img"
              aria-label="二段構えの決定論ハーネス実行パイプライン図"
              className="w-full min-w-[740px] h-auto select-none"
            >
              <defs>
                <marker
                  id="pipe-arrow-cyan"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                </marker>
                <marker
                  id="pipe-arrow-emerald"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                </marker>
                <marker
                  id="pipe-arrow-rose"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
                </marker>
              </defs>

              {/* 1. 元データ・依頼 */}
              <g transform="translate(14, 42)">
                <rect
                  width="148"
                  height="112"
                  rx="14"
                  fill="#0f172a"
                  stroke="#64748b"
                  strokeWidth="2"
                />
                <text
                  x="74"
                  y="28"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="11"
                  fontWeight="700"
                >
                  INPUT
                </text>
                <text
                  x="74"
                  y="54"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="14"
                  fontWeight="800"
                >
                  元データ・依頼
                </text>
                <text
                  x="74"
                  y="78"
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="11.5"
                >
                  POS・在庫・棚・仕入先
                </text>
                <text
                  x="74"
                  y="96"
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  店長メモ（鮭{salmonQty}個）
                </text>
              </g>

              {/* Arrow 1 -> 2 */}
              <line
                x1="162"
                y1="98"
                x2="196"
                y2="98"
                stroke="#38bdf8"
                strokeWidth="2.5"
                markerEnd="url(#pipe-arrow-cyan)"
              />

              {/* 2. 第1段：事前検証ハーネス */}
              <g transform="translate(200, 26)">
                <rect
                  width="196"
                  height="144"
                  rx="14"
                  fill="#082f49"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                />
                <rect
                  x="14"
                  y="10"
                  width="168"
                  height="22"
                  rx="6"
                  fill="#06b6d4"
                />
                <text
                  x="98"
                  y="25"
                  textAnchor="middle"
                  fill="#020617"
                  fontSize="11.5"
                  fontWeight="800"
                >
                  第1段：事前検証（効率化）
                </text>
                <text
                  x="98"
                  y="54"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="13.5"
                  fontWeight="800"
                >
                  オントロジー事前ハーネス
                </text>
                <text
                  x="98"
                  y="77"
                  textAnchor="middle"
                  fill="#bae6fd"
                  fontSize="11.5"
                >
                  ① Product ─placedOn→ Shelf
                </text>
                <text
                  x="98"
                  y="97"
                  textAnchor="middle"
                  fill={rawMemoOver ? "#fde047" : "#6ee7b7"}
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {rawMemoOver
                    ? `② 棚A合算 ${totalShelfA}/75（+${overCount}超過）`
                    : `② 棚A合算 ${totalShelfA}/75（上限内）`}
                </text>
                <text
                  x="98"
                  y="117"
                  textAnchor="middle"
                  fill="#e0f2fe"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {rawMemoOver
                    ? `③ 推奨 鮭${adjustedSalmonQty}個を事前算出`
                    : "③ 関連制約クリアを確認"}
                </text>
                <text
                  x="98"
                  y="135"
                  textAnchor="middle"
                  fill="#7dd3fc"
                  fontSize="10.5"
                >
                  → 無駄なLLM往復・計算ミスを削減
                </text>
              </g>

              {/* Arrow 2 -> 3 */}
              <line
                x1="396"
                y1="98"
                x2="430"
                y2="98"
                stroke="#38bdf8"
                strokeWidth="2.5"
                markerEnd="url(#pipe-arrow-cyan)"
              />

              {/* 3. LLM（判断・報告） */}
              <g transform="translate(434, 42)">
                <rect
                  width="148"
                  height="112"
                  rx="14"
                  fill={simulateLlmViolation ? "#3b0a18" : "#111c33"}
                  stroke={simulateLlmViolation ? "#fb7185" : "#818cf8"}
                  strokeWidth="2.5"
                  strokeDasharray={simulateLlmViolation ? "6 4" : undefined}
                />
                <text
                  x="74"
                  y="28"
                  textAnchor="middle"
                  fill={simulateLlmViolation ? "#fda4af" : "#a5b4fc"}
                  fontSize="11"
                  fontWeight="800"
                >
                  {simulateLlmViolation ? "異常シミュレーション" : "PROBABILISTIC"}
                </text>
                <text
                  x="74"
                  y="54"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="14"
                  fontWeight="800"
                >
                  外部AI (LLM)
                </text>
                <text
                  x="74"
                  y="78"
                  textAnchor="middle"
                  fill={simulateLlmViolation ? "#fecdd3" : "#cbd5e1"}
                  fontSize="11.5"
                  fontWeight={simulateLlmViolation ? "700" : "400"}
                >
                  {simulateLlmViolation
                    ? "事前案を無視して"
                    : "確定事実をもとに"}
                </text>
                <text
                  x="74"
                  y="96"
                  textAnchor="middle"
                  fill={simulateLlmViolation ? "#fda4af" : "#c7d2fe"}
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {simulateLlmViolation
                    ? "不正確定を出力！"
                    : "判断・完了報告を生成"}
                </text>
              </g>

              {/* Arrow 3 -> 4 */}
              <line
                x1="582"
                y1="98"
                x2="616"
                y2="98"
                stroke={simulateLlmViolation ? "#fb7185" : "#34d399"}
                strokeWidth="2.5"
                markerEnd={
                  simulateLlmViolation
                    ? "url(#pipe-arrow-rose)"
                    : "url(#pipe-arrow-emerald)"
                }
              />

              {/* 4. 第2段：実行時統制ゲート */}
              <g transform="translate(620, 26)">
                <rect
                  width="196"
                  height="144"
                  rx="14"
                  fill={simulateLlmViolation ? "#450a1a" : "#062e26"}
                  stroke={simulateLlmViolation ? "#fb7185" : "#34d399"}
                  strokeWidth="2.5"
                />
                <rect
                  x="12"
                  y="10"
                  width="172"
                  height="22"
                  rx="6"
                  fill={simulateLlmViolation ? "#e11d48" : "#10b981"}
                />
                <text
                  x="98"
                  y="25"
                  textAnchor="middle"
                  fill={simulateLlmViolation ? "#ffffff" : "#022c22"}
                  fontSize="11.5"
                  fontWeight="800"
                >
                  第2段：実行時ゲート（最終防衛線）
                </text>
                <text
                  x="98"
                  y="54"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="13.5"
                  fontWeight="800"
                >
                  決定論バリデーション
                </text>
                <text
                  x="98"
                  y="77"
                  textAnchor="middle"
                  fill={simulateLlmViolation ? "#fecdd3" : "#a7f3d0"}
                  fontSize="11.5"
                >
                  権限枠・棚上限・締切を再検証
                </text>
                <rect
                  x="32"
                  y="88"
                  width="132"
                  height="26"
                  rx="6"
                  fill={simulateLlmViolation ? "#be123c" : "#047857"}
                />
                <text
                  x="98"
                  y="105"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="800"
                >
                  {simulateLlmViolation ? "BLOCKED (INVALID)" : "PASS (VALID)"}
                </text>
                <text
                  x="98"
                  y="133"
                  textAnchor="middle"
                  fill={simulateLlmViolation ? "#fda4af" : "#6ee7b7"}
                  fontSize="10.5"
                >
                  {simulateLlmViolation
                    ? "API実行直前で強制遮断！"
                    : "人間・AI共通の絶対ゲート"}
                </text>
              </g>

              {/* Arrow 4 -> 5 (正常時 vs ブロック時) */}
              {!simulateLlmViolation ? (
                <line
                  x1="816"
                  y1="98"
                  x2="844"
                  y2="98"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  markerEnd="url(#pipe-arrow-emerald)"
                />
              ) : (
                <g>
                  <line
                    x1="816"
                    y1="98"
                    x2="844"
                    y2="98"
                    stroke="#64748b"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <text
                    x="830"
                    y="92"
                    textAnchor="middle"
                    fill="#fb7185"
                    fontSize="15"
                    fontWeight="900"
                  >
                    ✕
                  </text>
                </g>
              )}

              {/* 5. 発注システム起票／店長承認待ち */}
              <g transform="translate(848, 42)">
                <rect
                  width="118"
                  height="112"
                  rx="14"
                  fill="#0f172a"
                  stroke={simulateLlmViolation ? "#34d399" : "#34d399"}
                  strokeWidth="2"
                />
                <text
                  x="59"
                  y="28"
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="10.5"
                  fontWeight="800"
                >
                  OUTPUT
                </text>
                <text
                  x="59"
                  y="54"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="13"
                  fontWeight="800"
                >
                  発注システム
                </text>
                <text
                  x="59"
                  y="76"
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="11"
                >
                  {rawMemoOver ? `推奨 鮭${adjustedSalmonQty}＋梅19` : "安全起票・確定"}
                </text>
                <text
                  x="59"
                  y="96"
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="11"
                  fontWeight="700"
                >
                  店長承認待ち
                </text>
              </g>

              {/* 下部フォールバック帯（通常時：補足 ／ 暴走時：遮断ルート） */}
              {!simulateLlmViolation ? (
                <g transform="translate(200, 195)">
                  <rect
                    width="616"
                    height="48"
                    rx="10"
                    fill="#0f172a"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <text
                    x="308"
                    y="20"
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize="12"
                    fontWeight="800"
                  >
                    役割分担：第1段（事前）＝ LLM往復を減らす効率化 ／ 第2段（実行時）＝ 絶対に破られない統制
                  </text>
                  <text
                    x="308"
                    y="38"
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize="11"
                  >
                    右上の「もしLLMが事前案を無視して暴走したら？」を押すと、第2段の強制遮断を体感できます
                  </text>
                </g>
              ) : (
                <g>
                  <path
                    d="M 718 170 L 718 220 L 907 220 L 907 158"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.5"
                    markerEnd="url(#pipe-arrow-emerald)"
                  />
                  <rect
                    x="220"
                    y="196"
                    width="484"
                    height="48"
                    rx="10"
                    fill="#3b0a18"
                    stroke="#fb7185"
                    strokeWidth="2"
                  />
                  <text
                    x="462"
                    y="217"
                    textAnchor="middle"
                    fill="#fecdd3"
                    fontSize="12.5"
                    fontWeight="800"
                  >
                    第2段ゲートが不正な自動確定を強制ブロック → 台帳汚染0件で安全フォールバック
                  </text>
                  <text
                    x="462"
                    y="235"
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fontSize="11.5"
                    fontWeight="700"
                  >
                    推奨案のまま「店長承認待ち」ルートへ送還（緑の迂回矢印）
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* 詳細トレース 2カラム（左：第1段 ／ 右：第2段） */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 第1段 */}
          <div className="rounded-xl border-2 border-cyan-500/45 bg-cyan-950/20 p-4 space-y-2.5">
            <div className="text-sm sm:text-base font-extrabold text-cyan-200">
              第1段（LLM入力前・効率化）：関連制約の事前検知
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              決まりきった関連探索と容量計算をコードで先に完了することで、無駄なLLM往復や計算ミスを防ぎます。
            </p>
            <ol className="space-y-2 text-xs sm:text-sm text-slate-100 leading-snug">
              <li className="rounded-lg bg-slate-950/75 px-3 py-2">
                <strong className="text-cyan-300">① 関連探索（自動）：</strong>
                <code className="font-mono text-xs sm:text-sm">
                  Product(鮭) ─placedOn→ Shelf(冷蔵段A: 上限75) ←placedOn─ Product(梅)
                </code>
              </li>
              <li className="rounded-lg bg-slate-950/75 px-3 py-2">
                <strong className="text-cyan-300">
                  ② Shelfオブジェクトの容量検証メソッド実行：
                </strong>
                <code className="font-mono text-xs sm:text-sm">
                  Shelf-A.validateCapacity(鮭{salmonQty} + 梅19) ＝{" "}
                  <strong>
                    {totalShelfA}個{" "}
                    {rawMemoOver
                      ? `＞ 上限75個（+${overCount}超過検知）`
                      : "≦ 上限75個（OK）"}
                  </strong>
                </code>
              </li>
              <li className="rounded-lg bg-slate-950/75 px-3 py-2">
                <strong className="text-cyan-300">
                  ③ 確定前の推奨値算出・LLMへ連携：
                </strong>
                {rawMemoOver ? (
                  <span>
                    梅19個を固定し上限から逆算（<code>75 − 19 ＝ {adjustedSalmonQty}個</code>）→ LLM入力前に{" "}
                    <strong>鮭{adjustedSalmonQty}個（推奨・店長承認待ち）</strong> を確定し、報告と起票へ連携。
                  </span>
                ) : (
                  <span>
                    棚上限内のため調整不要。単体±20%・仕入先締切と合わせて判定。
                  </span>
                )}
              </li>
            </ol>
          </div>

          {/* 第2段 */}
          <div
            className={`rounded-xl border-2 p-4 space-y-2.5 transition-colors ${
              simulateLlmViolation
                ? "border-rose-500/70 bg-rose-950/30"
                : "border-emerald-500/45 bg-emerald-950/20"
            }`}
          >
            <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold">
              {simulateLlmViolation ? (
                <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
              )}
              <span
                className={
                  simulateLlmViolation ? "text-rose-200" : "text-emerald-200"
                }
              >
                第2段（API実行直前・最終防衛線）：実行時統制ゲート
              </span>
            </div>

            {!simulateLlmViolation ? (
              <div className="space-y-2.5 text-xs sm:text-sm text-emerald-100 leading-relaxed">
                <div className="rounded-lg bg-slate-950/80 px-3.5 py-3 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-emerald-500/25 border border-emerald-400/50 px-2 py-0.5 font-mono text-xs font-extrabold text-emerald-200">
                      PASS (VALID)
                    </span>
                    <span className="font-bold text-white">
                      LLM出力が権限・棚上限・締切にすべて適合 → 起票を許可
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    人間操作・AI操作のどちらも同じ実行直前ゲートを通すことで、LLMがプロンプトを誤解しても不正な確定書き込みを物理的に防ぎます。
                  </p>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-xs text-slate-200 leading-relaxed">
                  <strong>設計ポイント：</strong>第1段（事前）はLLMの無駄な往復を減らす効率化、第2段（実行時ゲート）は絶対に迂回できない統制として役割を分離しています。
                </div>
              </div>
            ) : (
              <div className="animate-reveal space-y-2.5 text-xs sm:text-sm leading-relaxed">
                <div className="rounded-lg border border-rose-500/50 bg-slate-950/85 px-3 py-2.5 font-mono text-rose-200">
                  <span className="font-sans font-extrabold text-rose-300">
                    LLMの異常出力（第1段の推奨を無視）：
                  </span>
                  <br />
                  {!salmonWithinBand || rawMemoOver
                    ? `confirm_order(sku="ONG-SALMON", qty=${salmonQty}, mode="auto_confirm")`
                    : `confirm_order(sku="ONG-UME", qty=21, mode="auto_confirm")  // 19個を勝手に21個へ改ざん`}
                </div>

                <div className="rounded-lg border border-rose-400/60 bg-rose-950/50 px-3 py-2.5 text-rose-100 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-rose-500 px-2 py-0.5 font-mono text-xs font-extrabold text-white">
                      BLOCKED (INVALID)
                    </span>
                    <span className="font-extrabold text-white">
                      第2段ゲートが発注API実行直前で強制遮断！
                    </span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-rose-100/95 space-y-0.5">
                    {!salmonWithinBand && (
                      <li>
                        権限違反：鮭{salmonQty}個はAI自動確定枠（34〜50個）を超過
                      </li>
                    )}
                    {rawMemoOver && (
                      <li>
                        関連制約違反：冷蔵段A 合計{totalShelfA}/75個（+{overCount}個超過）
                      </li>
                    )}
                    {salmonWithinBand && !rawMemoOver && (
                      <li>
                        改ざん・権限違反：推奨19個（下限21未満）を勝手に21個へ書き換えての自動確定を禁止
                      </li>
                    )}
                  </ul>
                </div>

                <div className="rounded-lg border border-emerald-500/50 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-100 font-bold">
                  ✓ 安全フォールバック：不正な確定書き込み・台帳汚染（未取消残存）は0件のまま阻止し、推奨案で店長承認待ちへ強制送還しました。
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
