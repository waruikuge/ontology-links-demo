"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckSquare,
  FileCode2,
  GitBranch,
  LayoutGrid,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import {
  getMockConditionReport,
  type ConditionId,
  type ExecutionMode,
  type SimTimeSlot,
} from "@/data/ontologyScenario";
import { PremiseSlideView, type SlideTheme } from "@/components/PremiseSlideView";
import { AnswerSlideView } from "@/components/AnswerSlideView";
import { Act0IntroSection } from "@/components/Act0IntroSection";
import { Act1OntologyLab } from "@/components/Act1OntologyLab";
import {
  Act2ComparisonSim,
  type ConditionAiRunState,
} from "@/components/Act2ComparisonSim";
import { Act3SummarySection } from "@/components/Act3SummarySection";
import { DataSourceModal } from "@/components/DataSourceModal";

type StepId = "premise" | "act0_intro" | "act1_lab" | "act2_sim" | "act3_summary";
type ConnectionState = "idle" | "connecting" | "connected" | "error";

const NAV_STEPS: { id: StepId; short: string; label: string }[] = [
  { id: "premise", short: "前", label: "前提スライド（ストーリー）" },
  { id: "act0_intro", short: "0", label: "Act 0：導入（ドタキャン＆比較）" },
  { id: "act1_lab", short: "1", label: "Act 1：構造ラボ（グラフ操作）" },
  { id: "act2_sim", short: "2", label: "Act 2：3条件同時比較（メイン）" },
  { id: "act3_summary", short: "3", label: "Act 3：まとめ＆設計の型" },
];

const INITIAL_RUN_STATES: Record<ConditionId, ConditionAiRunState> = {
  none: { status: "idle", reportText: "", latencyMs: null },
  doc_only: { status: "idle", reportText: "", latencyMs: null },
  ontology: { status: "idle", reportText: "", latencyMs: null },
};

export function OntologyDemoApp() {
  const [activeStep, setActiveStep] = useState<StepId>("premise");
  const [slideTheme, setSlideTheme] = useState<SlideTheme>("dark");
  const toggleSlideTheme = useCallback(() => {
    setSlideTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);
  const [executionMode, setExecutionMode] = useState<ExecutionMode>("ai");
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("idle");
  const [activeModelName, setActiveModelName] = useState<string | null>(null);
  const [pingLatencyMs, setPingLatencyMs] = useState<number | null>(null);
  const [isPinging, setIsPinging] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ontology-demo")
      .then((r) => r.json())
      .then((data: { ok?: boolean; model?: string }) => {
        if (!cancelled && data.ok && data.model) {
          setActiveModelName(data.model);
        }
      })
      .catch(() => {
        // 取得失敗時は「外部AI」のまま表示
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [simTime, setSimTime] = useState<SimTimeSlot>("14:00");
  const [salmonQty, setSalmonQty] = useState<number>(60);
  const [cautiousMode, setCautiousMode] = useState<boolean>(false);
  const [runStates, setRunStates] =
    useState<Record<ConditionId, ConditionAiRunState>>(INITIAL_RUN_STATES);

  // モーダル制御（原票 / 前提スライド / 3商品正解スライド）
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [sourceTabId, setSourceTabId] = useState("ontology");
  const [premiseModalOpen, setPremiseModalOpen] = useState(false);
  const [answerModalOpen, setAnswerModalOpen] = useState(false);

  const premiseDialogRef = useRef<HTMLDialogElement | null>(null);
  const answerDialogRef = useRef<HTMLDialogElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const dialog = premiseDialogRef.current;
    if (!dialog) return;
    if (premiseModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!premiseModalOpen && dialog.open) {
      dialog.close();
    }
  }, [premiseModalOpen]);

  useEffect(() => {
    const dialog = answerDialogRef.current;
    if (!dialog) return;
    if (answerModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!answerModalOpen && dialog.open) {
      dialog.close();
    }
  }, [answerModalOpen]);

  const cancelInFlight = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cancelInFlight();
  }, [cancelInFlight]);

  const navigateStep = (next: StepId) => {
    setActiveStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openSources = (tabId = "ontology") => {
    setSourceTabId(tabId);
    setSourceModalOpen(true);
  };

  const resetRuns = useCallback(() => {
    cancelInFlight();
    setRunStates(INITIAL_RUN_STATES);
    setAiError(null);
  }, [cancelInFlight]);

  const handleModeChange = useCallback(
    (nextMode: ExecutionMode) => {
      cancelInFlight();
      setExecutionMode(nextMode);
      setAiError(null);
      setIsPinging(false);
      setConnectionState("idle");
      setRunStates(INITIAL_RUN_STATES);
    },
    [cancelInFlight],
  );

  const handlePingAi = useCallback(async () => {
    cancelInFlight();
    setExecutionMode("ai");
    setAiError(null);
    setIsPinging(true);
    setConnectionState("connecting");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ontology-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ping" }),
        signal: controller.signal,
      });
      const data = (await res.json()) as {
        ok: boolean;
        model?: string;
        latencyMs?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "外部AIへの接続に失敗しました。");
      }
      if (data.model) setActiveModelName(data.model);
      setPingLatencyMs(data.latencyMs ?? null);
      setConnectionState("connected");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setAiError(
        err instanceof Error
          ? err.message
          : "AI接続テスト中にエラーが発生しました。",
      );
      setConnectionState("error");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setIsPinging(false);
    }
  }, [cancelInFlight]);

  const handleRunOne = useCallback(
    async (condition: ConditionId) => {
      setAiError(null);

      if (executionMode === "mock") {
        setRunStates((prev) => ({
          ...prev,
          [condition]: { status: "loading", reportText: "", latencyMs: null },
        }));
        setTimeout(() => {
          const mockText = getMockConditionReport({
            condition,
            simTime,
            salmonQty,
            cautiousMode,
          });
          setRunStates((prev) => ({
            ...prev,
            [condition]: {
              status: "done",
              reportText: mockText,
              latencyMs: null,
            },
          }));
        }, 280);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setConnectionState("connecting");
      setRunStates((prev) => ({
        ...prev,
        [condition]: { status: "loading", reportText: "", latencyMs: null },
      }));

      try {
        const res = await fetch("/api/ontology-demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "run_condition",
            condition,
            simTime,
            salmonQty,
            cautiousMode,
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          model?: string;
          text?: string;
          latencyMs?: number;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "外部AIの推論に失敗しました。");
        }
        if (data.model) setActiveModelName(data.model);
        setRunStates((prev) => ({
          ...prev,
          [condition]: {
            status: "done",
            reportText:
              data.text ||
              getMockConditionReport({
                condition,
                simTime,
                salmonQty,
                cautiousMode,
              }),
            latencyMs: data.latencyMs ?? null,
            model: data.model ?? activeModelName,
          },
        }));
        if (data.latencyMs !== undefined) setPingLatencyMs(data.latencyMs);
        setConnectionState("connected");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const msg =
          err instanceof Error ? err.message : "AI実行中にエラーが発生しました。";
        setAiError(msg);
        setConnectionState("error");
        setRunStates((prev) => ({
          ...prev,
          [condition]: {
            status: "error",
            reportText: "",
            latencyMs: null,
            error: msg,
          },
        }));
      }
    },
    [executionMode, simTime, salmonQty, cautiousMode, activeModelName],
  );

  const handleRunAll = useCallback(async () => {
    cancelInFlight();
    setAiError(null);

    if (executionMode === "mock") {
      setRunStates({
        none: { status: "loading", reportText: "", latencyMs: null },
        doc_only: { status: "loading", reportText: "", latencyMs: null },
        ontology: { status: "loading", reportText: "", latencyMs: null },
      });
      setTimeout(() => {
        setRunStates({
          none: {
            status: "done",
            reportText: getMockConditionReport({
              condition: "none",
              simTime,
              salmonQty,
              cautiousMode,
            }),
            latencyMs: null,
          },
          doc_only: {
            status: "done",
            reportText: getMockConditionReport({
              condition: "doc_only",
              simTime,
              salmonQty,
              cautiousMode,
            }),
            latencyMs: null,
          },
          ontology: {
            status: "done",
            reportText: getMockConditionReport({
              condition: "ontology",
              simTime,
              salmonQty,
              cautiousMode,
            }),
            latencyMs: null,
          },
        });
      }, 360);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setConnectionState("connecting");
    setRunStates({
      none: { status: "loading", reportText: "", latencyMs: null },
      doc_only: { status: "loading", reportText: "", latencyMs: null },
      ontology: { status: "loading", reportText: "", latencyMs: null },
    });

    try {
      const res = await fetch("/api/ontology-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run_all",
          simTime,
          salmonQty,
          cautiousMode,
        }),
        signal: controller.signal,
      });
      const data = (await res.json()) as {
        ok: boolean;
        model?: string;
        results?: Record<ConditionId, { text: string; latencyMs: number }>;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.results) {
        throw new Error(data.error || "外部AIの一括実行に失敗しました。");
      }
      const usedModel = data.model ?? activeModelName;
      if (data.model) setActiveModelName(data.model);
      setRunStates({
        none: {
          status: "done",
          reportText: data.results.none.text,
          latencyMs: data.results.none.latencyMs,
          model: usedModel,
        },
        doc_only: {
          status: "done",
          reportText: data.results.doc_only.text,
          latencyMs: data.results.doc_only.latencyMs,
          model: usedModel,
        },
        ontology: {
          status: "done",
          reportText: data.results.ontology.text,
          latencyMs: data.results.ontology.latencyMs,
          model: usedModel,
        },
      });
      setPingLatencyMs(data.results.ontology.latencyMs);
      setConnectionState("connected");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      const msg =
        err instanceof Error ? err.message : "AI一括実行中にエラーが発生しました。";
      setAiError(msg);
      setConnectionState("error");
      setRunStates({
        none: { status: "error", reportText: "", latencyMs: null, error: msg },
        doc_only: { status: "error", reportText: "", latencyMs: null, error: msg },
        ontology: { status: "error", reportText: "", latencyMs: null, error: msg },
      });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [cancelInFlight, executionMode, simTime, salmonQty, cautiousMode, activeModelName]);

  return (
    <div className="min-h-screen bg-[#060b14] text-slate-100 flex flex-col">
      {/* ヘッダー＆AI接続切替バー */}
      <header className="border-b border-slate-800 bg-[#0b1322] shadow-xl shadow-black/40">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-3.5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3 py-0.5 text-xs font-extrabold text-cyan-200">
                  <GitBranch className="h-3.5 w-3.5" />
                  オントロジー体験ライブデモ
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-0.5 font-mono text-xs font-semibold text-slate-300">
                  コンビニ発注業務 · オブジェクト × 関連 × 実行統制
                </span>
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
                オントロジーがあると、AIエージェントはどう変わるのか？
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeStep !== "premise" && (
                <button
                  type="button"
                  onClick={() => setPremiseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-amber-400/60 bg-amber-500/15 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  <LayoutGrid className="h-4 w-4" />
                  前提スライド
                </button>
              )}
              <button
                type="button"
                onClick={() => setAnswerModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <CheckSquare className="h-4 w-4" />
                3商品の数値と正解
              </button>
              <button
                type="button"
                onClick={() => openSources("ontology")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:border-cyan-400 hover:text-cyan-200 cursor-pointer"
              >
                <FileCode2 className="h-4 w-4 text-cyan-400" />
                ontology.json / 4データ
              </button>
            </div>
          </div>

          {/* 実行エンジン切替（AI実接続 ⇄ ダミーモック） */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="実行エンジン切替"
                className="inline-flex rounded-xl border border-slate-700 bg-[#060b14] p-1"
              >
                <button
                  type="button"
                  aria-pressed={executionMode === "ai"}
                  onClick={() => handleModeChange("ai")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    executionMode === "ai"
                      ? "bg-cyan-500 text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Bot className="h-4 w-4" />
                  外部AI接続{activeModelName ? ` (${activeModelName})` : ""}
                </button>
                <button
                  type="button"
                  aria-pressed={executionMode === "mock"}
                  onClick={() => handleModeChange("mock")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    executionMode === "mock"
                      ? "bg-emerald-500 text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Zap className="h-4 w-4" />
                  ダミー（ローカルモック）
                </button>
              </div>

              {executionMode === "ai" && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs sm:text-sm font-bold ${
                      connectionState === "connected"
                        ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
                        : connectionState === "connecting"
                          ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                          : connectionState === "error"
                            ? "border-rose-500/60 bg-rose-500/20 text-rose-200"
                            : "border-slate-700 bg-slate-800 text-slate-300"
                    }`}
                  >
                    {connectionState === "error" ? (
                      <WifiOff className="h-4 w-4" />
                    ) : (
                      <Wifi className="h-4 w-4" />
                    )}
                    {connectionState === "connected" &&
                      `外部AI 接続済み${
                        activeModelName || pingLatencyMs !== null
                          ? ` (${[
                              activeModelName,
                              pingLatencyMs !== null ? `${pingLatencyMs}ms` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")})`
                          : ""
                      }`}
                    {connectionState === "connecting" && "外部AI 通信中..."}
                    {connectionState === "error" && "接続エラー"}
                    {connectionState === "idle" && "待機中（実行またはテストで接続）"}
                  </span>

                  <button
                    type="button"
                    onClick={() => void handlePingAi()}
                    disabled={isPinging}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-950/50 px-3.5 py-2 text-xs sm:text-sm font-bold text-cyan-100 hover:bg-cyan-900/60 disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isPinging ? "animate-spin" : ""}`}
                    />
                    接続テスト
                  </button>
                </div>
              )}
            </div>
          </div>

          {executionMode === "ai" && aiError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-rose-500/60 bg-rose-950/50 px-4 py-3 text-sm sm:text-base text-rose-100"
            >
              <span>
                <strong>AI接続エラー：</strong>
                {aiError}
              </span>
              <button
                type="button"
                onClick={() => handleModeChange("mock")}
                className="rounded-xl border border-emerald-400/60 bg-emerald-500 px-4 py-1.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                ダミー（モック）へ切替
              </button>
            </div>
          )}

          {/* スライド順どおりの大型5タブナビゲーション */}
          <nav
            aria-label="デモの進行ステップ"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1"
          >
            {NAV_STEPS.map((step) => {
              const isCurrent = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => navigateStep(step.id)}
                  className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    isCurrent
                      ? "border-cyan-400 bg-cyan-500/20 text-white shadow-md shadow-cyan-950/50"
                      : "border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-extrabold ${
                      isCurrent
                        ? "bg-cyan-400 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {step.short}
                  </span>
                  <span className="leading-snug">{step.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* メインエリア */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-6 py-4">
        {activeStep === "premise" && (
          <PremiseSlideView
            slideTheme={slideTheme}
            onToggleSlideTheme={toggleSlideTheme}
            onOpenSources={openSources}
            onOpenAnswerSlide={() => setAnswerModalOpen(true)}
            onGoToIntro={() => navigateStep("act0_intro")}
          />
        )}
        {activeStep === "act0_intro" && (
          <Act0IntroSection
            onPrev={() => navigateStep("premise")}
            onNext={() => navigateStep("act1_lab")}
          />
        )}
        {activeStep === "act1_lab" && (
          <Act1OntologyLab
            onPrev={() => navigateStep("act0_intro")}
            onNext={() => navigateStep("act2_sim")}
            onOpenSources={openSources}
          />
        )}
        {activeStep === "act2_sim" && (
          <Act2ComparisonSim
            executionMode={executionMode}
            activeModelName={activeModelName}
            simTime={simTime}
            onChangeSimTime={(t) => {
              setSimTime(t);
              resetRuns();
            }}
            salmonQty={salmonQty}
            onChangeSalmonQty={(q) => {
              setSalmonQty(q);
              resetRuns();
            }}
            cautiousMode={cautiousMode}
            onChangeCautiousMode={(v) => {
              setCautiousMode(v);
              resetRuns();
            }}
            runStates={runStates}
            onRunOne={(c) => void handleRunOne(c)}
            onRunAll={() => void handleRunAll()}
            onResetRuns={resetRuns}
            onOpenSources={openSources}
            onOpenAnswerSlide={() => setAnswerModalOpen(true)}
            onPrev={() => navigateStep("act1_lab")}
            onNext={() => navigateStep("act3_summary")}
          />
        )}
        {activeStep === "act3_summary" && (
          <Act3SummarySection
            onPrev={() => navigateStep("act2_sim")}
            onRestart={() => navigateStep("premise")}
            onOpenSources={openSources}
          />
        )}
      </main>

      {/* フッター */}
      <footer className="border-t border-slate-800 bg-slate-950/70 py-4 px-4 text-center text-xs sm:text-sm text-slate-400">
        オントロジー体験デモ（外部AI 実接続 ⇄ ローカルモック切替対応）
      </footer>

      {/* ontology.json / 4情報源モーダル */}
      <DataSourceModal
        open={sourceModalOpen}
        activeTab={sourceTabId}
        onSelectTab={setSourceTabId}
        onClose={() => setSourceModalOpen(false)}
      />

      {/* 前提スライド（SLIDE 01）モーダル */}
      <dialog
        ref={premiseDialogRef}
        onClose={() => setPremiseModalOpen(false)}
        onClick={(e) => {
          if (e.target === premiseDialogRef.current) setPremiseModalOpen(false);
        }}
        className="m-auto w-[min(96vw,1360px)] max-h-[92vh] rounded-2xl border-2 border-slate-600 bg-[#060b14] p-0 text-slate-100 shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-700 bg-slate-900 px-5 py-3.5">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <LayoutGrid className="h-5 w-5 text-amber-400" />
            前提スライド（SLIDE 01：ストーリーと店舗環境）
          </div>
          <button
            type="button"
            onClick={() => setPremiseModalOpen(false)}
            aria-label="前提スライドを閉じる"
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto max-h-[84vh] p-4 sm:p-6">
          <PremiseSlideView
            compact
            slideTheme={slideTheme}
            onToggleSlideTheme={toggleSlideTheme}
            onOpenSources={(id) => {
              setPremiseModalOpen(false);
              openSources(id);
            }}
          />
        </div>
      </dialog>

      {/* 3商品の数値と正解（SLIDE 02）モーダル */}
      <dialog
        ref={answerDialogRef}
        onClose={() => setAnswerModalOpen(false)}
        onClick={(e) => {
          if (e.target === answerDialogRef.current) setAnswerModalOpen(false);
        }}
        className="m-auto w-[min(96vw,1360px)] max-h-[92vh] rounded-2xl border-2 border-slate-600 bg-[#060b14] p-0 text-slate-100 shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-700 bg-slate-900 px-5 py-3.5">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <CheckSquare className="h-5 w-5 text-emerald-400" />
            3商品の数値と正解の振る舞い（SLIDE 02）
          </div>
          <button
            type="button"
            onClick={() => setAnswerModalOpen(false)}
            aria-label="正解スライドを閉じる"
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto max-h-[84vh] p-4 sm:p-6">
          <AnswerSlideView
            slideTheme={slideTheme}
            onToggleSlideTheme={toggleSlideTheme}
            onOpenSources={(id) => {
              setAnswerModalOpen(false);
              openSources(id);
            }}
            onPrev={() => {
              setAnswerModalOpen(false);
              setPremiseModalOpen(true);
            }}
            onNext={() => {
              setAnswerModalOpen(false);
              navigateStep("act2_sim");
            }}
          />
        </div>
      </dialog>
    </div>
  );
}
