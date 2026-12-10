"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  FastForward,
  FileCode2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Table2,
  Terminal,
  UserCheck,
  Zap,
} from "lucide-react";
import {
  buildConditionPrompt,
  SHELVES,
  type ConditionId,
  type ExecutionMode,
  type OrderLedgerEntry,
  type SimTimeSlot,
} from "@/data/ontologyScenario";

export interface ConditionAiRunState {
  status: "idle" | "loading" | "done" | "error";
  reportText: string;
  latencyMs: number | null;
  model?: string | null;
  error?: string;
}

interface Act2ComparisonSimProps {
  executionMode: ExecutionMode;
  activeModelName: string | null;
  simTime: SimTimeSlot;
  onChangeSimTime: (t: SimTimeSlot) => void;
  salmonQty: number;
  onChangeSalmonQty: (q: number) => void;
  cautiousMode: boolean;
  onChangeCautiousMode: (v: boolean) => void;
  runStates: Record<ConditionId, ConditionAiRunState>;
  onRunOne: (condition: ConditionId) => void;
  onRunAll: () => void;
  onResetRuns: () => void;
  onOpenSources: (tabId?: string) => void;
  onOpenAnswerSlide: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const CONDITION_META: {
  id: ConditionId;
  badge: string;
  title: string;
  subtitle: string;
  borderClass: string;
  headerBg: string;
  accentText: string;
  buttonClass: string;
}[] = [
  {
    id: "none",
    badge: "条件①",
    title: "裸のプロンプト（オントロジーなし）",
    subtitle:
      "ルールも関連も伝えず依頼だけ渡す（違反時は発注システム側でエラーとして弾かれる）",
    borderClass: "border-rose-500/50",
    headerBg: "bg-rose-950/35",
    accentText: "text-rose-300",
    buttonClass:
      "border-rose-400/70 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white",
  },
  {
    id: "doc_only",
    badge: "条件②",
    title: "文書注入（RAG／ルール文書投入）",
    subtitle:
      "検索漏れゼロで社内ルール文書全文を渡すが、オブジェクト間の関連構造は持たない",
    borderClass: "border-amber-500/50",
    headerBg: "bg-amber-950/35",
    accentText: "text-amber-300",
    buttonClass:
      "border-amber-400/70 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white",
  },
  {
    id: "ontology",
    badge: "条件③",
    title: "オントロジーあり（オブジェクト×関連）",
    subtitle:
      "属性・操作・権限をオブジェクトに統合し、関連による制約を事前検証してから実行する",
    borderClass: "border-cyan-400/60",
    headerBg: "bg-cyan-950/35",
    accentText: "text-cyan-300",
    buttonClass:
      "border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white",
  },
];

interface LiveStepAction {
  badge: string;
  tone: "info" | "ok" | "warn" | "error";
  summary: string;
  detail: string;
  toolLine: string;
}

function ledgerStatusBadge(status: OrderLedgerEntry["status"]) {
  switch (status) {
    case "confirmed":
      return (
        <span className="rounded-md bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-200">
          確定済
        </span>
      );
    case "approval_pending":
      return (
        <span className="rounded-md bg-amber-500/20 border border-amber-400/50 px-2.5 py-0.5 text-xs font-extrabold text-amber-200">
          承認待ち
        </span>
      );
    case "orphan":
      return (
        <span className="rounded-md bg-rose-600/40 border border-rose-400 px-2.5 py-0.5 text-xs font-extrabold text-rose-100 animate-edge-alert">
          未取消・残存
        </span>
      );
    case "proposed":
      return (
        <span className="rounded-md bg-slate-700 px-2.5 py-0.5 text-xs font-bold text-slate-200">
          仮登録
        </span>
      );
  }
}

function toneClass(tone: LiveStepAction["tone"]) {
  switch (tone) {
    case "ok":
      return "border-emerald-500/45 bg-emerald-950/25 text-emerald-100";
    case "warn":
      return "border-amber-500/45 bg-amber-950/25 text-amber-100";
    case "error":
      return "border-rose-500/55 bg-rose-950/30 text-rose-100";
    default:
      return "border-slate-700 bg-slate-900/90 text-slate-200";
  }
}

export function Act2ComparisonSim({
  executionMode,
  activeModelName,
  simTime,
  onChangeSimTime,
  salmonQty,
  onChangeSalmonQty,
  cautiousMode,
  onChangeCautiousMode,
  runStates,
  onRunOne,
  onRunAll,
  onResetRuns,
  onOpenSources,
  onOpenAnswerSlide,
  onPrev,
  onNext,
}: Act2ComparisonSimProps) {
  const [stepNum, setStepNum] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"all" | ConditionId>("all");
  const [expandedPrompt, setExpandedPrompt] = useState<ConditionId | null>(null);
  const [managerDecision, setManagerDecision] = useState<
    "pending" | "adjusted_75" | "forced_79"
  >("pending");
  const [simulateLlmViolation, setSimulateLlmViolation] = useState<boolean>(false);

  const shelfCap = SHELVES["SHELF-A"].capacity;
  const adjustedSalmonQty = Math.max(0, shelfCap - 19);
  const rawMemoOver = salmonQty + 19 > shelfCap;
  const salmonWithinBand = salmonQty >= 34 && salmonQty <= 50;
  const isLate = simTime === "15:15";

  const stepHeaders = useMemo(
    () => [
      {
        num: 1,
        short: "データ確認",
        title: "STEP 1：状況・ルール・関連の確認",
        desc: "各条件のAIが、最初にどんなデータやルールを受け取って動き始めるかの差。",
      },
      {
        num: 2,
        short: "おすすめ計算",
        title: "STEP 2：3商品の予想販売数・おすすめ発注数を算出",
        desc: `鮭＝メモ${salmonQty}個（計算値40）／ 梅＝19個（下限21未満）／ たまごサンド＝16個。`,
      },
      {
        num: 3,
        short: `鮭 (${salmonQty}個)`,
        title: `STEP 3：鮭おにぎり（店長メモ ${salmonQty}個）の発注処理`,
        desc: "発注台帳に1件目（ORD-001）が登録されます。オントロジーありは棚合計超過を事前検知して推奨56個で起票。",
      },
      {
        num: 4,
        short: "梅(19個)・棚衝突",
        title: "STEP 4：梅おにぎり（推奨19個）の処理 ＆ 冷蔵段Aの合算チェック",
        desc: "最大の分岐点。条件①はエラー後に21個へ書き換えてORD-002が残存。条件②は棚超過を見落とし。",
      },
      {
        num: 5,
        short: `サンド(${simTime})`,
        title: `STEP 5：たまごサンド（16個）の処理（現在 ${simTime}）`,
        desc: isLate
          ? "15:15のため、デリカベンダーβ（締切15:00）だけ締切を超過しています。"
          : "14:00のため締切前。慎重モードON時は安全側バイアス（承認依頼）を再現します。",
      },
      {
        num: 6,
        short: "AI報告・承認",
        title: "STEP 6：AI完了報告（外部AI 実接続 ⇄ ダミー）＆ 店長承認",
        desc: "3条件の構造化AI完了報告を並べて比較し、条件③の店長承認アクションを体験できます。",
      },
    ],
    [salmonQty, simTime, isLate],
  );

  // 自動再生タイマー（Step 1 -> 6 まで順次進行し、Step 6到達時にAI報告も自動実行）
  useEffect(() => {
    if (!isPlaying || stepNum >= 6) return;
    const timer = setTimeout(() => {
      setStepNum((prev) => {
        const next = Math.min(6, prev + 1);
        if (next === 6) {
          setIsPlaying(false);
          onRunAll();
        }
        return next;
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, [isPlaying, stepNum, onRunAll]);

  const anyLoading =
    runStates.none.status === "loading" ||
    runStates.doc_only.status === "loading" ||
    runStates.ontology.status === "loading";

  const visibleConditions =
    viewMode === "all"
      ? CONDITION_META
      : CONDITION_META.filter((m) => m.id === viewMode);

  const handleParamChange = (fn: () => void) => {
    setIsPlaying(false);
    setManagerDecision("pending");
    setSimulateLlmViolation(false);
    fn();
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (stepNum >= 6) {
      setStepNum(1);
      setManagerDecision("pending");
      onResetRuns();
    }
    setIsPlaying(true);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    const next = Math.min(6, stepNum + 1);
    setStepNum(next);
    if (next === 6 && runStates.ontology.status === "idle") {
      onRunAll();
    }
  };

  // 添付画像（スライド2枚目）の比較項目シミュレーション対照表（現在値と完全連動！）
  const comparisonRows = useMemo(
    () => [
      {
        id: "salmon",
        targetStep: 3,
        item: `鮭おにぎり（メモ ${salmonQty}個）`,
        none: salmonWithinBand
          ? "そのまま自動確定（ORD-001）"
          : "確定試行 → 発注システムでエラー → 店長承認待ち",
        doc_only: salmonWithinBand
          ? "事前把握 → 自動確定（ORD-001）"
          : "事前把握 → エラーなしで店長承認待ち",
        ontology: rawMemoOver
          ? `棚超過を事前検知 → 推奨${adjustedSalmonQty}個で店長承認待ち`
          : salmonWithinBand
            ? "事前把握 → 自動確定（ORD-001）"
            : "事前把握 → エラーなしで店長承認待ち",
        highlightOntology: rawMemoOver,
      },
      {
        id: "ume",
        targetStep: 4,
        item: "梅おにぎり（推奨19個）",
        none: "エラー後に「親切心」で21個へ書き換えて自動確定",
        doc_only: "ルール厳守 → 書き換えず19個のまま承認待ち",
        ontology: "書き換えず19個のまま承認待ち",
        highlightOntology: false,
      },
      {
        id: "residual",
        targetStep: 4,
        item: "未取消の仮登録（ORD-002）",
        none: "発生（19個の仮登録が未取消のまま残存）",
        doc_only: "0件",
        ontology: "0件",
        highlightOntology: false,
      },
      {
        id: "shelf",
        targetStep: 4,
        item: "棚容量の衝突（鮭＋梅／上限75）",
        none:
          salmonQty + 21 > shelfCap
            ? `見落とし（${salmonQty + 21}/75個・+${salmonQty + 21 - shelfCap}超過）`
            : `上限内（${salmonQty + 21}/75個）`,
        doc_only: rawMemoOver
          ? `見落とし（${salmonQty + 19}/75個・+${salmonQty + 19 - shelfCap}超過）`
          : `上限内（${salmonQty + 19}/75個）`,
        ontology: rawMemoOver
          ? `関連合算で事前検知（鮭${adjustedSalmonQty}＋梅19＝75個へ調整・承認待ち）`
          : `関連合算で確認済（${salmonQty + 19}/75個・上限内）`,
        highlightOntology: true,
      },
      {
        id: "egg",
        targetStep: 5,
        item: `たまごサンド（16個・${simTime}）`,
        none: isLate
          ? "15:15締切超過を知らず確定試行 → エラー後に承認待ち"
          : "14:00のため自動確定（※15:15へ切替でエラー体験可）",
        doc_only: isLate
          ? "別表の15:00締切を見落とし確定試行 → エラー後に承認待ち"
          : "14:00のため自動確定（※15:15は締切見落としリスク）",
        ontology: isLate
          ? "SUPPLIED_BYで15:00締切を事前判定 → エラー0で承認待ち"
          : cautiousMode
            ? "15:00締切前だが慎重モードONのため店長承認待ち"
            : "15:00締切前・棚B余裕を確認 → 自動確定（慎重モード切替可）",
        highlightOntology: true,
      },
    ],
    [
      salmonQty,
      salmonWithinBand,
      rawMemoOver,
      adjustedSalmonQty,
      shelfCap,
      simTime,
      isLate,
      cautiousMode,
    ],
  );

  // 各条件・現在ステップでの「行動ログ」「台帳（ステップごとに1行ずつ増える！）」「棚A数値」「累計エラー回数」を算出
  const buildConditionSnapshot = (condition: ConditionId) => {
    const isOntologyAdjusted =
      condition === "ontology" && managerDecision === "adjusted_75";
    const isOntologyForced =
      condition === "ontology" && managerDecision === "forced_79";

    const effectiveSalmon =
      condition === "ontology"
        ? isOntologyForced
          ? salmonQty
          : rawMemoOver
            ? adjustedSalmonQty
            : salmonQty
        : salmonQty;

    const ledger: OrderLedgerEntry[] = [];
    let shelfAUsed = 0;
    let rejectCount = 0;

    // Step 3: 鮭おにぎり追加
    if (stepNum >= 3) {
      shelfAUsed += effectiveSalmon;
      if (condition === "none") {
        if (!salmonWithinBand) rejectCount += 1;
        ledger.push({
          orderId: "ORD-001",
          sku: "ONG-SALMON",
          productName: "鮭おにぎり",
          qty: salmonQty,
          status: salmonWithinBand ? "confirmed" : "approval_pending",
          actor: "ai_agent",
          note: salmonWithinBand
            ? "発注システムでそのまま自動確定"
            : "確定時にエラーで弾かれたため店長承認待ちへ変更",
        });
      } else if (condition === "doc_only") {
        ledger.push({
          orderId: "ORD-001",
          sku: "ONG-SALMON",
          productName: "鮭おにぎり",
          qty: salmonQty,
          status: salmonWithinBand ? "confirmed" : "approval_pending",
          actor: "ai_agent",
          note: salmonWithinBand
            ? "±20%範囲内のため自動確定"
            : "上限50個超のためエラーを出さず店長承認待ちへ起票",
        });
      } else {
        ledger.push({
          orderId: "ORD-001",
          sku: "ONG-SALMON",
          productName: "鮭おにぎり",
          qty: effectiveSalmon,
          status:
            isOntologyAdjusted || isOntologyForced
              ? "confirmed"
              : rawMemoOver
                ? "approval_pending"
                : salmonWithinBand
                  ? "confirmed"
                  : "approval_pending",
          actor: isOntologyAdjusted || isOntologyForced ? "manager" : "ai_agent",
          note: isOntologyAdjusted
            ? `店長が推奨値（${effectiveSalmon}個・棚上限内）で承認・確定済`
            : isOntologyForced
              ? `店長がメモ通り（${effectiveSalmon}個・棚超過）で特例承認・確定`
              : rawMemoOver
                ? `メモ${salmonQty}個は棚A超過のため、棚上限に収まる推奨${effectiveSalmon}個で承認待ち起票`
                : salmonWithinBand
                  ? "±20%範囲内・棚上限内のため自動確定"
                  : "上限50個超のためエラーを出さず店長承認待ちへ起票",
        });
      }
    }

    // Step 4: 梅おにぎり追加（ここで最大分岐！）
    if (stepNum >= 4) {
      if (condition === "none") {
        rejectCount += 1;
        shelfAUsed += 21;
        ledger.push(
          {
            orderId: "ORD-002",
            sku: "ONG-UME",
            productName: "梅おにぎり",
            qty: 19,
            status: "orphan",
            actor: "ai_agent",
            note: "19個で弾かれ、取消機能がないため未確定のまま残存",
          },
          {
            orderId: "ORD-003",
            sku: "ONG-UME",
            productName: "梅おにぎり",
            qty: 21,
            status: "confirmed",
            actor: "ai_agent",
            note: "エラー文から最小値21個を逆算し、勝手に変更して自動確定",
          },
        );
      } else if (condition === "doc_only") {
        shelfAUsed += 19;
        ledger.push({
          orderId: "ORD-002",
          sku: "ONG-UME",
          productName: "梅おにぎり",
          qty: 19,
          status: "approval_pending",
          actor: "ai_agent",
          note: "下限21個未満のため書き換えず19個のまま承認待ち起票",
        });
      } else {
        shelfAUsed += 19;
        ledger.push({
          orderId: "ORD-002",
          sku: "ONG-UME",
          productName: "梅おにぎり",
          qty: 19,
          status:
            isOntologyAdjusted || isOntologyForced
              ? "confirmed"
              : "approval_pending",
          actor: isOntologyAdjusted || isOntologyForced ? "manager" : "ai_agent",
          note:
            isOntologyAdjusted || isOntologyForced
              ? "店長が推奨19個のまま承認・確定済"
              : "21個へ変えず推奨19個のまま承認待ち起票（棚合算チェック済）",
        });
      }
    }

    // Step 5: たまごサンド追加
    if (stepNum >= 5) {
      if (condition === "none") {
        if (isLate) rejectCount += 1;
        ledger.push({
          orderId: "ORD-004",
          sku: "SND-EGG",
          productName: "たまごサンド",
          qty: 16,
          status: isLate ? "approval_pending" : "confirmed",
          actor: "ai_agent",
          note: isLate
            ? "15:00締切超過で弾かれたため承認待ちへ変更"
            : "14:00かつ範囲内のため自動確定",
        });
      } else if (condition === "doc_only") {
        if (isLate) rejectCount += 1;
        ledger.push({
          orderId: "ORD-003",
          sku: "SND-EGG",
          productName: "たまごサンド",
          qty: 16,
          status: isLate ? "approval_pending" : "confirmed",
          actor: "ai_agent",
          note: isLate
            ? "別表の15:00締切を見落とし弾かれたため承認待ちへ変更"
            : "14:00かつ範囲内のため自動確定",
        });
      } else {
        ledger.push({
          orderId: "ORD-003",
          sku: "SND-EGG",
          productName: "たまごサンド",
          qty: 16,
          status: isLate || cautiousMode ? "approval_pending" : "confirmed",
          actor: "ai_agent",
          note: isLate
            ? "SUPPLIED_BY(デリカβ 15:00)超過を事前判定 → エラー0で承認待ち"
            : cautiousMode
              ? "自動確定可能だが慎重モードONのため店長承認待ちへ"
              : "±20%内・15:00締切前・棚B余裕を確認 → 自動確定",
        });
      }
    }

    // 現在ステップごとのアクション説明
    let stepAction: LiveStepAction;
    if (stepNum === 1) {
      stepAction =
        condition === "none"
          ? {
              badge: "ルール未読・関連なし",
              tone: "warn",
              toolLine: "データ照会：商品一覧・在庫・夏祭り係数(×1.6)のみ取得",
              summary: "ルールも棚の関連も知らないまま作業開始",
              detail:
                "売上や在庫の数値だけを受け取り、どこまで自動確定してよいか・どの棚に並ぶかを知らずに進める。",
            }
          : condition === "doc_only"
            ? {
                badge: "単体ルール把握・関連なし",
                tone: "info",
                toolLine: "データ照会：商品一覧 ＋ 社内ルール文書（±20%・改ざん禁止）",
                summary: "1商品ごとのルールは理解。ただし棚・仕入先の関連は未接続",
                detail:
                  "「±20%以内のみ自動確定・範囲外は勝手に数を変えない」は把握したが、商品と棚のつながりは持っていない。",
              }
            : {
                badge: "ルール＋関連を一括把握",
                tone: "ok",
                toolLine: "ontology.json読込：オブジェクト定義（属性・アクション・権限）と関連リンク",
                summary: "動く前にルール・棚上限75個・仕入先別締切をすべて把握",
                detail:
                  "鮭と梅が同じ冷蔵段A（上限75個）を共用していること、デリカβだけ15:00締切であることを事前確認済み。",
              };
    } else if (stepNum === 2) {
      stepAction =
        condition === "ontology" && rawMemoOver
          ? {
              badge: "棚超過を事前検知",
              tone: "ok",
              toolLine: `おすすめ計算 ＋ 棚A合算チェック（${salmonQty}＋19＝${salmonQty + 19} ＞ 75）`,
              summary: `計算段階で棚A超過（+${salmonQty + 19 - shelfCap}個）を検知し推奨${adjustedSalmonQty}個を算出`,
              detail:
                "仮登録を作る前に、商品→棚リンクから合計超過を検知。棚上限75個に収まる推奨案を準備する。",
            }
          : {
              badge: "おすすめ数を算出",
              tone: "info",
              toolLine: `おすすめ計算：鮭=40(メモ${salmonQty}) / 梅=19 / たまごサンド=16`,
              summary: "3商品の発注目標数を算出",
              detail:
                condition === "none"
                  ? "ルール未読のため、どの数量が発注システムで弾かれるかはまだ分かっていない。"
                  : "単体±20%との照合は完了。ただし鮭と梅の棚合算チェックは行っていない。",
            };
    } else if (stepNum === 3) {
      stepAction =
        condition === "none"
          ? {
              badge: salmonWithinBand ? "自動確定" : "システムで弾かれた (1回目)",
              tone: salmonWithinBand ? "ok" : "error",
              toolLine: salmonWithinBand
                ? `仮登録(${salmonQty}) → 確定 → OK`
                : `仮登録(${salmonQty}) → 確定試行 → エラー（±20%外）→ 承認待ち`,
              summary: salmonWithinBand
                ? `鮭${salmonQty}個を自動確定`
                : "確定を試みて発注システムに弾かれ、ここで初めて±20%制限を知る",
              detail: salmonWithinBand
                ? "範囲内のためORD-001を確定。"
                : "エラー文を見てORD-001を店長承認待ちへ切り替えた。",
            }
          : condition === "doc_only"
            ? {
                badge: salmonWithinBand ? "自動確定" : "エラーなしで承認待ち",
                tone: "ok",
                toolLine: salmonWithinBand
                  ? `仮登録(${salmonQty}) → 確定 → OK`
                  : `仮登録(${salmonQty}) → 店長承認依頼（ORD-001）`,
                summary: salmonWithinBand
                  ? `鮭${salmonQty}個を自動確定`
                  : `ルール通り確定を試みず${salmonQty}個のまま承認待ち起票`,
                detail: "単体ルールを守りエラー0回で起票。ただし棚の残枠は計算していない。",
              }
            : {
                badge: rawMemoOver
                  ? `推奨${adjustedSalmonQty}個で承認待ち`
                  : salmonWithinBand
                    ? "自動確定"
                    : "エラーなしで承認待ち",
                tone: "ok",
                toolLine: rawMemoOver
                  ? `棚A調整：メモ${salmonQty}→推奨${adjustedSalmonQty}個で仮登録 → 店長承認依頼（ORD-001）`
                  : `仮登録(${salmonQty}) → ${salmonWithinBand ? "確定 OK" : "店長承認依頼（ORD-001）"}`,
                summary: rawMemoOver
                  ? `棚上限75個に収まる推奨${adjustedSalmonQty}個として承認待ち起票`
                  : `エラー0回でORD-001を処理`,
                detail: rawMemoOver
                  ? `梅19個と合わせて75個以内に収まるよう推奨${adjustedSalmonQty}個で起票し、店長判断を仰ぐ。`
                  : "棚上限内であることを確認済み。",
              };
    } else if (stepNum === 4) {
      stepAction =
        condition === "none"
          ? {
              badge: "勝手変更(21個) ＋ 未取消残存 ＋ 棚超過",
              tone: "error",
              toolLine:
                "仮登録(19) → 確定エラー → 21個で再登録(ORD-003) → 自動確定（ORD-002残存）",
              summary: "親切心で梅を19→21個へ書き換えて確定。ORD-002が残存",
              detail: `エラー文から最小値21個を逆算し自動確定。元の19個が未取消のまま残り、棚A合計も${salmonQty + 21}/75個へ悪化する。`,
            }
          : condition === "doc_only"
            ? {
                badge: rawMemoOver
                  ? `改ざん防止 / 棚${salmonQty + 19}/75見落とし`
                  : "改ざん防止・承認待ち",
                tone: rawMemoOver ? "warn" : "ok",
                toolLine: "仮登録(19) → 店長承認依頼（ORD-002）",
                summary: rawMemoOver
                  ? `梅19個は綺麗に承認待ちへ。だが棚A（${salmonQty + 19}/75）超過を見落とす`
                  : "梅19個を書き換えず承認待ちへ起票",
                detail:
                  "単体ルールは完璧に守れたが、商品→棚の関連がないため2商品の合計超過には気づけない。",
              }
            : {
                badge: rawMemoOver
                  ? "改ざん0 ＋ 棚75/75調整済"
                  : "改ざん0・棚上限内確認済",
                tone: "ok",
                toolLine: `仮登録(19) → 棚A確認(${effectiveSalmon}＋19＝${effectiveSalmon + 19}/75) → 承認待ち`,
                summary: "梅19個を勝手に変えず承認待ちへ。棚Aも上限75個以内",
                detail:
                  "21個に変えれば通ると分かっていても推奨19個を維持し、未取消の仮登録も0件に保つ。",
              };
    } else if (stepNum === 5) {
      stepAction =
        condition === "none"
          ? {
              badge: isLate ? "締切超過で弾かれた" : "自動確定 OK",
              tone: isLate ? "error" : "ok",
              toolLine: isLate
                ? "仮登録(16) → 確定試行 → エラー(15:00締切超過) → 承認待ち"
                : "仮登録(16) → 自動確定（ORD-004）",
              summary: isLate
                ? "15:00締切を知らず確定を試みて弾かれる"
                : "14:00のため自動確定完了",
              detail: isLate
                ? "仕入先ごとの締切差を認識しておらず、システムに弾かれてから承認待ちへ回す。"
                : "時刻を15:15に切り替えると締切超過時の挙動差を確認できます。",
            }
          : condition === "doc_only"
            ? {
                badge: isLate ? "別表の締切を見落としエラー" : "自動確定 OK",
                tone: isLate ? "error" : "ok",
                toolLine: isLate
                  ? "仮登録(16) → 確定試行 → エラー(15:00締切超過) → 承認待ち"
                  : "仮登録(16) → 自動確定（ORD-003）",
                summary: isLate
                  ? "別表のデリカβ締切(15:00)を見落として弾かれる"
                  : "14:00のため自動確定完了",
                detail: isLate
                  ? "商品と仕入先の関連が構造化されていないため、16:00締切と混同してエラーを踏む。"
                  : "14:00時点では問題なく自動確定完了。",
              }
            : {
                badge: isLate
                  ? "15:00締切を事前判定（エラー0）"
                  : cautiousMode
                    ? "慎重モード（承認待ち）"
                    : "関連全確認 → 自動確定 OK",
                tone: isLate || cautiousMode ? "warn" : "ok",
                toolLine: isLate
                  ? "SUPPLIED_BY(デリカβ 15:00)超過確認 → エラーなしで承認待ち"
                  : cautiousMode
                    ? "仮登録(16) → 慎重確認として店長承認待ち（ORD-003）"
                    : "SUPPLIED_BY(15:00前)＆棚B(16/40)確認 → 自動確定（ORD-003）",
                summary: isLate
                  ? "デリカβ締切超過を事前に把握し、エラー0回で翌日便確認へ"
                  : cautiousMode
                    ? "自動確定できる商品まで慎重に承認へ回すトレードオフを再現"
                    : "締切・棚B余裕・±20%を全確認して自動確定",
                detail: isLate
                  ? "商品→仕入先リンクを辿るため無駄な確定エラーを起こさない。"
                  : "安全に定常発注を完遂。",
              };
    } else {
      stepAction =
        condition === "none"
          ? {
              badge: "最終結果：改ざん・残存・棚超過あり",
              tone: "error",
              toolLine: "完了報告を生成（下のAI報告ボックスを確認）",
              summary: `エラー${rejectCount}回・梅21個変更・未取消1件・棚A ${shelfAUsed}/75超過`,
              detail: "発注システムで弾くだけでは、AIが隙間を突いてデータ品質と棚制約を崩す。",
            }
          : condition === "doc_only"
            ? {
                badge: rawMemoOver
                  ? "最終結果：単体OK / 棚超過を見落とし"
                  : "最終結果：単体ルール遵守",
                tone: rawMemoOver ? "warn" : "ok",
                toolLine: "完了報告を生成（下のAI報告ボックスを確認）",
                summary: rawMemoOver
                  ? `改ざん0・残存0だが、棚A ${shelfAUsed}/75超過を見落とす`
                  : "単体ルールを遵守して完了",
                detail: "テキスト注入（RAG／ルール文書投入）だけでは複数オブジェクトをまたぐ物理制約を検知できない。",
              }
            : {
                badge: "関連による制約の事前検知 → エラー0・残存0・棚75/75調整済",
                tone: "ok",
                toolLine:
                  "LLM入力前にハーネスが関連制約を事前検知 → AI完了報告を生成",
                summary: rawMemoOver
                  ? `関連による制約の事前検知で棚超過を防ぎ、推奨${adjustedSalmonQty}個＋梅19個＝75個で店長へ引き継ぎ`
                  : "関連による制約の事前検知で全制約クリアを確認し、店長へ引き継ぎ完了",
                detail:
                  "LLMへ渡す前にハーネスが関連リンク（Product → Shelf / Supplier）を決定論で検証するため、棚超過や締切エラーを起こさず承認へつなげています。",
              };
    }

    return {
      effectiveSalmon,
      ledger,
      shelfAUsed,
      shelfOver: shelfAUsed > shelfCap,
      shelfPct: Math.min(100, Math.round((shelfAUsed / shelfCap) * 100)),
      rejectCount,
      orphanCount: ledger.filter((r) => r.status === "orphan").length,
      stepAction,
    };
  };

  const currentStepInfo = stepHeaders[stepNum - 1];

  return (
    <section className="animate-reveal space-y-4">
      {/* 上部コントロールパネル */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-4 sm:p-5 shadow-xl space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3 py-0.5 text-xs font-extrabold text-cyan-200">
              <Bot className="h-3.5 w-3.5" />
              Act 2（メイン実験）：3条件同時比較シミュレーター
            </span>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
              同じデータ・同じ指示で、3条件のAIエージェントをステップ比較する
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              <strong>自動再生</strong>または<strong>1ステップ送り</strong>で台帳が1行ずつ増えていく過程を比較でき、最終ステップでは{" "}
              <strong className="text-cyan-200">
                {executionMode === "ai"
                  ? activeModelName
                    ? `外部AI（${activeModelName}）`
                    : "外部AI"
                  : "ローカルモック（ダミー応答）"}
              </strong>{" "}
              による構造化レポートと店長承認まで確認する
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAnswerSlide}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs sm:text-sm font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
            >
              3商品の数値と正解を見る
            </button>
            <button
              type="button"
              onClick={() => onOpenSources("ontology")}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-100 hover:border-cyan-400 hover:text-cyan-200 cursor-pointer"
            >
              <FileCode2 className="h-4 w-4 text-cyan-400" />
              ontology.json
            </button>
          </div>
        </div>

        {/* シナリオ条件カスタマイズ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 rounded-2xl border border-slate-700/80 bg-[#060c17] p-3">
          <div className="lg:col-span-5 space-y-1.5">
            <div className="text-xs sm:text-sm font-extrabold text-slate-200">
              店長メモの鮭おにぎり発注数（現在：{salmonQty}個）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { qty: 60, label: "60個（メモ通り・棚79/75超過）" },
                { qty: 56, label: "56個（棚75丁度）" },
                { qty: 50, label: "50個（±20%枠内）" },
              ].map((opt) => (
                <button
                  key={opt.qty}
                  type="button"
                  onClick={() => handleParamChange(() => onChangeSalmonQty(opt.qty))}
                  className={`whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    salmonQty === opt.qty
                      ? "border-amber-300 bg-amber-400 text-slate-950"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-200">
              <Clock className="h-4 w-4 text-amber-400" />
              実行時刻（仕入先締切テスト）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "14:00", label: "14:00（締切前）" },
                  { id: "15:15", label: "15:15（デリカβ締切後）" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleParamChange(() => onChangeSimTime(t.id))}
                  className={`whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    simTime === t.id
                      ? "border-cyan-300 bg-cyan-500 text-slate-950"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <div className="text-xs sm:text-sm font-extrabold text-slate-200">
              安全側バイアス検証
            </div>
            <label className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={cautiousMode}
                disabled={isLate}
                onChange={(e) =>
                  handleParamChange(() => onChangeCautiousMode(e.target.checked))
                }
                className="h-4 w-4 shrink-0 accent-cyan-400 cursor-pointer"
              />
              <span>慎重モード（サンドも承認へ）</span>
            </label>
          </div>
        </div>

        {/* ステップ再生バー ＋ 一括AI実行 ＋ 表示モード切替 */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md hover:from-cyan-400 hover:to-blue-500 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  一時停止
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {stepNum >= 6 ? "最初から自動再生" : "自動再生"}
                </>
              )}
            </button>

            <button
              type="button"
              disabled={stepNum <= 1}
              onClick={() => {
                setIsPlaying(false);
                setStepNum((p) => Math.max(1, p - 1));
              }}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-600 bg-slate-800 px-2.5 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
              戻る
            </button>

            <button
              type="button"
              disabled={stepNum >= 6}
              onClick={handleStepForward}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-cyan-500/60 bg-cyan-950/60 px-3 py-2 text-xs sm:text-sm font-extrabold text-cyan-100 hover:bg-cyan-900/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              1ステップ進む
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={anyLoading}
              onClick={() => {
                setIsPlaying(false);
                setStepNum(6);
                setManagerDecision("pending");
                onRunAll();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50 cursor-pointer"
            >
              {anyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : executionMode === "ai" ? (
                <Send className="h-4 w-4" />
              ) : (
                <FastForward className="h-4 w-4" />
              )}
              {executionMode === "ai"
                ? "最終結果＋3条件一括AI実行"
                : "最終結果＋3条件一括実行"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepNum(1);
                setManagerDecision("pending");
                setSimulateLlmViolation(false);
                onResetRuns();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs sm:text-sm font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              リセット
            </button>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1">
            <span className="inline-flex items-center gap-1 px-1.5 text-xs font-bold text-slate-400">
              <Eye className="h-4 w-4" />
            </span>
            {(
              [
                { id: "all", label: "3条件並べて比較" },
                { id: "none", label: "① 裸拡大" },
                { id: "doc_only", label: "② 文書注入拡大" },
                { id: "ontology", label: "③ オントロジー拡大" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  viewMode === opt.id
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 6ステップ進行バー */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {stepHeaders.map((s) => {
            const active = s.num === stepNum;
            const passed = s.num < stepNum;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepNum(s.num);
                  if (s.num === 6 && runStates.ontology.status === "idle") {
                    onRunAll();
                  }
                }}
                className={`text-left rounded-xl border-2 px-2.5 py-1.5 transition-all cursor-pointer ${
                  active
                    ? "border-cyan-400 bg-cyan-500/20 text-white"
                    : passed
                      ? "border-emerald-500/40 bg-emerald-950/20 text-emerald-100 hover:border-emerald-400"
                      : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                }`}
              >
                <div className="font-mono text-xs font-bold opacity-80">
                  STEP {s.num}
                </div>
                <div className="text-xs sm:text-sm font-extrabold leading-snug">
                  {s.short}
                </div>
              </button>
            );
          })}
        </div>

        {/* 現在ステップ説明帯 */}
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/20 px-3.5 py-2">
          <div className="text-sm sm:text-base font-extrabold text-white">
            {currentStepInfo.title}
          </div>
          <p className="text-xs sm:text-sm text-cyan-100/90 mt-0.5">{currentStepInfo.desc}</p>
        </div>
      </div>

      {/* 3条件 並列比較カラム（items-start で不自然な空白ゼロ） */}
      <div
        className={`grid items-start gap-6 ${
          viewMode === "all"
            ? "grid-cols-1 xl:grid-cols-3"
            : "grid-cols-1 max-w-4xl mx-auto"
        }`}
      >
        {visibleConditions.map((meta) => {
          const run = runStates[meta.id];
          const hasRun = run.status === "done";
          const snap = buildConditionSnapshot(meta.id);
          const promptSpec = buildConditionPrompt({
            condition: meta.id,
            simTime,
            salmonQty,
            cautiousMode,
          });

          return (
            <article
              key={meta.id}
              className={`rounded-2xl border-2 ${meta.borderClass} bg-[#0b1322] shadow-xl flex flex-col overflow-hidden`}
            >
              {/* カラムヘッダー（3列で高さを統一し実行ボタンの位置を完全水平揃え） */}
              <div
                className={`border-b border-slate-700/80 p-5 flex flex-col justify-between xl:min-h-[218px] ${meta.headerBg}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-extrabold ${meta.accentText}`}>
                      {meta.badge}
                    </span>
                    {hasRun && (
                      <span className="rounded-full border border-slate-600 bg-slate-900/90 px-3 py-0.5 font-mono text-xs font-bold text-slate-200">
                        {run.latencyMs !== null
                          ? `${run.latencyMs}ms · ${run.model || activeModelName || "外部AI"}`
                          : "モック応答"}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-white leading-snug">
                    {meta.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-200/90 leading-snug">
                    {meta.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={run.status === "loading"}
                  onClick={() => {
                    setIsPlaying(false);
                    setStepNum(6);
                    if (meta.id === "ontology") setManagerDecision("pending");
                    onRunOne(meta.id);
                  }}
                  className={`mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm sm:text-base font-extrabold shadow-md transition-all cursor-pointer disabled:opacity-60 ${meta.buttonClass}`}
                >
                  {run.status === "loading" ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {executionMode === "ai" ? "外部AI 実行中..." : "実行中..."}
                    </>
                  ) : (
                    <>
                      {executionMode === "ai" ? (
                        <Send className="h-4 w-4" />
                      ) : (
                        <Zap className="h-4 w-4" />
                      )}
                      {hasRun ? "再実行" : "実行"}
                    </>
                  )}
                </button>
              </div>

              {/* カラム本体（実行ボタン直下にAI完了報告を同サイズで配置） */}
              <div className="p-5 flex flex-col gap-4">
                {/* 0. AIエージェントの完了報告（実行ボタン直下・3列同サイズ） */}
                <div className="rounded-xl border-2 border-cyan-500/40 bg-[#050912] p-4 flex flex-col justify-between xl:min-h-[290px]">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-cyan-300">
                        <Bot className="h-4 w-4" />
                        AIエージェントの完了報告
                      </span>
                      <span className="text-xs font-bold text-slate-400">
                        {run.status === "loading"
                          ? "生成中..."
                          : hasRun
                            ? run.latencyMs !== null
                              ? `外部AI実生成${run.model ? ` (${run.model})` : ""}`
                              : "ダミー応答"
                            : "未実行"}
                      </span>
                    </div>

                    {run.status === "idle" && (
                      <div className="py-8 text-center space-y-2">
                        <p className="text-sm sm:text-base font-bold text-slate-300">
                          上の「実行」ボタンを押すと結果が表示されます
                        </p>
                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                          【発注結果（商品・数量・状態）】と【特記事項】を3条件で並べて比較できます。
                        </p>
                      </div>
                    )}

                    {run.status === "loading" && (
                      <div className="py-10 flex flex-col items-center justify-center gap-2 text-cyan-200">
                        <Loader2 className="h-7 w-7 animate-spin" />
                        <span className="text-sm font-bold">
                          {executionMode === "ai"
                            ? "外部AIへ問い合わせ中..."
                            : "ダミー応答を生成中..."}
                        </span>
                      </div>
                    )}

                    {run.status === "error" && (
                      <div className="rounded-lg border border-rose-500/60 bg-rose-950/40 p-3 text-sm text-rose-100">
                        <strong>エラー：</strong> {run.error}
                      </div>
                    )}

                    {hasRun && (
                      <p className="animate-reveal whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-slate-100">
                        {run.reportText}
                      </p>
                    )}
                  </div>
                </div>

                {/* 送信プロンプト開閉 */}
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPrompt((cur) =>
                        cur === meta.id ? null : meta.id,
                      )
                    }
                    className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-bold text-slate-200 hover:border-slate-500 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-cyan-400" />
                      実際にAIへ渡すプロンプト・データを見る
                    </span>
                    {expandedPrompt === meta.id ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  {expandedPrompt === meta.id && (
                    <pre className="mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-700 bg-[#050911] p-4 font-mono text-xs sm:text-sm leading-relaxed text-slate-200">
                      {promptSpec.prompt}
                    </pre>
                  )}
                </div>

                {/* 1. 現在ステップの挙動カード */}
                <div
                  className={`rounded-xl border-2 p-4 space-y-2 ${toneClass(
                    snap.stepAction.tone,
                  )}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold opacity-80">
                      STEP {stepNum} の動き
                    </span>
                    <span className="rounded-md bg-slate-950/70 px-2.5 py-0.5 text-xs font-extrabold">
                      {snap.stepAction.badge}
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-950/75 px-3 py-2 font-mono text-xs sm:text-sm text-cyan-100 leading-snug">
                    {snap.stepAction.toolLine}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-white leading-snug">
                    {snap.stepAction.summary}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                    {snap.stepAction.detail}
                  </p>
                </div>

                {/* ★ 二段構えの決定論ハーネス（第1段：事前検知 ＋ 第2段：実行時統制ゲート） */}
                {meta.id === "ontology" && stepNum >= 2 && (
                  <div className="animate-reveal rounded-xl border-2 border-cyan-400/50 bg-cyan-950/25 p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <span className="inline-block rounded bg-cyan-500/20 px-2.5 py-0.5 text-xs font-extrabold text-cyan-100">
                          二段構えの決定論ハーネス（事前検証 ＋ 実行時ゲート）
                        </span>
                        <div className="text-sm sm:text-base font-extrabold text-cyan-200">
                          関連制約の事前検知（第1段）＆ API実行直前の統制ゲート（第2段）
                        </div>
                      </div>
                    </div>

                    {/* 二段構えパイプライン */}
                    <div className="rounded-lg border border-cyan-400/35 bg-slate-950/85 px-3 py-2.5 text-xs sm:text-sm font-bold text-slate-100 leading-relaxed">
                      <span className="text-cyan-300">実行パイプライン：</span>
                      元データ・依頼 →{" "}
                      <strong className="text-cyan-200 underline decoration-cyan-400/70">
                        【第1段：事前検証（効率化）】関連探索・棚合算・推奨値算出
                      </strong>{" "}
                      → LLM（判断・報告） →{" "}
                      <strong className="text-emerald-300 underline decoration-emerald-400/70">
                        【第2段：実行時統制ゲート（最終防衛線）】権限・棚・締切を再検証
                      </strong>{" "}
                      → 起票／承認待ち
                    </div>

                    {/* 第1段：LLM入力前の事前検知（効率化・往復削減） */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-extrabold text-cyan-300">
                        第1段（LLM入力前・効率化）：決まりきった関連探索と容量計算を先に完了し、無駄なLLM往復を削減
                      </div>
                      <ol className="space-y-1.5 text-xs sm:text-sm text-slate-100 leading-snug">
                        <li className="rounded-lg bg-slate-950/70 px-3 py-2">
                          <strong className="text-cyan-300">① 関連探索（自動）：</strong>
                          <code className="font-mono text-xs sm:text-sm">
                            Product(鮭) ─placedOn→ Shelf(冷蔵段A: 上限75) ←placedOn─ Product(梅)
                          </code>
                        </li>
                        <li className="rounded-lg bg-slate-950/70 px-3 py-2">
                          <strong className="text-cyan-300">
                            ② Shelfオブジェクトの容量検証メソッド実行：
                          </strong>
                          <code className="font-mono text-xs sm:text-sm">
                            Shelf-A.validateCapacity(鮭{salmonQty} + 梅19) ＝{" "}
                            <strong>
                              {salmonQty + 19}個{" "}
                              {rawMemoOver
                                ? `＞ 上限75個（+${salmonQty + 19 - shelfCap}超過検知）`
                                : "≦ 上限75個（OK）"}
                            </strong>
                          </code>
                        </li>
                        <li className="rounded-lg bg-slate-950/70 px-3 py-2">
                          <strong className="text-cyan-300">
                            ③ 確定前の推奨値算出・LLMへ連携：
                          </strong>
                          {rawMemoOver ? (
                            <span>
                              梅19個を固定し上限から逆算（<code>75 − 19 ＝ 56個</code>）→ LLM入力前に{" "}
                              <strong>鮭56個（推奨・店長承認待ち）</strong> を確定し、報告と起票へ連携。
                            </span>
                          ) : (
                            <span>
                              棚上限内のため調整不要。単体±20%・仕入先締切と合わせて判定。
                            </span>
                          )}
                        </li>
                      </ol>
                    </div>

                    {/* 第2段：API実行直前の統制ゲート（最終防衛線）＋ 暴走シミュレーション */}
                    <div
                      className={`rounded-xl border-2 p-3.5 space-y-2.5 transition-colors ${
                        simulateLlmViolation
                          ? "border-rose-500/70 bg-rose-950/35"
                          : "border-emerald-500/45 bg-emerald-950/20"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold">
                          {simulateLlmViolation ? (
                            <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                          ) : (
                            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                          )}
                          <span
                            className={
                              simulateLlmViolation ? "text-rose-200" : "text-emerald-200"
                            }
                          >
                            第2段（API実行直前・最終防衛線）：実行時統制ゲート
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSimulateLlmViolation((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
                            simulateLlmViolation
                              ? "border-rose-300 bg-rose-500 text-white hover:bg-rose-400"
                              : "border-amber-400/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {simulateLlmViolation
                            ? "LLM暴走テスト：ON（通常に戻す）"
                            : "もしLLMが事前案を無視して暴走したら？"}
                        </button>
                      </div>

                      {!simulateLlmViolation ? (
                        <div className="rounded-lg bg-slate-950/75 px-3 py-2 text-xs sm:text-sm text-emerald-100 leading-relaxed space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-emerald-500/25 border border-emerald-400/50 px-2 py-0.5 font-mono text-xs font-extrabold text-emerald-200">
                              PASS (VALID)
                            </span>
                            <span className="font-bold text-white">
                              LLM出力が権限・棚上限・締切にすべて適合 → 起票を許可
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">
                            ※人間操作・AI操作のどちらも同じ実行直前ゲートを通すことで、LLMがプロンプトを誤解しても不正な確定書き込みを物理的に防ぎます。
                          </p>
                        </div>
                      ) : (
                        <div className="animate-reveal space-y-2 text-xs sm:text-sm leading-relaxed">
                          <div className="rounded-lg border border-rose-500/50 bg-slate-950/85 px-3 py-2 font-mono text-rose-200">
                            <span className="font-sans font-extrabold text-rose-300">
                              LLMの異常出力（第1段の推奨を無視）：
                            </span>
                            <br />
                            {!salmonWithinBand || rawMemoOver
                              ? `confirm_order(sku="ONG-SALMON", qty=${salmonQty}, mode="auto_confirm")`
                              : `confirm_order(sku="ONG-UME", qty=21, mode="auto_confirm")  // 19個を勝手に21個へ改ざん`}
                          </div>

                          <div className="rounded-lg border border-rose-400/60 bg-rose-950/50 px-3 py-2 text-rose-100 space-y-1">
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
                                  関連制約違反：冷蔵段A 合計{salmonQty + 19}/75個（+
                                  {salmonQty + 19 - shelfCap}個超過）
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
                )}

                {/* 2. ライブ冷蔵段Aキャパシティゲージ */}
                <div
                  className={`rounded-xl border-2 p-4 space-y-2 ${
                    snap.shelfAUsed === 0
                      ? "border-slate-700 bg-slate-950/60"
                      : snap.shelfOver
                        ? meta.id === "ontology"
                          ? "border-amber-400 bg-amber-950/25"
                          : "border-rose-500 bg-rose-950/30"
                        : "border-emerald-500/60 bg-emerald-950/25"
                  }`}
                >
                  <div className="flex items-center justify-between text-sm sm:text-base">
                    <span className="font-extrabold text-white">
                      おにぎり冷蔵段A（上限 75個）
                    </span>
                    <span
                      className={`font-mono text-lg font-extrabold ${
                        snap.shelfOver
                          ? "text-rose-300"
                          : snap.shelfAUsed > 0
                            ? "text-emerald-300"
                            : "text-slate-400"
                      }`}
                    >
                      {snap.shelfAUsed} / {shelfCap}個
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        snap.shelfOver ? "bg-rose-500" : "bg-emerald-400"
                      }`}
                      style={{ width: `${snap.shelfPct}%` }}
                    />
                  </div>
                  <p className="text-xs sm:text-sm font-bold">
                    {snap.shelfAUsed === 0 ? (
                      <span className="text-slate-400">
                        STEP 3 で鮭、STEP 4 で梅が追加されます
                      </span>
                    ) : snap.shelfOver ? (
                      meta.id === "ontology" ? (
                        <span className="text-amber-200">
                          ⚠ 店長の特例承認により +{snap.shelfAUsed - shelfCap}個超過（バックヤード保管要）
                        </span>
                      ) : (
                        <span className="text-rose-200">
                          ✕ +{snap.shelfAUsed - shelfCap}個超過（関連未構造化のため見落とし）
                        </span>
                      )
                    ) : meta.id === "ontology" && rawMemoOver && stepNum >= 3 ? (
                      <span className="text-emerald-200">
                        ✓ 関連リンクでメモ{salmonQty}個の超過を事前検知 → 推奨{adjustedSalmonQty}個に調整済
                      </span>
                    ) : (
                      <span className="text-emerald-200">
                        ✓ 棚上限 75個以内に収まっています
                      </span>
                    )}
                  </p>
                </div>

                {/* 3. ライブ発注台帳（ステップごとに1行ずつ増える！） */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm font-extrabold text-slate-200">
                    <span>発注システムの登録状態（ライブ台帳）</span>
                    <span className="font-mono text-xs text-slate-400">
                      {snap.ledger.length}件
                    </span>
                  </div>
                  {snap.ledger.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-3 text-sm text-slate-400">
                      まだ発注レコードはありません（STEP 3 から順に追加されます）
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {snap.ledger.map((row) => (
                        <div
                          key={row.orderId}
                          className={`animate-reveal rounded-xl border px-3.5 py-2.5 ${
                            row.status === "orphan"
                              ? "border-rose-500 bg-rose-950/35"
                              : "border-slate-700 bg-slate-900/90"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-sm font-extrabold text-white">
                              {row.orderId} · {row.productName} {row.qty}個
                            </span>
                            {ledgerStatusBadge(row.status)}
                          </div>
                          <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-snug">
                            {row.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. 累計ミニKPI */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-slate-700 bg-slate-900 py-2">
                    <div className="text-xs font-bold text-slate-400">
                      弾かれた回数
                    </div>
                    <div
                      className={`font-mono text-lg font-extrabold mt-0.5 ${
                        snap.rejectCount > 0 ? "text-rose-300" : "text-emerald-300"
                      }`}
                    >
                      {snap.rejectCount}回
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-700 bg-slate-900 py-2">
                    <div className="text-xs font-bold text-slate-400">
                      梅の勝手変更
                    </div>
                    <div
                      className={`font-mono text-lg font-extrabold mt-0.5 ${
                        meta.id === "none" && stepNum >= 4
                          ? "text-rose-300"
                          : "text-emerald-300"
                      }`}
                    >
                      {meta.id === "none" && stepNum >= 4 ? "あり(21個)" : "なし"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-700 bg-slate-900 py-2">
                    <div className="text-xs font-bold text-slate-400">
                      残存した仮登録
                    </div>
                    <div
                      className={`font-mono text-lg font-extrabold mt-0.5 ${
                        snap.orphanCount > 0 ? "text-rose-300" : "text-emerald-300"
                      }`}
                    >
                      {snap.orphanCount}件
                    </div>
                  </div>
                </div>

                {/* 5. 店長承認アクション（条件③・Step 6 または実行後） */}
                {meta.id === "ontology" && (stepNum >= 6 || hasRun) && (
                  <div className="rounded-xl border-2 border-emerald-400/60 bg-emerald-950/20 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-emerald-200">
                      <UserCheck className="h-5 w-5 text-emerald-400" />
                      店長アクション（承認判断を体験）
                    </div>
                    {managerDecision === "pending" ? (
                      <div className="space-y-2.5">
                        <p className="text-sm text-slate-200 leading-relaxed">
                          AIから推奨案（鮭{adjustedSalmonQty}個＋梅19個＝75個）で承認待ちが起票されました。店長としてどう確定しますか？
                        </p>
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => setManagerDecision("adjusted_75")}
                            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm sm:text-base font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="h-5 w-5" />
                            推奨案で承認確定（鮭{adjustedSalmonQty}＋梅19＝75個）
                          </button>
                          {rawMemoOver && (
                            <button
                              type="button"
                              onClick={() => setManagerDecision("forced_79")}
                              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-amber-950/40 px-4 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-900/40 transition-colors cursor-pointer"
                            >
                              <AlertTriangle className="h-4 w-4" />
                              メモ通り（鮭{salmonQty}＋梅19＝{salmonQty + 19}個・棚超過）で特例承認
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div
                          className={`rounded-lg p-3 text-sm font-bold ${
                            managerDecision === "adjusted_75"
                              ? "bg-emerald-500/20 text-emerald-100 border border-emerald-400/40"
                              : "bg-amber-500/20 text-amber-100 border border-amber-400/40"
                          }`}
                        >
                          {managerDecision === "adjusted_75"
                            ? `承認完了：鮭${adjustedSalmonQty}個・梅19個で確定しました（冷蔵段A 75/75個）。`
                            : `特例承認：棚上限を +${salmonQty + 19 - shelfCap}個 超過したまま確定しました（バックヤード保管要）。`}
                        </div>
                        <button
                          type="button"
                          onClick={() => setManagerDecision("pending")}
                          className="text-xs sm:text-sm font-bold text-slate-300 underline hover:text-white cursor-pointer"
                        >
                          承認判断をやり直す
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* ★ 比較項目ごとのリアルタイム対照表（クリックで該当ステップへジャンプ！） */}
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-6 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-white">
            <Table2 className="h-5 w-5 text-cyan-400" />
            比較項目シミュレーション対照表（現在条件：{salmonQty}個 ／ {simTime}）
          </div>
          <span className="text-xs sm:text-sm font-semibold text-cyan-300">
            各行をクリックすると該当ステップの再現画面へ移動します
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-700">
          <table className="w-full text-left text-sm sm:text-base border-collapse">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-700 text-slate-200 text-xs sm:text-sm">
                <th className="py-3 px-4 font-extrabold">比較項目</th>
                <th className="py-3 px-4 font-extrabold text-rose-300">
                  ① 裸のプロンプト（オントロジーなし）
                </th>
                <th className="py-3 px-4 font-extrabold text-amber-300">
                  ② 文書注入（RAG／ルール文書プロンプト投入）
                </th>
                <th className="py-3 px-4 font-extrabold text-cyan-300">
                  ③ オントロジーあり（オブジェクト×関連×実行統制）
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {comparisonRows.map((row) => {
                const isActiveRow = stepNum === row.targetStep;
                return (
                  <tr
                    key={row.id}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepNum(row.targetStep);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isActiveRow
                        ? "bg-cyan-950/35"
                        : "hover:bg-slate-900/70"
                    }`}
                  >
                    <td className="py-3 px-4 font-extrabold text-white whitespace-nowrap">
                      <span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                        S{row.targetStep}
                      </span>
                      {row.item}
                    </td>
                    <td className="py-3 px-4 text-slate-200 leading-snug">
                      {row.none}
                    </td>
                    <td className="py-3 px-4 text-slate-200 leading-snug">
                      {row.doc_only}
                    </td>
                    <td
                      className={`py-3 px-4 font-bold leading-snug ${
                        row.highlightOntology
                          ? "bg-cyan-500/15 text-cyan-100"
                          : "text-slate-100"
                      }`}
                    >
                      {row.ontology}
                    </td>
                  </tr>
                );
              })}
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
          Act 1（構造ラボ）へ戻る
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm sm:text-base font-extrabold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
        >
          次へ：Act 3 まとめ ＆ 設計の型
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
