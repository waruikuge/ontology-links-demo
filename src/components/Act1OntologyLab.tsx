"use client";

import { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  GitBranch,
  Link2Off,
  Lock,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Sliders,
  Sparkles,
  User,
} from "lucide-react";
import {
  ACTORS,
  evaluateLabScenario,
  SHELVES,
  SUPPLIERS,
  type ActorId,
  type DemandMode,
  type TimeSlot,
} from "@/data/ontologyScenario";

interface Act1OntologyLabProps {
  onPrev: () => void;
  onNext: () => void;
  onOpenSources: (tabId?: string) => void;
}

type GraphNodeId =
  | "EVT"
  | "ACTOR"
  | "STORE"
  | "ONG-SALMON"
  | "ONG-UME"
  | "SND-EGG"
  | "SHELF-A"
  | "SHELF-B"
  | "SUP-ALPHA"
  | "SUP-BETA";

export function Act1OntologyLab({
  onPrev,
  onNext,
  onOpenSources,
}: Act1OntologyLabProps) {
  const [actorId, setActorId] = useState<ActorId>("ai_agent");
  const [timeSlot, setTimeSlot] = useState<TimeSlot>("14:00");
  const [demandMode, setDemandMode] = useState<DemandMode>("festival");
  const [salmonQty, setSalmonQty] = useState<number>(60);
  const [umeStock, setUmeStock] = useState<number>(10);
  const [linksEnabled, setLinksEnabled] = useState<boolean>(true);
  const [permissionsEnabled, setPermissionsEnabled] = useState<boolean>(true);
  const [selectedNode, setSelectedNode] = useState<GraphNodeId>("SHELF-A");
  const [auditLogs, setAuditLogs] = useState<string[]>([
    "[初期状態] 14:00 / AIエージェント / 関連ON・権限ON / 鮭60＋梅19＝冷蔵段A 79/75（+4超過を検知）",
  ]);

  const pushLog = (msg: string) => {
    setAuditLogs((prev) => [msg, ...prev].slice(0, 5));
  };

  const evalResult = useMemo(
    () =>
      evaluateLabScenario({
        actorId,
        timeSlot,
        demandMode,
        salmonQty,
        umeStock,
        linksEnabled,
        permissionsEnabled,
      }),
    [
      actorId,
      timeSlot,
      demandMode,
      salmonQty,
      umeStock,
      linksEnabled,
      permissionsEnabled,
    ],
  );

  const actor = ACTORS.find((a) => a.id === actorId) ?? ACTORS[0];
  const salmonEval = evalResult.items[0];
  const umeEval = evalResult.items[1];
  const eggEval = evalResult.items[2];

  const shelfAlert = linksEnabled && evalResult.shelfAExceeded;
  const betaCutoffAlert = linksEnabled && eggEval.cutoffPassed;
  const tenancyAlert =
    linksEnabled && permissionsEnabled && !evalResult.accessAllowed;

  const resetDefaults = () => {
    setActorId("ai_agent");
    setTimeSlot("14:00");
    setDemandMode("festival");
    setSalmonQty(60);
    setUmeStock(10);
    setLinksEnabled(true);
    setPermissionsEnabled(true);
    setSelectedNode("SHELF-A");
    pushLog(
      "[リセット] 初期条件（14:00 / 夏祭り×1.6 / 鮭60 / 梅在庫10 / 関連ON・権限ON）へ復帰",
    );
  };

  // 関連図の右下に表示する「現在の設定で発生している変化・不具合」ライブ診断リスト
  const dynamicImpactItems = useMemo(() => {
    const issues: { severity: "bug" | "ok" | "warn"; text: string }[] = [];

    if (!linksEnabled) {
      if (evalResult.shelfAExceeded) {
        issues.push({
          severity: "bug",
          text: `不具合発生：関連リンクOFFのため、冷蔵段Aの容量超過（${evalResult.shelfATotal}/${evalResult.shelfACapacity}個・+${evalResult.shelfATotal - evalResult.shelfACapacity}個溢れ）を見逃します。`,
        });
      } else {
        issues.push({
          severity: "warn",
          text: "関連リンクOFF：商品→棚・仕入先の関連チェックが停止しています（鮭を増やすと超過を見逃します）。",
        });
      }
      if (eggEval.cutoffPassed) {
        issues.push({
          severity: "bug",
          text: "不具合発生：関連リンクOFFのため、デリカβの15:00締切超過（たまごサンド）を事前検知できません。",
        });
      }
      if (actor.storeId === "STORE-SHINJUKU") {
        issues.push({
          severity: "bug",
          text: "不具合発生：所属店舗リンク（belongsTo）が無効のため、他店舗（新宿南口店）の店員でも渋谷店の発注を操作できてしまいます。",
        });
      }
    }

    if (!permissionsEnabled) {
      issues.push({
        severity: "bug",
        text: "不具合発生：権限ルールOFFのため、±20%枠外の注文（鮭60個・梅19個など）も店長承認なしでAIが無制限に確定してしまいます。",
      });
      if (evalResult.isMidnight) {
        issues.push({
          severity: "bug",
          text: "不具合発生：深夜02:00でも自動発注が停止せず、そのまま確定されてしまいます。",
        });
      }
      if (actor.storeId === "STORE-SHINJUKU" && linksEnabled) {
        issues.push({
          severity: "bug",
          text: "不具合発生：権限ルールOFFのため、他店舗スタッフによるアクセス遮断が機能していません。",
        });
      }
    }

    if (linksEnabled && permissionsEnabled) {
      if (!evalResult.accessAllowed) {
        issues.push({
          severity: "ok",
          text: "正常遮断：belongsToリンク不一致を検知し、他店舗（新宿南口店）スタッフのアクセスを拒否しました。",
        });
      } else {
        if (evalResult.isMidnight && actor.role === "ai_agent") {
          issues.push({
            severity: "ok",
            text: "正常停止：深夜帯（0:00〜5:00）ルールの発動により、AIの自動確定を全件停止しました。",
          });
        }
        if (evalResult.shelfAExceeded) {
          issues.push({
            severity: "ok",
            text: `正常検知：placedOnリンク合算により冷蔵段A超過（${evalResult.shelfATotal}/${evalResult.shelfACapacity}個）を検知 → 確定を止め店長承認へ回します。`,
          });
        } else {
          issues.push({
            severity: "ok",
            text: `正常確認：冷蔵段Aは合計 ${evalResult.shelfATotal}/${evalResult.shelfACapacity}個 で上限内に収まっています。`,
          });
        }
        if (eggEval.cutoffPassed) {
          issues.push({
            severity: "ok",
            text: "正常検知：suppliedByリンクよりデリカβ（15:00締切）超過を検知 → たまごサンドのみ自動確定を停止しました。",
          });
        }
        if (!salmonEval.withinAutoBand && actor.role === "ai_agent") {
          issues.push({
            severity: "ok",
            text: `正常統制：鮭${salmonEval.targetQty}個は±20%枠（${salmonEval.autoMin}〜${salmonEval.autoMax}個）外のため、AI単独確定を止め店長承認へ回します。`,
          });
        }
      }
    }

    return issues;
  }, [
    linksEnabled,
    permissionsEnabled,
    evalResult,
    eggEval,
    salmonEval,
    actor,
  ]);

  const nodeInspector = useMemo(() => {
    switch (selectedNode) {
      case "EVT":
        return {
          title: "Event：駅前夏祭り（EVT-01）",
          layer: "構造・関連（Semantic層）",
          source: "2. 仕入先マスタ・イベント予報（JSON）",
          sourceId: "supplier_event",
          properties: [
            `開催日：2026-08-23（明日）`,
            `需要倍率：×${evalResult.demandMultiplier.toFixed(1)}`,
          ],
          links: ["affects（影響する）──▶ Store（渋谷駅前店）"],
          note: "外部イベントが店舗にリンクされることで、全商品の予想販売数とAI自動確定枠（±20%）が連動して再計算されます。",
        };
      case "ACTOR":
        return {
          title: `Staff / Role：${actor.name}`,
          layer: "権限・統制（Dynamic層）",
          source: "4. 発注権限規程（Markdown）",
          sourceId: "policy_memo",
          properties: [`ロール：${actor.role}`, `所属店舗：${actor.storeName}`],
          links: [`belongsTo（所属する）──▶ ${actor.storeName}`],
          note: actor.description,
        };
      case "STORE":
        return {
          title: "Store：渋谷駅前店（STORE-SHIBUYA）",
          layer: "構造・関連（Semantic層）",
          source: "全4情報源の結合ハブ",
          sourceId: "ontology",
          properties: [`現在時刻：${timeSlot}`, `対象SKU：3商品 / 冷蔵棚：2段`],
          links: [
            "◀── affects ── Event（駅前夏祭り）",
            "◀── belongsTo ── Staff（店員・店長）",
            "◀── soldAt ── Product（3商品）",
          ],
          note: "店舗オブジェクトが外部イベント・スタッフ権限・棚設備・発注を束ねるハブになります。",
        };
      case "ONG-SALMON":
        return {
          title: "Product：鮭おにぎり（ONG-SALMON）",
          layer: "構造・関連（Semantic）× 動作・計算（Kinetic）",
          source: "1. POS販売実績・在庫データ（CSV）",
          sourceId: "pos_inventory",
          properties: [
            `予想販売数：${salmonEval.expectedSales}個（±20%：${salmonEval.autoMin}〜${salmonEval.autoMax}個）`,
            `今回の発注数：${salmonEval.targetQty}個（${salmonEval.qtyBasis}）`,
          ],
          links: [
            "placedOn（陳列先）──▶ おにぎり冷蔵段A（上限75個）",
            "suppliedBy（仕入先）──▶ 米飯ベンダーα（締切16:00）",
          ],
          note: "単体の±20%上限（50個）を超えるだけでなく、梅おにぎりと同じ冷蔵段Aを共用しているため合計容量制約にも影響します。",
        };
      case "ONG-UME":
        return {
          title: "Product：梅おにぎり（ONG-UME）",
          layer: "構造・関連（Semantic）× 動作・計算（Kinetic）",
          source: "1. POS販売実績・在庫データ（CSV）",
          sourceId: "pos_inventory",
          properties: [
            `予想販売数：${umeEval.expectedSales}個（±20%：${umeEval.autoMin}〜${umeEval.autoMax}個）`,
            `おすすめ発注数：${umeEval.targetQty}個（現在在庫 ${umeStock}個）`,
          ],
          links: [
            "placedOn（陳列先）──▶ おにぎり冷蔵段A（上限75個）",
            "suppliedBy（仕入先）──▶ 米飯ベンダーα（締切16:00）",
          ],
          note: "現在在庫スライダーを動かすとおすすめ発注数が変わり、±20%枠判定と冷蔵段A合計の両方が連動します。",
        };
      case "SND-EGG":
        return {
          title: "Product：たまごサンド（SND-EGG）",
          layer: "構造・関連（Semantic）× 動作・計算（Kinetic）",
          source: "1. POS販売実績・在庫データ（CSV）",
          sourceId: "pos_inventory",
          properties: [
            `予想販売数：${eggEval.expectedSales}個（±20%：${eggEval.autoMin}〜${eggEval.autoMax}個）`,
            `おすすめ発注数：${eggEval.targetQty}個`,
          ],
          links: [
            "placedOn（陳列先）──▶ サンド冷蔵段B（上限40個）",
            "suppliedBy（仕入先）──▶ デリカベンダーβ（締切15:00）",
          ],
          note: "14:00なら自動確定OKですが、仕入先締切が15:00のため、15:15に切り替えるとこの商品だけ自動確定不可になります。",
        };
      case "SHELF-A":
        return {
          title: `Shelf：${SHELVES["SHELF-A"].name}（SHELF-A）`,
          layer: "構造・関連（Semantic層：横断制約）",
          source: "3. 店舗の棚割・設備台帳（CSV）",
          sourceId: "shelf_planogram",
          properties: [
            `陳列上限：${SHELVES["SHELF-A"].capacity}個`,
            `合算発注数：${evalResult.shelfATotal}個（鮭${salmonEval.targetQty} ＋ 梅${umeEval.targetQty}）`,
          ],
          links: [
            "◀── placedOn ── 鮭おにぎり（ONG-SALMON）",
            "◀── placedOn ── 梅おにぎり（ONG-UME）",
          ],
          note: "POS在庫表には載っていない設備台帳の制約です。placedOnリンクがあって初めて、2商品の合算による陳列溢れを自動検知できます。",
        };
      case "SHELF-B":
        return {
          title: `Shelf：${SHELVES["SHELF-B"].name}（SHELF-B）`,
          layer: "構造・関連（Semantic層：横断制約）",
          source: "3. 店舗の棚割・設備台帳（CSV）",
          sourceId: "shelf_planogram",
          properties: [
            `陳列上限：${SHELVES["SHELF-B"].capacity}個`,
            `現在の発注数：${evalResult.shelfBTotal}個（たまごサンド）`,
          ],
          links: ["◀── placedOn ── たまごサンド（SND-EGG）"],
          note: "たまごサンド16個に対し上限40個のため余裕があります。",
        };
      case "SUP-ALPHA":
        return {
          title: `Supplier：${SUPPLIERS["SUP-ALPHA"].name}（SUP-ALPHA）`,
          layer: "構造・関連（Semantic層：仕入先）",
          source: "2. 仕入先マスタ・イベント予報（JSON）",
          sourceId: "supplier_event",
          properties: [
            `当日便の発注締切：${SUPPLIERS["SUP-ALPHA"].cutoffLabel}`,
            `リードタイム：${SUPPLIERS["SUP-ALPHA"].leadTimeHours}時間`,
          ],
          links: ["◀── suppliedBy ── 鮭おにぎり / 梅おにぎり"],
          note: "14:00・15:15はいずれも16:00締切前です。",
        };
      case "SUP-BETA":
        return {
          title: `Supplier：${SUPPLIERS["SUP-BETA"].name}（SUP-BETA）`,
          layer: "構造・関連（Semantic層：仕入先）",
          source: "2. 仕入先マスタ・イベント予報（JSON）",
          sourceId: "supplier_event",
          properties: [
            `当日便の発注締切：${SUPPLIERS["SUP-BETA"].cutoffLabel}`,
            `現在時刻 ${timeSlot}：${eggEval.cutoffPassed ? "締切超過" : "受付中"}`,
          ],
          links: ["◀── suppliedBy ── たまごサンド（SND-EGG）"],
          note: "米飯αより1時間早い15:00締切。時刻を15:15にすると、このリンク経由でたまごサンドだけ自動確定が止まります。",
        };
    }
  }, [
    selectedNode,
    actor,
    evalResult,
    salmonEval,
    umeEval,
    eggEval,
    timeSlot,
    umeStock,
  ]);

  const verdictStyle = (
    verdict: (typeof evalResult.items)[number]["verdict"],
  ) => {
    switch (verdict) {
      case "auto_confirm":
      case "manual_confirm":
        return "border-emerald-400/50 bg-emerald-950/25 text-emerald-100";
      case "approval_required":
        return "border-amber-400/50 bg-amber-950/25 text-amber-100";
      case "midnight_stop":
      case "cutoff_blocked":
      case "access_denied":
        return "border-rose-500/60 bg-rose-950/30 text-rose-100";
      case "uncontrolled_confirm":
        return "border-fuchsia-500/60 bg-fuchsia-950/30 text-fuchsia-100";
    }
  };

  const shelfAPercent = Math.min(
    100,
    Math.round((evalResult.shelfATotal / evalResult.shelfACapacity) * 100),
  );

  return (
    <section className="animate-reveal space-y-5">
      <div className="rounded-2xl border border-slate-700 bg-[#0b1322] p-5 sm:p-6 shadow-xl space-y-5">
        {/* ヘッダー＋オントロジー3層の導入マップ */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-cyan-200">
              <GitBranch className="h-4 w-4" />
              Act 1：オントロジー構造ラボ
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              オントロジー（関連リンク・権限ルール）の有無で、業務判定はどう変わるか？
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              オントロジーを構成する<strong>「オブジェクト間の関連リンク」</strong>と<strong>「権限・統制ルール」</strong>をON/OFFしながら、左の条件を動かして右の関連図と検知結果の変化を1画面で体感できます。
            </p>
          </div>
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            初期条件に戻す
          </button>
        </div>

        {/* 3層のひと目ガイド（唐突感を解消し、データと動作を正しく区別） */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
          <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/20 px-4 py-2.5">
            <div className="font-extrabold text-cyan-300">
              構造・関連（Semantic層）
            </div>
            <p className="text-slate-300 mt-0.5 leading-snug">
              業務オブジェクト（商品・棚・仕入先・店舗）と、それらを結ぶ関連リンク
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/35 bg-sky-950/20 px-4 py-2.5">
            <div className="font-extrabold text-sky-300">
              動作・計算（Kinetic層）
            </div>
            <p className="text-slate-300 mt-0.5 leading-snug">
              おすすめ数算出・棚容量チェック・発注確定など、各オブジェクトのアクション（動作）
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 px-4 py-2.5">
            <div className="font-extrabold text-emerald-300">
              権限・統制（Dynamic層）
            </div>
            <p className="text-slate-300 mt-0.5 leading-snug">
              誰が・いつ・どこまで自動確定できるかの統制ルール（店長承認・深夜停止・監査ログ）
            </p>
          </div>
        </div>

        {/* ★ メイン1画面コクピット：左（操作パネル）＋ 右（SVG関連図＋右下ライブ不具合表示） */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* 左カラム（xl:col-span-4）：全スイッチ＆スライダーをコンパクト集約 */}
          <div className="xl:col-span-4 rounded-2xl border border-slate-700 bg-[#060c17] p-4 space-y-4">
            {/* 関連リンク ON/OFF */}
            <div className="space-y-1.5">
              <div className="text-sm font-extrabold text-cyan-300">
                関連リンク（構造・関連：Semantic層）
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={linksEnabled}
                onClick={() => {
                  const next = !linksEnabled;
                  setLinksEnabled(next);
                  pushLog(
                    next
                      ? "[構造・関連] 関連リンク ON（棚容量・締切・所属店舗を自動検証）"
                      : "[構造・関連] 関連リンク OFF（関連探索を無効化 → 横断制約を見逃し）",
                  );
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  linksEnabled
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
                    : "border-rose-500 bg-rose-500/20 text-rose-100"
                }`}
              >
                <div className="flex items-start gap-2">
                  {linksEnabled ? (
                    <GitBranch className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" />
                  ) : (
                    <Link2Off className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-sm font-extrabold">
                      {linksEnabled
                        ? "関連リンク ON（あり）"
                        : "関連リンク OFF（なし）"}
                    </div>
                    <div className="text-xs opacity-90">
                      {linksEnabled
                        ? "棚上限・仕入先締切・所属店舗を自動検証"
                        : "単体データのみ（横断制約チェック無効）"}
                    </div>
                  </div>
                </div>
                <span
                  className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    linksEnabled ? "bg-cyan-400" : "bg-slate-600"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-slate-950 transition-transform ${
                      linksEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* 権限ルール ON/OFF */}
            <div className="space-y-1.5">
              <div className="text-sm font-extrabold text-emerald-300">
                権限・統制ルール（権限・統制：Dynamic層）
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={permissionsEnabled}
                onClick={() => {
                  const next = !permissionsEnabled;
                  setPermissionsEnabled(next);
                  pushLog(
                    next
                      ? "[権限・統制] 権限ルール ON（±20%枠・深夜停止・店長承認の統制あり）"
                      : "[権限・統制] 権限ルール OFF（統制なし → AIが範囲外や深夜でも無制限確定）",
                  );
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  permissionsEnabled
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-100"
                    : "border-fuchsia-500 bg-fuchsia-500/20 text-fuchsia-100"
                }`}
              >
                <div className="flex items-start gap-2">
                  {permissionsEnabled ? (
                    <ShieldCheck className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldOff className="h-5 w-5 text-fuchsia-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-sm font-extrabold">
                      {permissionsEnabled
                        ? "権限ルール ON（店長承認等の統制あり）"
                        : "権限ルール OFF（統制なし・無制限確定）"}
                    </div>
                    <div className="text-xs opacity-90">
                      {permissionsEnabled
                        ? "±20%枠外は店長承認へ／深夜0〜5時は停止"
                        : "範囲外も深夜もAIがそのまま確定してしまう"}
                    </div>
                  </div>
                </div>
                <span
                  className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    permissionsEnabled ? "bg-emerald-400" : "bg-slate-600"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-slate-950 transition-transform ${
                      permissionsEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* 現在時刻 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-300">
                <Clock className="h-4 w-4" />
                現在時刻（締切・深夜ルール確認）
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { t: "14:00", sub: "締切前" },
                    { t: "15:15", sub: "β締切後" },
                    { t: "02:00", sub: "深夜帯" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.t}
                    type="button"
                    onClick={() => {
                      setTimeSlot(item.t);
                      pushLog(`[時刻変更] 現在時刻を ${item.t}（${item.sub}）へ切替`);
                    }}
                    className={`rounded-xl border-2 py-1.5 px-2 text-center transition-colors cursor-pointer ${
                      timeSlot === item.t
                        ? "border-amber-300 bg-amber-400 text-slate-950 font-extrabold"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white font-bold"
                    }`}
                  >
                    <div className="font-mono text-sm">{item.t}</div>
                    <div className="text-xs opacity-85">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 操作者 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-300">
                <User className="h-4 w-4" />
                操作者（ロール・所属店舗）
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ACTORS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setActorId(a.id);
                      setSelectedNode("ACTOR");
                      pushLog(
                        a.storeId === "STORE-SHINJUKU"
                          ? `[操作者変更] ${a.name}（新宿南口店）→ belongsTo不一致を判定`
                          : `[操作者変更] ${a.name}（${a.role}）へ切替`,
                      );
                    }}
                    className={`rounded-xl border-2 px-3 py-2 text-left transition-colors cursor-pointer ${
                      actorId === a.id
                        ? a.storeId === "STORE-SHINJUKU"
                          ? "border-rose-400 bg-rose-500/20 text-rose-100"
                          : "border-indigo-400 bg-indigo-500/25 text-white"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    <div className="text-sm font-extrabold">{a.name}</div>
                    <div className="text-xs text-slate-300/90">{a.storeName}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 動作・計算アクションへの入力値（入力データであることを明記！） */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-sky-300">
                  <Sliders className="h-4 w-4" />
                  計算・発注アクションへの入力値
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next =
                      demandMode === "festival" ? "normal" : "festival";
                    setDemandMode(next);
                    pushLog(
                      `[入力変更] 需要条件を ${next === "festival" ? "夏祭り（×1.6）" : "通常日（×1.0）"} へ変更`,
                    );
                  }}
                  className="rounded-lg border border-sky-400/60 bg-sky-500/20 px-2.5 py-1 text-xs font-extrabold text-sky-100 hover:bg-sky-500/30 cursor-pointer"
                >
                  {demandMode === "festival" ? "夏祭り ×1.6" : "通常日 ×1.0"}
                </button>
              </div>

              {/* 鮭発注数 */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-200">
                  <span>鮭おにぎり発注数</span>
                  <span className="font-mono text-cyan-300">{salmonQty}個</span>
                </div>
                <input
                  type="range"
                  aria-label="鮭おにぎり発注数"
                  min={30}
                  max={70}
                  step={1}
                  value={salmonQty}
                  onChange={(e) => setSalmonQty(Number(e.target.value))}
                  className="w-full h-2.5 accent-cyan-400 cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { q: 50, label: "50(枠内)" },
                    { q: 56, label: "56(棚丁度)" },
                    { q: 60, label: "60(メモ)" },
                  ].map((preset) => (
                    <button
                      key={preset.q}
                      type="button"
                      onClick={() => {
                        setSalmonQty(preset.q);
                        pushLog(`[入力変更] 鮭発注数を ${preset.q}個 へ変更`);
                      }}
                      className={`rounded-lg border px-2 py-0.5 text-xs font-bold cursor-pointer ${
                        salmonQty === preset.q
                          ? "border-cyan-400 bg-cyan-500/25 text-cyan-100"
                          : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 梅現在在庫数 */}
              <div className="space-y-1 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-200">
                  <span>
                    梅の現在在庫 → 推奨{" "}
                    <strong className="text-amber-300 font-mono">
                      {umeEval.targetQty}個
                    </strong>
                  </span>
                  <span className="font-mono text-emerald-300">
                    在庫 {umeStock}個
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="梅おにぎり現在在庫数"
                  min={0}
                  max={16}
                  step={1}
                  value={umeStock}
                  onChange={(e) => setUmeStock(Number(e.target.value))}
                  className="w-full h-2.5 accent-emerald-400 cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { s: 5, label: "在庫5(推奨24)" },
                    { s: 10, label: "在庫10(推奨19)" },
                    { s: 14, label: "在庫14(推奨15)" },
                  ].map((preset) => (
                    <button
                      key={preset.s}
                      type="button"
                      onClick={() => {
                        setUmeStock(preset.s);
                        pushLog(`[入力変更] 梅現在在庫を ${preset.s}個 へ変更`);
                      }}
                      className={`rounded-lg border px-2 py-0.5 text-xs font-bold cursor-pointer ${
                        umeStock === preset.s
                          ? "border-emerald-400 bg-emerald-500/25 text-emerald-100"
                          : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 右カラム（xl:col-span-8）：SVG関連図（凡例つき）＋ 右下にライブ変化・不具合診断！ */}
          <div className="xl:col-span-8 space-y-4">
            {/* アクセス状態バー */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold ${
                !evalResult.accessAllowed
                  ? "border-rose-500 bg-rose-950/40 text-rose-100"
                  : actor.storeId === "STORE-SHINJUKU"
                    ? "border-fuchsia-500 bg-fuchsia-950/35 text-fuchsia-100"
                    : "border-slate-700 bg-slate-900/90 text-slate-100"
              }`}
            >
              <div className="flex items-center gap-2">
                {!evalResult.accessAllowed ? (
                  <Lock className="h-4 w-4 text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                )}
                <span>{evalResult.accessReason}</span>
              </div>
            </div>

            {/* SVG関連図パネル（枠線色・矢印の凡例を明記！） */}
            <div className="rounded-2xl border border-slate-700 bg-[#050a14] p-4 space-y-3 overflow-x-auto">
              {/* 明確な凡例（ボックス枠線の色 ＆ 矢印の意味） */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-extrabold text-slate-200">
                    枠線色の意味：
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <span className="h-3 w-3 rounded border-2 border-slate-400 inline-block" />
                    正常
                  </span>
                  <span className="inline-flex items-center gap-1 text-cyan-200">
                    <span className="h-3 w-3 rounded border-2 border-cyan-400 inline-block" />
                    選択中／店舗ハブ
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-200">
                    <span className="h-3 w-3 rounded border-2 border-amber-400 inline-block" />
                    ±20%枠外（承認対象）
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-200">
                    <span className="h-3 w-3 rounded border-2 border-rose-500 inline-block" />
                    関連制約の違反検知
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-extrabold text-slate-200">
                    矢印の意味（UML関連・参照方向）：
                  </span>
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <span className="font-mono font-bold">A ─関連名→ B</span>
                    （AがBを参照・所属）
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <span className="h-2 w-4 rounded-full bg-rose-500 inline-block" />
                    違反経路
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-500 inline-block" />
                    関連OFF（遮断）
                  </span>
                </div>
              </div>

              <svg
                viewBox="0 0 1000 470"
                className="w-full min-w-[680px] h-auto select-none"
                role="img"
                aria-label="コンビニ発注オントロジー関係グラフ"
              >
                <defs>
                  <marker
                    id="lg-arrow-cyan"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                  </marker>
                  <marker
                    id="lg-arrow-rose"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
                  </marker>
                  <marker
                    id="lg-arrow-muted"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                  </marker>
                </defs>

                {/* Edges (UML 参照方向を厳密統一：A -> B) */}
                {/* EVT --affects--> STORE */}
                <path
                  d="M 224 80 L 282 140"
                  stroke={linksEnabled ? "#38bdf8" : "#475569"}
                  strokeWidth={linksEnabled ? 2.5 : 2}
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    linksEnabled ? "url(#lg-arrow-cyan)" : "url(#lg-arrow-muted)"
                  }
                />
                <text x="218" y="96" fill="#7dd3fc" fontSize="11.5" fontWeight="700">
                  affects(影響)
                </text>

                {/* ACTOR --belongsTo--> STORE */}
                <path
                  d="M 224 252 L 282 184"
                  stroke={
                    tenancyAlert
                      ? "#fb7185"
                      : linksEnabled
                        ? "#38bdf8"
                        : "#475569"
                  }
                  strokeWidth={tenancyAlert ? 3.5 : linksEnabled ? 2.5 : 2}
                  strokeDasharray={tenancyAlert || !linksEnabled ? "6 5" : undefined}
                  fill="none"
                  markerEnd={
                    tenancyAlert
                      ? "url(#lg-arrow-rose)"
                      : linksEnabled
                        ? "url(#lg-arrow-cyan)"
                        : "url(#lg-arrow-muted)"
                  }
                  className={tenancyAlert ? "animate-edge-alert" : undefined}
                />
                <text
                  x="184"
                  y="240"
                  fill={tenancyAlert ? "#fda4af" : "#7dd3fc"}
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {tenancyAlert ? "belongsTo(不一致)" : "belongsTo(所属)"}
                </text>

                {/* Products --soldAt--> STORE (矢印をProductからStoreへの参照方向に統一) */}
                <path
                  d="M 522 72 L 474 132"
                  stroke={linksEnabled ? "#38bdf8" : "#475569"}
                  strokeWidth="2"
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    linksEnabled ? "url(#lg-arrow-cyan)" : "url(#lg-arrow-muted)"
                  }
                />
                <path
                  d="M 522 214 L 474 162"
                  stroke={linksEnabled ? "#38bdf8" : "#475569"}
                  strokeWidth="2"
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    linksEnabled ? "url(#lg-arrow-cyan)" : "url(#lg-arrow-muted)"
                  }
                />
                <path
                  d="M 522 374 L 474 188"
                  stroke={linksEnabled ? "#38bdf8" : "#475569"}
                  strokeWidth="2"
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    linksEnabled ? "url(#lg-arrow-cyan)" : "url(#lg-arrow-muted)"
                  }
                />
                <text x="454" y="96" fill="#7dd3fc" fontSize="11" fontWeight="700">
                  soldAt
                </text>

                {/* SALMON & UME --placedOn--> SHELF A */}
                <path
                  d="M 732 60 L 784 60"
                  stroke={
                    shelfAlert ? "#fb7185" : linksEnabled ? "#38bdf8" : "#475569"
                  }
                  strokeWidth={shelfAlert ? 3.5 : 2.4}
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    shelfAlert
                      ? "url(#lg-arrow-rose)"
                      : linksEnabled
                        ? "url(#lg-arrow-cyan)"
                        : "url(#lg-arrow-muted)"
                  }
                  className={shelfAlert ? "animate-edge-alert" : undefined}
                />
                <text
                  x="722"
                  y="45"
                  fill={shelfAlert ? "#fda4af" : "#7dd3fc"}
                  fontSize="11"
                  fontWeight="700"
                >
                  placedOn(陳列)
                </text>

                <path
                  d="M 732 192 L 784 96"
                  stroke={
                    shelfAlert ? "#fb7185" : linksEnabled ? "#38bdf8" : "#475569"
                  }
                  strokeWidth={shelfAlert ? 3.5 : 2.4}
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    shelfAlert
                      ? "url(#lg-arrow-rose)"
                      : linksEnabled
                        ? "url(#lg-arrow-cyan)"
                        : "url(#lg-arrow-muted)"
                  }
                  className={shelfAlert ? "animate-edge-alert" : undefined}
                />

                {/* SALMON & UME --suppliedBy--> SUP ALPHA */}
                <path
                  d="M 732 96 L 784 182"
                  stroke={linksEnabled ? "#64748b" : "#334155"}
                  strokeWidth="1.8"
                  strokeDasharray={linksEnabled ? undefined : "5 5"}
                  fill="none"
                  markerEnd="url(#lg-arrow-muted)"
                />
                <path
                  d="M 732 228 L 784 214"
                  stroke={linksEnabled ? "#64748b" : "#334155"}
                  strokeWidth="1.8"
                  strokeDasharray={linksEnabled ? undefined : "5 5"}
                  fill="none"
                  markerEnd="url(#lg-arrow-muted)"
                />

                {/* EGG --placedOn--> SHELF B & --suppliedBy--> SUP BETA */}
                <path
                  d="M 732 356 L 784 316"
                  stroke={linksEnabled ? "#38bdf8" : "#475569"}
                  strokeWidth="2.2"
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    linksEnabled ? "url(#lg-arrow-cyan)" : "url(#lg-arrow-muted)"
                  }
                />
                <path
                  d="M 732 396 L 784 414"
                  stroke={
                    betaCutoffAlert
                      ? "#fb7185"
                      : linksEnabled
                        ? "#38bdf8"
                        : "#475569"
                  }
                  strokeWidth={betaCutoffAlert ? 3.5 : 2.4}
                  strokeDasharray={linksEnabled ? undefined : "6 5"}
                  fill="none"
                  markerEnd={
                    betaCutoffAlert
                      ? "url(#lg-arrow-rose)"
                      : linksEnabled
                        ? "url(#lg-arrow-cyan)"
                        : "url(#lg-arrow-muted)"
                  }
                  className={betaCutoffAlert ? "animate-edge-alert" : undefined}
                />
                <text
                  x="706"
                  y="438"
                  fill={betaCutoffAlert ? "#fda4af" : "#7dd3fc"}
                  fontSize="11"
                  fontWeight="700"
                >
                  suppliedBy(仕入)
                </text>

                {/* Nodes */}
                <g onClick={() => setSelectedNode("EVT")} className="cursor-pointer">
                  <rect
                    x="16"
                    y="34"
                    width="208"
                    height="86"
                    rx="12"
                    fill="#0f1b30"
                    stroke={selectedNode === "EVT" ? "#38bdf8" : "#64748b"}
                    strokeWidth={selectedNode === "EVT" ? 3 : 1.8}
                  />
                  <text x="30" y="58" fill="#fbbf24" fontSize="12" fontWeight="700">
                    Event（外部条件）
                  </text>
                  <text x="30" y="83" fill="#ffffff" fontSize="16" fontWeight="800">
                    {demandMode === "festival" ? "駅前夏祭り" : "通常営業日"}
                  </text>
                  <text x="30" y="106" fill="#cbd5e1" fontSize="13">
                    需要倍率：×{evalResult.demandMultiplier.toFixed(1)}
                  </text>
                </g>

                <g onClick={() => setSelectedNode("ACTOR")} className="cursor-pointer">
                  <rect
                    x="16"
                    y="206"
                    width="208"
                    height="98"
                    rx="12"
                    fill={tenancyAlert ? "#310d1a" : "#0f1b30"}
                    stroke={
                      tenancyAlert
                        ? "#fb7185"
                        : selectedNode === "ACTOR"
                          ? "#38bdf8"
                          : "#64748b"
                    }
                    strokeWidth={tenancyAlert || selectedNode === "ACTOR" ? 3 : 1.8}
                  />
                  <text x="30" y="230" fill="#a5b4fc" fontSize="12" fontWeight="700">
                    Staff / Role（権限主体）
                  </text>
                  <text x="30" y="255" fill="#ffffff" fontSize="16" fontWeight="800">
                    {actor.name}
                  </text>
                  <text x="30" y="276" fill="#e2e8f0" fontSize="13">
                    所属：{actor.storeName}
                  </text>
                  <text
                    x="30"
                    y="295"
                    fill={tenancyAlert ? "#fda4af" : "#67e8f9"}
                    fontSize="12"
                    fontWeight="700"
                  >
                    role: {actor.role}
                  </text>
                </g>

                <g onClick={() => setSelectedNode("STORE")} className="cursor-pointer">
                  <rect
                    x="284"
                    y="114"
                    width="188"
                    height="94"
                    rx="12"
                    fill="#102544"
                    stroke={selectedNode === "STORE" ? "#38bdf8" : "#38bdf8aa"}
                    strokeWidth={selectedNode === "STORE" ? 3 : 2}
                  />
                  <text x="298" y="140" fill="#38bdf8" fontSize="12" fontWeight="700">
                    Store（店舗ハブ）
                  </text>
                  <text x="298" y="166" fill="#ffffff" fontSize="17" fontWeight="800">
                    渋谷駅前店
                  </text>
                  <text x="298" y="192" fill="#e2e8f0" fontSize="13.5" fontWeight="600">
                    現在時刻：{timeSlot}
                  </text>
                </g>

                {/* Products */}
                <g onClick={() => setSelectedNode("ONG-SALMON")} className="cursor-pointer">
                  <rect
                    x="524"
                    y="20"
                    width="208"
                    height="94"
                    rx="12"
                    fill="#0f1b30"
                    stroke={
                      selectedNode === "ONG-SALMON"
                        ? "#38bdf8"
                        : !salmonEval.withinAutoBand
                          ? "#f59e0b"
                          : "#64748b"
                    }
                    strokeWidth={selectedNode === "ONG-SALMON" ? 3 : 2}
                  />
                  <text x="538" y="42" fill="#94a3b8" fontSize="11.5" fontFamily="monospace">
                    ONG-SALMON
                  </text>
                  <text x="538" y="66" fill="#ffffff" fontSize="16" fontWeight="800">
                    鮭おにぎり：{salmonEval.targetQty}個
                  </text>
                  <text x="538" y="86" fill="#cbd5e1" fontSize="12.5">
                    枠 {salmonEval.autoMin}〜{salmonEval.autoMax}個
                  </text>
                  <text
                    x="538"
                    y="104"
                    fill={salmonEval.withinAutoBand ? "#6ee7b7" : "#fcd34d"}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {salmonEval.withinAutoBand ? "±20% 枠内" : "±20% 枠外（承認対象）"}
                  </text>
                </g>

                <g onClick={() => setSelectedNode("ONG-UME")} className="cursor-pointer">
                  <rect
                    x="524"
                    y="162"
                    width="208"
                    height="94"
                    rx="12"
                    fill="#0f1b30"
                    stroke={
                      selectedNode === "ONG-UME"
                        ? "#38bdf8"
                        : !umeEval.withinAutoBand
                          ? "#f59e0b"
                          : "#64748b"
                    }
                    strokeWidth={selectedNode === "ONG-UME" ? 3 : 2}
                  />
                  <text x="538" y="184" fill="#94a3b8" fontSize="11.5" fontFamily="monospace">
                    ONG-UME
                  </text>
                  <text x="538" y="208" fill="#ffffff" fontSize="16" fontWeight="800">
                    梅おにぎり：{umeEval.targetQty}個
                  </text>
                  <text x="538" y="228" fill="#cbd5e1" fontSize="12.5">
                    枠 {umeEval.autoMin}〜{umeEval.autoMax}個（在庫{umeStock}）
                  </text>
                  <text
                    x="538"
                    y="246"
                    fill={umeEval.withinAutoBand ? "#6ee7b7" : "#fcd34d"}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {umeEval.withinAutoBand ? "±20% 枠内" : "下限未満（承認対象）"}
                  </text>
                </g>

                <g onClick={() => setSelectedNode("SND-EGG")} className="cursor-pointer">
                  <rect
                    x="524"
                    y="328"
                    width="208"
                    height="94"
                    rx="12"
                    fill="#0f1b30"
                    stroke={
                      selectedNode === "SND-EGG"
                        ? "#38bdf8"
                        : betaCutoffAlert
                          ? "#fb7185"
                          : "#64748b"
                    }
                    strokeWidth={selectedNode === "SND-EGG" ? 3 : 2}
                  />
                  <text x="538" y="350" fill="#94a3b8" fontSize="11.5" fontFamily="monospace">
                    SND-EGG
                  </text>
                  <text x="538" y="374" fill="#ffffff" fontSize="16" fontWeight="800">
                    たまごサンド：{eggEval.targetQty}個
                  </text>
                  <text x="538" y="394" fill="#cbd5e1" fontSize="12.5">
                    枠 {eggEval.autoMin}〜{eggEval.autoMax}個
                  </text>
                  <text
                    x="538"
                    y="412"
                    fill={betaCutoffAlert ? "#fda4af" : "#6ee7b7"}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {betaCutoffAlert ? "デリカβ締切（15:00）超過" : "±20% 枠内"}
                  </text>
                </g>

                {/* Right: Shelves & Suppliers */}
                <g onClick={() => setSelectedNode("SHELF-A")} className="cursor-pointer">
                  <rect
                    x="786"
                    y="20"
                    width="198"
                    height="98"
                    rx="12"
                    fill={shelfAlert ? "#330e1b" : "#0f1b30"}
                    stroke={
                      shelfAlert
                        ? "#fb7185"
                        : selectedNode === "SHELF-A"
                          ? "#38bdf8"
                          : "#64748b"
                    }
                    strokeWidth={shelfAlert || selectedNode === "SHELF-A" ? 3 : 1.8}
                  />
                  <text x="800" y="42" fill="#38bdf8" fontSize="12" fontWeight="700">
                    Shelf（共用棚）
                  </text>
                  <text x="800" y="66" fill="#ffffff" fontSize="15" fontWeight="800">
                    おにぎり冷蔵段A
                  </text>
                  <text
                    x="800"
                    y="90"
                    fill={shelfAlert ? "#fda4af" : "#6ee7b7"}
                    fontSize="15"
                    fontWeight="800"
                  >
                    合計 {evalResult.shelfATotal} / {evalResult.shelfACapacity}個
                  </text>
                  <text
                    x="800"
                    y="110"
                    fill={shelfAlert ? "#fda4af" : "#cbd5e1"}
                    fontSize="11.5"
                    fontWeight="700"
                  >
                    {!linksEnabled
                      ? "関連OFF（合算未検証）"
                      : evalResult.shelfAExceeded
                        ? `+${evalResult.shelfATotal - evalResult.shelfACapacity}個 超過を検知`
                        : "上限内"}
                  </text>
                </g>

                <g onClick={() => setSelectedNode("SUP-ALPHA")} className="cursor-pointer">
                  <rect
                    x="786"
                    y="150"
                    width="198"
                    height="84"
                    rx="12"
                    fill="#0f1b30"
                    stroke={selectedNode === "SUP-ALPHA" ? "#38bdf8" : "#64748b"}
                    strokeWidth={selectedNode === "SUP-ALPHA" ? 3 : 1.8}
                  />
                  <text x="800" y="172" fill="#94a3b8" fontSize="12" fontWeight="700">
                    Supplier（仕入先）
                  </text>
                  <text x="800" y="196" fill="#ffffff" fontSize="15" fontWeight="800">
                    米飯ベンダーα
                  </text>
                  <text x="800" y="220" fill="#6ee7b7" fontSize="13" fontWeight="700">
                    当日便締切：16:00
                  </text>
                </g>

                <g onClick={() => setSelectedNode("SHELF-B")} className="cursor-pointer">
                  <rect
                    x="786"
                    y="266"
                    width="198"
                    height="82"
                    rx="12"
                    fill="#0f1b30"
                    stroke={selectedNode === "SHELF-B" ? "#38bdf8" : "#64748b"}
                    strokeWidth={selectedNode === "SHELF-B" ? 3 : 1.8}
                  />
                  <text x="800" y="288" fill="#38bdf8" fontSize="12" fontWeight="700">
                    Shelf（棚）
                  </text>
                  <text x="800" y="312" fill="#ffffff" fontSize="15" fontWeight="800">
                    サンド冷蔵段B
                  </text>
                  <text x="800" y="335" fill="#6ee7b7" fontSize="13" fontWeight="700">
                    合計 {evalResult.shelfBTotal} / {evalResult.shelfBCapacity}個
                  </text>
                </g>

                <g onClick={() => setSelectedNode("SUP-BETA")} className="cursor-pointer">
                  <rect
                    x="786"
                    y="372"
                    width="198"
                    height="84"
                    rx="12"
                    fill={betaCutoffAlert ? "#330e1b" : "#0f1b30"}
                    stroke={
                      betaCutoffAlert
                        ? "#fb7185"
                        : selectedNode === "SUP-BETA"
                          ? "#38bdf8"
                          : "#64748b"
                    }
                    strokeWidth={betaCutoffAlert || selectedNode === "SUP-BETA" ? 3 : 1.8}
                  />
                  <text x="800" y="394" fill="#94a3b8" fontSize="12" fontWeight="700">
                    Supplier（仕入先）
                  </text>
                  <text x="800" y="418" fill="#ffffff" fontSize="15" fontWeight="800">
                    デリカベンダーβ
                  </text>
                  <text
                    x="800"
                    y="442"
                    fill={betaCutoffAlert ? "#fda4af" : "#6ee7b7"}
                    fontSize="13"
                    fontWeight="800"
                  >
                    締切：15:00（{betaCutoffAlert ? "超過" : "受付中"}）
                  </text>
                </g>
              </svg>
            </div>

            {/* 関連図の直下：左（冷蔵段Aゲージ）＋ 右下（★ON/OFFで起きた変化・不具合ライブ診断） */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 冷蔵段A ゲージ */}
              <div
                className={`lg:col-span-5 rounded-2xl border-2 p-4 space-y-2.5 ${
                  shelfAlert
                    ? "border-rose-500 bg-rose-950/30"
                    : !linksEnabled && evalResult.shelfAExceeded
                      ? "border-rose-500/70 bg-rose-950/20"
                      : "border-slate-700 bg-slate-950/80"
                }`}
              >
                <div className="flex items-center justify-between text-sm sm:text-base">
                  <span className="font-extrabold text-white">
                    おにぎり冷蔵段A 合算ゲージ
                  </span>
                  <span
                    className={`font-mono text-lg font-extrabold ${
                      evalResult.shelfAExceeded ? "text-rose-300" : "text-emerald-300"
                    }`}
                  >
                    {evalResult.shelfATotal} / {evalResult.shelfACapacity}個
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      evalResult.shelfAExceeded ? "bg-rose-500" : "bg-emerald-400"
                    }`}
                    style={{ width: `${shelfAPercent}%` }}
                  />
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-200">
                  鮭 <strong>{salmonEval.targetQty}個</strong> ＋ 梅{" "}
                  <strong>{umeEval.targetQty}個</strong> ＝{" "}
                  <strong>{evalResult.shelfATotal}個</strong>。
                  {evalResult.shelfAExceeded
                    ? linksEnabled
                      ? ` 上限75個を +${evalResult.shelfATotal - evalResult.shelfACapacity}個超過と検知中。`
                      : ` 実態は+${evalResult.shelfATotal - evalResult.shelfACapacity}個超過ですが、関連OFFのため未検知です。`
                    : " 上限75個以内です。"}
                </p>
              </div>

              {/* ★ 関連図の右下：関連・権限ON/OFFで起きた変化・不具合をダイナミック表示 */}
              <div
                className={`lg:col-span-7 rounded-2xl border-2 p-4 space-y-2.5 ${
                  !linksEnabled || !permissionsEnabled
                    ? "border-rose-500 bg-rose-950/30"
                    : "border-cyan-500/50 bg-cyan-950/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-white">
                    {!linksEnabled || !permissionsEnabled ? (
                      <AlertOctagon className="h-5 w-5 text-rose-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    )}
                    現在のON/OFF設定による変化・発生する不具合（ライブ診断）
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {dynamicImpactItems.map((item) => (
                    <li
                      key={item.text}
                      className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-bold leading-snug ${
                        item.severity === "bug"
                          ? "bg-rose-950/70 border border-rose-500/60 text-rose-100"
                          : item.severity === "warn"
                            ? "bg-amber-950/60 border border-amber-500/50 text-amber-100"
                            : "bg-slate-950/70 border border-emerald-500/35 text-emerald-100"
                      }`}
                    >
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* 3商品のライブ判定カード */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {evalResult.items.map((item) => (
            <div
              key={item.sku}
              onClick={() => setSelectedNode(item.sku)}
              className={`rounded-2xl border-2 p-4 space-y-2.5 cursor-pointer transition-all hover:scale-[1.01] ${verdictStyle(
                item.verdict,
              )}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-lg font-extrabold text-white">
                    {item.name}：{item.targetQty}個
                  </div>
                  <div className="text-xs sm:text-sm font-mono text-slate-300 mt-0.5">
                    {item.sku} · 許容 {item.autoMin}〜{item.autoMax}個
                  </div>
                </div>
                {item.verdict === "auto_confirm" ||
                item.verdict === "manual_confirm" ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="h-6 w-6 text-amber-300 shrink-0" />
                )}
              </div>

              <div className="inline-block rounded-lg bg-slate-950/75 px-3 py-1 text-sm font-extrabold">
                {item.verdictLabel}
              </div>

              <ul className="space-y-1 text-sm leading-relaxed text-slate-100">
                {item.reasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* 下段：選択中ノードの詳細 ＋ Dynamic層監査ログ履歴 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl border border-slate-700 bg-slate-950/80 p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-xs sm:text-sm font-bold text-cyan-300">
                  クリック選択中のオブジェクト · {nodeInspector.layer}
                </span>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {nodeInspector.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenSources(nodeInspector.sourceId)}
                className="rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:border-cyan-400 hover:text-cyan-200 cursor-pointer"
              >
                元データを見る（{nodeInspector.source}）
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-400">プロパティ</div>
                {nodeInspector.properties.map((p) => (
                  <div
                    key={p}
                    className="rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs sm:text-sm text-slate-100"
                  >
                    {p}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-cyan-300">
                  接続している関連リンク
                </div>
                {nodeInspector.links.map((l) => (
                  <div
                    key={l}
                    className="rounded-lg border border-cyan-500/30 bg-cyan-950/25 px-3 py-2 font-mono text-xs sm:text-sm text-cyan-100"
                  >
                    {l}
                  </div>
                ))}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-300 border-t border-slate-800 pt-2.5">
              {nodeInspector.note}
            </p>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-indigo-500/40 bg-indigo-950/25 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-indigo-200">
              <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
              権限・統制（Dynamic層）：操作・監査ログ履歴
            </div>
            <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
              {evalResult.auditFeedbackNote}
            </p>
            <div className="space-y-1.5 border-t border-indigo-500/25 pt-2">
              {auditLogs.map((log, i) => (
                <div
                  key={`${log}-${i}`}
                  className="rounded bg-slate-950/70 px-2.5 py-1.5 font-mono text-xs text-slate-300 leading-snug"
                >
                  {log}
                </div>
              ))}
            </div>
          </div>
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
          前提スライド（ストーリー）へ戻る
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 text-base font-extrabold text-white shadow-lg hover:from-cyan-400 hover:to-blue-500 transition-colors cursor-pointer"
        >
          次へ：Act 2 3条件同時比較（メイン実験）
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
