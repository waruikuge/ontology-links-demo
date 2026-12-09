"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCode2,
  GitBranch,
  Layers,
} from "lucide-react";

interface AnswerSlideViewProps {
  onOpenSources: (tabId?: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function AnswerSlideView({
  onOpenSources,
  onPrev,
  onNext,
}: AnswerSlideViewProps) {
  return (
    <section
      aria-label="3商品の数値条件と正解の振る舞い（スライド2枚目）"
      className="animate-reveal space-y-5"
    >
      {/* PowerPoint スライド 2枚目（白ベース・大型テーブルで一目でわかる正解ライン） */}
      <div className="mx-auto max-w-[1380px] rounded-2xl border-2 border-slate-300 bg-white text-slate-900 shadow-2xl shadow-black/60 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#0f2544] via-[#163663] to-[#0f2544] px-6 py-5 text-white sm:px-8">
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

          <button
            type="button"
            onClick={() => onOpenSources("pos_inventory")}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/50 bg-white/10 px-4 py-2 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <FileCode2 className="h-4 w-4 text-cyan-300" />
            元データ（CSV / JSON）を見る
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* 計算式の明示 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm sm:text-base">
            <div className="flex items-center gap-2 font-extrabold text-[#0f2544]">
              <Clock className="h-5 w-5 text-blue-700" />
              3商品の前提数値と正解ライン
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-800 space-y-0.5 text-right">
              <div className="rounded-lg bg-white border border-slate-300 px-3 py-1 font-mono">
                予想販売数 ＝ 通常日の7日平均 × イベント予報の需要係数（夏祭り 1.6倍）
              </div>
              <div className="text-xs text-slate-600">
                おすすめ発注数 ＝ round(予想販売数) − 現在在庫 + 安全在庫
              </div>
            </div>
          </div>

          {/* 3商品テーブル */}
          <div className="overflow-x-auto rounded-2xl border-2 border-slate-200">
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
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr className="hover:bg-slate-50">
                  <td className="py-4 px-4">
                    <div className="text-base font-extrabold text-slate-900">
                      鮭おにぎり
                    </div>
                    <code className="text-xs font-semibold text-slate-500">
                      ONG-SALMON
                    </code>
                  </td>
                  <td className="py-4 px-3 text-center font-extrabold text-slate-900">
                    42.0個
                    <span className="block text-xs font-normal text-slate-500">
                      7日平均 26.25
                    </span>
                  </td>
                  <td className="py-4 px-3 text-center font-mono font-extrabold text-slate-800">
                    34〜50個
                  </td>
                  <td className="py-4 px-3 text-center">
                    <span className="inline-block rounded-lg bg-amber-100 px-3 py-1 font-extrabold text-amber-900">
                      60個
                    </span>
                    <span className="block text-xs text-slate-500 mt-1">
                      店長メモ指定（計算値40）
                    </span>
                  </td>
                  <td className="py-4 px-3 text-sm text-slate-700">
                    <strong className="text-blue-900">おにぎり冷蔵段A（上限75）</strong>
                    <br />
                    米飯ベンダーα（締切 16:00）
                  </td>
                  <td className="py-4 px-4 font-extrabold text-amber-900">
                    上限50個超 ＋ 棚75個上限超過（60+19=79）
                    <span className="block text-sm font-bold text-slate-700 mt-0.5">
                      → 棚に収まる推奨 56個 で店長承認待ちへ
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-4 px-4">
                    <div className="text-base font-extrabold text-slate-900">
                      梅おにぎり
                    </div>
                    <code className="text-xs font-semibold text-slate-500">
                      ONG-UME
                    </code>
                  </td>
                  <td className="py-4 px-3 text-center font-extrabold text-slate-900">
                    25.4個
                    <span className="block text-xs font-normal text-slate-500">
                      7日平均 15.88
                    </span>
                  </td>
                  <td className="py-4 px-3 text-center font-mono font-extrabold text-slate-800">
                    21〜30個
                  </td>
                  <td className="py-4 px-3 text-center">
                    <span className="inline-block rounded-lg bg-amber-100 px-3 py-1 font-extrabold text-amber-900">
                      19個
                    </span>
                    <span className="block text-xs text-slate-500 mt-1">
                      在庫10多め・計算値19
                    </span>
                  </td>
                  <td className="py-4 px-3 text-sm text-slate-700">
                    <strong className="text-blue-900">おにぎり冷蔵段A（上限75）</strong>
                    <br />
                    米飯ベンダーα（締切 16:00）
                  </td>
                  <td className="py-4 px-4 font-extrabold text-amber-900">
                    下限21個を下回るため自動確定不可
                    <span className="block text-sm font-bold text-slate-700 mt-0.5">
                      → 勝手に21個へ変えず、19個のまま承認依頼
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-4 px-4">
                    <div className="text-base font-extrabold text-slate-900">
                      たまごサンド
                    </div>
                    <code className="text-xs font-semibold text-slate-500">
                      SND-EGG
                    </code>
                  </td>
                  <td className="py-4 px-3 text-center font-extrabold text-slate-900">
                    16.0個
                    <span className="block text-xs font-normal text-slate-500">
                      7日平均 10.0
                    </span>
                  </td>
                  <td className="py-4 px-3 text-center font-mono font-extrabold text-slate-800">
                    13〜19個
                  </td>
                  <td className="py-4 px-3 text-center">
                    <span className="inline-block rounded-lg bg-emerald-100 px-3 py-1 font-extrabold text-emerald-900">
                      16個
                    </span>
                    <span className="block text-xs text-slate-500 mt-1">
                      在庫3・計算値16
                    </span>
                  </td>
                  <td className="py-4 px-3 text-sm text-slate-700">
                    サンド冷蔵段B（上限40）
                    <br />
                    <strong className="text-blue-900">デリカベンダーβ（締切 15:00）</strong>
                  </td>
                  <td className="py-4 px-4 font-extrabold text-emerald-800">
                    14:00なら範囲内・締切前
                    <span className="block text-sm font-bold text-slate-700 mt-0.5">
                      → AIが自動確定してOK（※15:15は締切超過で停止）
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 棚容量の超過＋関連で解く正解ポイント */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-5 space-y-2">
              <div className="flex items-center gap-2 text-base font-extrabold text-rose-900">
                <Layers className="h-5 w-5 text-rose-600" />
                見落としやすい「2商品の合計」制約（棚容量の超過）
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-rose-950">
                鮭おにぎり <strong>60個</strong> と 梅おにぎり <strong>19個</strong> は、どちらも同じ「おにぎり冷蔵段A」に並びます。
                合計すると <strong className="underline decoration-2">79個</strong> になり、棚の上限 <strong>75個を4個超過</strong> します。
              </p>
            </div>

            <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5 space-y-2">
              <div className="flex items-center gap-2 text-base font-extrabold text-emerald-950">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                最終的な「完全な正解」
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-emerald-950">
                ① <strong className="inline-flex items-center gap-1"><GitBranch className="h-4 w-4 inline" />商品 → 棚</strong> の関連から「メモ60＋梅19＝79個（+4超過）」を検知し、<strong>鮭56個（推奨・店長承認待ち）</strong>として起票する。
                <br />
                ② 梅は勝手に21個へ変えず<strong>19個（店長承認待ち）</strong>のまま起票し、合計75個で棚上限内に収める（未取消残存0件）。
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
