# オントロジー体験デモ（オブジェクト × 関連 × 実行統制）

コンビニ1店舗の明日分発注業務を題材に、**オブジェクト指向のオントロジー（属性・アクション・権限のカプセル化と関連リンク探索）**がAIエージェントの業務完遂をどう変えるか体験できるインタラクティブデモです。

## 主な構成

1. **Act 0：導入**：飲食店の無断キャンセル対応（AIエージェント同士のツール実行比較）、DWH / RAG・ルール文書プロンプト投入 / オントロジー＋実行統制ハーネスの3軸比較
2. **前提スライド（コンビニ発注ストーリー）**：舞台・登場人物・任務・考えるべき制約・店舗環境（AIエージェント・発注システム・4つのデータ）
3. **Act 1：構造ラボ**：対話型SVG関係グラフとパラメータ連動（関連ON/OFF・権限ON/OFF・時刻・操作者・在庫数・発注数・需要倍率）
4. **Act 2：3条件同時比較（メイン実験）**：`裸のプロンプト` vs `文書注入（RAG／ルール文書プロンプト投入）` vs `オントロジーあり` のステップ再生、関連制約の事前検知トレース、比較項目対照表、外部AI実接続 ⇄ ローカルモック切替、店長承認体験
5. **Act 3：まとめ**：反復検証データと限界、ER図＋API／テキスト注入との違い、オブジェクト指向オントロジー設計指針

## ローカル起動

```bash
npm install
npm run dev
```

`.env.local` に `GEMINI_API_KEY` を設定すると外部AIに接続して動作します（接続プロバイダは `AI_PROVIDER`=`gemini` / `sarashina` / `openai-compatible`、モデルは `AI_MODEL_ID` で変更可能、未設定時は `gemini-3.5-flash-lite`）。未設定でもヘッダーから「ダミー（ローカルモック）」へ切り替えて全機能を体験できます。

## 外部AIモデル・プロバイダの一発切替（Vercel設定・再デプロイ込み）

```bash
# 現在の設定を確認
npm run switch-ai -- --status

# 対話メニューで選択して切替
npm run switch-ai

# 国産LLM Sarashina へ一発切替（.env.local更新 → Vercel環境変数登録 → 本番再デプロイ → 疎通テスト）
npm run switch-ai -- sarashina --model sarashina3-mini

# Gemini へ一発で戻す
npm run switch-ai -- gemini --model gemini-3.5-flash-lite --skip-api-key
```

`DEMO_PASSWORD` を設定すると、閲覧前にパスワード入力画面（`/unlock`）と API 認証保護が有効になります。また、検索エンジン回避のため全ページに `noindex, nofollow` メタタグおよび `X-Robots-Tag` ヘッダーを付与しています。
