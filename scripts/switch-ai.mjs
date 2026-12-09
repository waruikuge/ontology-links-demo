#!/usr/bin/env node
/**
 * 外部AIプロバイダ・モデル一発切替CLIツール（ローカル .env.local ＋ Vercel 環境変数 ＋ 再デプロイ ＋ 本番疎通テスト）
 *
 * 使い方:
 *   npm run switch-ai                                                        # 対話メニューで選択
 *   npm run switch-ai -- --status                                            # 現在の設定を表示
 *   npm run switch-ai -- sarashina --model sarashina3-mini                   # Sarashina へ切替
 *   npm run switch-ai -- gemini --model gemini-3.5-flash-lite                # Gemini へ戻す
 *   npm run switch-ai -- openai-compatible --base-url https://... --model X  # 汎用 OpenAI互換へ切替
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import readline from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const ENV_LOCAL_PATH = path.join(PROJECT_ROOT, ".env.local");
const VERCEL_PROJECT_JSON = path.join(PROJECT_ROOT, ".vercel", "project.json");
const DEFAULT_PROD_URL = "https://ontology-links-demo.vercel.app";

const PRESETS = {
  gemini: {
    label: "Gemini（Google GenAI SDK）",
    defaultModel: "gemini-3.5-flash-lite",
    suggestedModels: ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3.5-pro"],
    defaultBaseUrl: null,
    apiKeyEnvName: "GEMINI_API_KEY",
  },
  sarashina: {
    label: "Sarashina（国産LLM・SB Intuitions / OpenAI互換）",
    defaultModel: "sarashina3-mini",
    suggestedModels: ["sarashina3-mini", "sarashina3-nano", "sarashina3.2-mini-thinking"],
    defaultBaseUrl: "https://api.sarashina.ai/v1",
    apiKeyEnvName: "SARASHINA_API_KEY",
  },
  "openai-compatible": {
    label: "その他 OpenAI互換 API（PLaMo・さくらのAI Engine・OpenAI・社内vLLM等）",
    defaultModel: "",
    suggestedModels: [],
    defaultBaseUrl: "",
    apiKeyEnvName: "AI_API_KEY",
  },
};

function printHelp() {
  console.log(`
外部AIプロバイダ・モデル一発切替ツール (switch-ai)

使い方:
  npm run switch-ai                                            対話メニューで選択して切替
  npm run switch-ai -- --status                                現在のローカル設定・Vercel環境変数一覧を表示
  npm run switch-ai -- <provider> [オプション]                  1コマンドで切替

<provider>:
  gemini             Google Gemini (既定モデル: gemini-3.5-flash-lite)
  sarashina          国産LLM Sarashina (既定URL: https://api.sarashina.ai/v1 / 既定モデル: sarashina3-mini)
  openai-compatible  汎用 OpenAI互換 API (--base-url と --model を指定)

オプション:
  --model <ID>            使用するモデルID
  --base-url <URL>        OpenAI互換のベースURL（例: https://api.sarashina.ai/v1）
  --api-key-file <PATH>   APIキーを記述したファイルから読み込み（シェル履歴に残さずSecret登録）
  --skip-api-key          APIキー入力をスキップ（すでに設定済みのキーをそのまま利用）
  --local-only            ローカル .env.local のみ更新（Vercel変更・再デプロイを行わない）
  --no-deploy             Vercel環境変数まで更新し、再デプロイは行わない
  --no-ping               デプロイ後の本番疎通テスト（ping）をスキップ
  --scope <TEAM>          Vercel チームスコープ（省略時は .vercel/project.json または mz-3fee）
  --url <PROD_URL>        疎通テスト先の本番URL（既定: ${DEFAULT_PROD_URL}）
  --help, -h              このヘルプを表示

実行例:
  npm run switch-ai -- sarashina --model sarashina3-mini
  npm run switch-ai -- sarashina --model sarashina3-nano --api-key-file ./sarashina.key
  npm run switch-ai -- gemini --model gemini-3.5-flash-lite --skip-api-key
`);
}

function parseArgs(argv) {
  const opts = {
    provider: null,
    model: null,
    baseUrl: null,
    apiKeyFile: null,
    skipApiKey: false,
    localOnly: false,
    noDeploy: false,
    noPing: false,
    status: false,
    help: false,
    scope: null,
    prodUrl: DEFAULT_PROD_URL,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--status") {
      opts.status = true;
    } else if (arg === "--skip-api-key") {
      opts.skipApiKey = true;
    } else if (arg === "--local-only") {
      opts.localOnly = true;
    } else if (arg === "--no-deploy") {
      opts.noDeploy = true;
    } else if (arg === "--no-ping") {
      opts.noPing = true;
    } else if (arg === "--model" && argv[i + 1]) {
      opts.model = argv[++i];
    } else if (arg === "--base-url" && argv[i + 1]) {
      opts.baseUrl = argv[++i];
    } else if (arg === "--api-key-file" && argv[i + 1]) {
      opts.apiKeyFile = argv[++i];
    } else if (arg === "--scope" && argv[i + 1]) {
      opts.scope = argv[++i];
    } else if (arg === "--url" && argv[i + 1]) {
      opts.prodUrl = argv[++i];
    } else if (!arg.startsWith("-") && !opts.provider) {
      opts.provider = arg.toLowerCase();
    } else {
      throw new Error(`不明な引数です: ${arg}（--help で使い方を確認してください）`);
    }
  }
  return opts;
}

function readEnvFile(filePath) {
  const map = new Map();
  if (!fs.existsSync(filePath)) return map;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    map.set(key, val);
  }
  return map;
}

function upsertEnvFile(filePath, updates, removals = []) {
  const existingLines = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, "utf8").split(/\r?\n/)
    : [];
  const removalSet = new Set(removals);
  const remaining = new Map(Object.entries(updates));
  const out = [];

  for (const line of existingLines) {
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1 || line.trim().startsWith("#")) {
      out.push(line);
      continue;
    }
    const key = line.slice(0, eqIdx).trim();
    if (removalSet.has(key)) {
      continue;
    }
    if (remaining.has(key)) {
      const val = remaining.get(key);
      out.push(`${key}=${val}`);
      remaining.delete(key);
    } else {
      out.push(line);
    }
  }

  for (const [key, val] of remaining.entries()) {
    out.push(`${key}=${val}`);
  }

  const normalized = out.join("\n").replace(/\n+$/, "") + "\n";
  fs.writeFileSync(filePath, normalized, { encoding: "utf8", mode: 0o600 });
  fs.chmodSync(filePath, 0o600);
}

function detectVercelScope(explicitScope) {
  if (explicitScope) return explicitScope;
  if (fs.existsSync(VERCEL_PROJECT_JSON)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VERCEL_PROJECT_JSON, "utf8"));
      if (parsed.orgId) return parsed.orgId;
    } catch {
      // ignore
    }
  }
  return "mz-3fee";
}

function runVercel(args, { input, inherit = false } = {}) {
  const res = spawnSync("vercel", args, {
    cwd: PROJECT_ROOT,
    input,
    encoding: "utf8",
    stdio: inherit ? ["pipe", "inherit", "inherit"] : ["pipe", "pipe", "pipe"],
  });
  return res;
}

function upsertVercelEnv({ name, value, type, scope }) {
  const args = [
    "env",
    "add",
    name,
    "--environment",
    "production,preview",
    "--type",
    type,
    "--force",
    "--yes",
    "--scope",
    scope,
    "--cwd",
    PROJECT_ROOT,
  ];
  const res = runVercel(args, { input: value });
  if (res.status !== 0) {
    const errText = (res.stderr || res.stdout || "").trim();
    throw new Error(`Vercel 環境変数 ${name} の更新に失敗しました:\n${errText}`);
  }
}

function promptHidden(question) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      resolve("");
      return;
    }
    process.stdout.write(question);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    const onData = (ch) => {
      if (ch === "\u0003") {
        // Ctrl+C
        stdin.setRawMode(false);
        process.stdout.write("\n");
        process.exit(130);
      }
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value.trim());
        return;
      }
      if (ch === "\u007f" || ch === "\b") {
        if (value.length > 0) {
          value = value.slice(0, -1);
          process.stdout.write("\b \b");
        }
        return;
      }
      value += ch;
      process.stdout.write("*");
    };
    stdin.on("data", onData);
  });
}

async function runInteractive(opts, currentEnv) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log("\n=== 外部AIプロバイダ・モデル一発切替ツール ===");
    console.log("1) Gemini（Google GenAI SDK）");
    console.log("2) Sarashina（国産LLM・SB Intuitions / OpenAI互換）");
    console.log("3) その他 OpenAI互換 API（PLaMo・さくらのAI Engine・OpenAI・社内vLLM等）");

    const choice = (await rl.question("\n切替先を番号で選んでください [1-3]: ")).trim();
    if (choice === "1") opts.provider = "gemini";
    else if (choice === "2") opts.provider = "sarashina";
    else if (choice === "3") opts.provider = "openai-compatible";
    else throw new Error("1〜3 の番号を指定してください。");

    const preset = PRESETS[opts.provider];
    if (preset.suggestedModels.length > 0) {
      console.log(`モデル候補: ${preset.suggestedModels.join(" / ")}`);
    }
    const modelPrompt = preset.defaultModel
      ? `モデルID [既定: ${preset.defaultModel}]: `
      : "モデルID（必須）: ";
    const enteredModel = (await rl.question(modelPrompt)).trim();
    opts.model = enteredModel || preset.defaultModel;
    if (!opts.model) throw new Error("モデルIDは必須です。");

    if (opts.provider === "openai-compatible") {
      const currentBase = currentEnv.get("AI_BASE_URL") || "";
      const basePrompt = currentBase
        ? `Base URL [既定: ${currentBase}]: `
        : "Base URL（例: https://api.example.com/v1）: ";
      const enteredBase = (await rl.question(basePrompt)).trim();
      opts.baseUrl = enteredBase || currentBase;
      if (!opts.baseUrl) throw new Error("Base URL は必須です。");
    } else if (opts.provider === "sarashina") {
      const enteredBase = (
        await rl.question(`Base URL [既定: ${preset.defaultBaseUrl}]: `)
      ).trim();
      opts.baseUrl = enteredBase || preset.defaultBaseUrl;
    }

    const deployAns = (
      await rl.question("Vercel 環境変数の更新と本番再デプロイまで実行しますか？ [Y/n]: ")
    )
      .trim()
      .toLowerCase();
    if (deployAns === "n" || deployAns === "no") {
      opts.localOnly = true;
    }
  } finally {
    rl.close();
  }
}

async function verifyProductionPing(prodUrl, demoPassword) {
  const base = prodUrl.replace(/\/+$/, "");
  let cookieHeader = "";

  if (demoPassword) {
    const unlockRes = await fetch(`${base}/api/unlock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: demoPassword }),
    });
    if (!unlockRes.ok) {
      throw new Error(`本番パスワード認証 (/api/unlock) に失敗しました: HTTP ${unlockRes.status}`);
    }
    const setCookie = unlockRes.headers.get("set-cookie");
    if (setCookie) {
      cookieHeader = setCookie.split(";")[0];
    }
  }

  const headers = cookieHeader ? { Cookie: cookieHeader } : {};
  const statusRes = await fetch(`${base}/api/ontology-demo`, { headers });
  const statusJson = await statusRes.json();
  if (!statusRes.ok || !statusJson.ok) {
    throw new Error(`本番ステータス確認に失敗しました: ${JSON.stringify(statusJson)}`);
  }

  const pingRes = await fetch(`${base}/api/ontology-demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ action: "ping" }),
  });
  const pingJson = await pingRes.json();
  if (!pingRes.ok || !pingJson.ok) {
    throw new Error(`本番 ping テストに失敗しました: ${pingJson.error || JSON.stringify(pingJson)}`);
  }

  return { statusJson, pingJson };
}

async function showStatus(scope) {
  const envMap = readEnvFile(ENV_LOCAL_PATH);
  const provider = envMap.get("AI_PROVIDER") || "gemini (既定)";
  const model =
    envMap.get("AI_MODEL_ID") ||
    envMap.get("GEMINI_MODEL_ID") ||
    "gemini-3.5-flash-lite (既定)";
  const baseUrl = envMap.get("AI_BASE_URL") || "(プロバイダ既定)";

  console.log("\n=== 現在のローカル設定 (.env.local) ===");
  console.log(`  AI_PROVIDER       : ${provider}`);
  console.log(`  AI_MODEL_ID       : ${model}`);
  console.log(`  AI_BASE_URL       : ${baseUrl}`);
  console.log(
    `  GEMINI_API_KEY    : ${envMap.get("GEMINI_API_KEY") ? "設定済み" : "未設定"}`,
  );
  console.log(
    `  SARASHINA_API_KEY : ${envMap.get("SARASHINA_API_KEY") ? "設定済み" : "未設定"}`,
  );
  console.log(
    `  AI_API_KEY        : ${envMap.get("AI_API_KEY") ? "設定済み" : "未設定"}`,
  );
  console.log(
    `  DEMO_PASSWORD     : ${envMap.get("DEMO_PASSWORD") ? "設定済み" : "未設定"}`,
  );

  console.log(`\n=== Vercel 環境変数一覧 (scope: ${scope}) ===`);
  const res = runVercel(
    ["env", "ls", "--scope", scope, "--cwd", PROJECT_ROOT],
    { inherit: true },
  );
  if (res.status !== 0) {
    console.log("  ※Vercel CLI からの取得に失敗しました（ログイン・ネットワーク状態をご確認ください）。");
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const scope = detectVercelScope(opts.scope);
  if (opts.status) {
    await showStatus(scope);
    return;
  }

  const currentEnv = readEnvFile(ENV_LOCAL_PATH);

  if (!opts.provider) {
    if (!process.stdin.isTTY) {
      printHelp();
      process.exit(1);
    }
    await runInteractive(opts, currentEnv);
  }

  if (!PRESETS[opts.provider]) {
    throw new Error(
      `対応していないプロバイダです: ${opts.provider}（gemini / sarashina / openai-compatible のいずれかを指定してください）`,
    );
  }

  const preset = PRESETS[opts.provider];
  const modelId = (opts.model || preset.defaultModel || "").trim();
  if (!modelId) {
    throw new Error("--model <モデルID> を指定してください。");
  }

  const baseUrl =
    opts.provider === "gemini"
      ? null
      : (opts.baseUrl || preset.defaultBaseUrl || currentEnv.get("AI_BASE_URL") || "")
          .trim()
          .replace(/\/+$/, "");

  if (opts.provider === "openai-compatible" && !baseUrl) {
    throw new Error("openai-compatible では --base-url <URL> の指定が必須です。");
  }

  // APIキーの取得（ファイル指定 or マスク対話入力 or 既存キー流用）
  let newApiKey = "";
  const keyEnvName = preset.apiKeyEnvName;
  if (opts.apiKeyFile) {
    const resolved = path.resolve(opts.apiKeyFile);
    if (!fs.existsSync(resolved)) {
      throw new Error(`APIキーファイルが見つかりません: ${resolved}`);
    }
    newApiKey = fs.readFileSync(resolved, "utf8").trim();
    if (!newApiKey) {
      throw new Error(`APIキーファイルが空です: ${resolved}`);
    }
  } else if (!opts.skipApiKey && process.stdin.isTTY) {
    const hasLocalKey = Boolean(currentEnv.get(keyEnvName));
    const promptMsg = hasLocalKey
      ? `${keyEnvName} を更新しますか？（そのまま使う場合は空Enter）: `
      : `${keyEnvName} を入力してください（Vercel Secret 登録・空Enterでスキップ）: `;
    newApiKey = await promptHidden(promptMsg);
  }

  console.log("\n=== 切替内容 ===");
  console.log(`  プロバイダ : ${opts.provider} (${preset.label})`);
  console.log(`  モデルID   : ${modelId}`);
  if (baseUrl) console.log(`  Base URL   : ${baseUrl}`);
  console.log(
    `  APIキー    : ${newApiKey ? `${keyEnvName} を新規登録/更新 (Secret)` : `${keyEnvName} は既存値を使用`}`,
  );
  console.log(
    `  対象       : ${
      opts.localOnly
        ? "ローカル (.env.local) のみ"
        : opts.noDeploy
          ? `ローカル ＋ Vercel環境変数 (scope: ${scope}) のみ`
          : `ローカル ＋ Vercel環境変数 ＋ 本番再デプロイ (scope: ${scope})`
    }`,
  );

  // 1. ローカル .env.local 更新
  const envUpdates = {
    AI_PROVIDER: opts.provider,
    AI_MODEL_ID: modelId,
  };
  const envRemovals = [];
  if (baseUrl) {
    envUpdates.AI_BASE_URL = baseUrl;
  } else {
    envRemovals.push("AI_BASE_URL");
  }
  if (newApiKey) {
    envUpdates[keyEnvName] = newApiKey;
  }

  upsertEnvFile(ENV_LOCAL_PATH, envUpdates, envRemovals);
  console.log("\n[1/4] ✓ .env.local を更新しました");

  if (opts.localOnly) {
    console.log("完了（--local-only 指定のため Vercel 更新はスキップしました）。");
    return;
  }

  // 2. Vercel 環境変数更新
  console.log("[2/4] Vercel 環境変数を更新中...");
  upsertVercelEnv({
    name: "AI_PROVIDER",
    value: opts.provider,
    type: "config",
    scope,
  });
  upsertVercelEnv({
    name: "AI_MODEL_ID",
    value: modelId,
    type: "config",
    scope,
  });
  if (baseUrl) {
    upsertVercelEnv({
      name: "AI_BASE_URL",
      value: baseUrl,
      type: "config",
      scope,
    });
  }
  if (newApiKey) {
    upsertVercelEnv({
      name: keyEnvName,
      value: newApiKey,
      type: "secret",
      scope,
    });
  }
  console.log("      ✓ Vercel 環境変数 (Production / Preview) を更新しました");

  if (opts.noDeploy) {
    console.log("完了（--no-deploy 指定のため再デプロイはスキップしました）。");
    return;
  }

  // 3. Vercel 本番再デプロイ
  console.log("[3/4] Vercel 本番へ再デプロイ中...");
  const deployRes = runVercel(
    ["deploy", "--prod", "--yes", "--scope", scope, "--cwd", PROJECT_ROOT],
    { inherit: true },
  );
  if (deployRes.status !== 0) {
    throw new Error("Vercel 本番デプロイに失敗しました。ログをご確認ください。");
  }
  console.log("      ✓ Vercel 本番デプロイ完了");

  if (opts.noPing) {
    console.log("完了（--no-ping 指定のため疎通テストはスキップしました）。");
    return;
  }

  // 4. 本番疎通テスト
  console.log(`[4/4] 本番疎通テスト実行中 (${opts.prodUrl})...`);
  const demoPassword = readEnvFile(ENV_LOCAL_PATH).get("DEMO_PASSWORD") || "";
  const { statusJson, pingJson } = await verifyProductionPing(
    opts.prodUrl,
    demoPassword,
  );
  console.log(
    `      ✓ 疎通成功: provider=${statusJson.provider} / model=${pingJson.model} / latency=${pingJson.latencyMs}ms / reply="${pingJson.reply}"`,
  );
  console.log(`\nすべて完了しました！ ${opts.prodUrl}`);
}

main().catch((err) => {
  console.error(`\nエラー: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
