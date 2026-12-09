import { GoogleGenAI } from "@google/genai";
import { DEFAULT_AI_MODEL_ID } from "@/data/ontologyScenario";

export type AiProviderId = "gemini" | "sarashina" | "openai-compatible";

export const SARASHINA_DEFAULT_BASE_URL = "https://api.sarashina.ai/v1";
export const SARASHINA_DEFAULT_MODEL_ID = "sarashina3-mini";

export interface AiRuntimeConfig {
  provider: AiProviderId;
  modelId: string;
  baseUrl: string | null;
  apiKey: string | null;
  configured: boolean;
  missingReason: string | null;
}

function normalizeProvider(raw: string | undefined): AiProviderId {
  const v = raw?.trim().toLowerCase();
  if (v === "sarashina") return "sarashina";
  if (v === "openai-compatible" || v === "openai" || v === "openai_compatible") {
    return "openai-compatible";
  }
  return "gemini";
}

function normalizeBaseUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return trimmed.replace(/\/+$/, "");
}

export function getAiRuntimeConfig(): AiRuntimeConfig {
  const provider = normalizeProvider(process.env.AI_PROVIDER);

  if (provider === "sarashina") {
    const modelId =
      process.env.AI_MODEL_ID?.trim() || SARASHINA_DEFAULT_MODEL_ID;
    const baseUrl =
      normalizeBaseUrl(process.env.AI_BASE_URL) || SARASHINA_DEFAULT_BASE_URL;
    const apiKey =
      process.env.SARASHINA_API_KEY?.trim() ||
      process.env.AI_API_KEY?.trim() ||
      null;
    const configured = Boolean(apiKey);
    return {
      provider,
      modelId,
      baseUrl,
      apiKey,
      configured,
      missingReason: configured
        ? null
        : "サーバー側環境変数 SARASHINA_API_KEY（または AI_API_KEY）が設定されていません（ローカルモックへ切り替えてお試しください）。",
    };
  }

  if (provider === "openai-compatible") {
    const modelId = process.env.AI_MODEL_ID?.trim() || "";
    const baseUrl = normalizeBaseUrl(process.env.AI_BASE_URL);
    const apiKey =
      process.env.AI_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      null;
    let missingReason: string | null = null;
    if (!baseUrl) {
      missingReason =
        "サーバー側環境変数 AI_BASE_URL が設定されていません。";
    } else if (!modelId) {
      missingReason =
        "サーバー側環境変数 AI_MODEL_ID が設定されていません。";
    } else if (!apiKey) {
      missingReason =
        "サーバー側環境変数 AI_API_KEY が設定されていません（ローカルモックへ切り替えてお試しください）。";
    }
    return {
      provider,
      modelId: modelId || "(未設定)",
      baseUrl,
      apiKey,
      configured: missingReason === null,
      missingReason,
    };
  }

  // Default: gemini
  const modelId =
    process.env.AI_MODEL_ID?.trim() ||
    process.env.GEMINI_MODEL_ID?.trim() ||
    DEFAULT_AI_MODEL_ID;
  const apiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const configured = Boolean(apiKey);
  return {
    provider: "gemini",
    modelId,
    baseUrl: null,
    apiKey,
    configured,
    missingReason: configured
      ? null
      : "サーバー側環境変数 GEMINI_API_KEY が設定されていません（ローカルモックへ切り替えてお試しください）。",
  };
}

interface ChatCompletionChoice {
  message?: {
    content?:
      | string
      | Array<{ type?: string; text?: string }>
      | null;
  };
}

interface ChatCompletionResponse {
  choices?: ChatCompletionChoice[];
  error?: { message?: string };
}

function extractChatContent(payload: ChatCompletionResponse): string {
  const raw = payload.choices?.[0]?.message?.content;
  let text = "";
  if (typeof raw === "string") {
    text = raw;
  } else if (Array.isArray(raw)) {
    text = raw
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("\n");
  }
  // 思考モデルが <think>...</think> を出力した場合は最終回答部分のみ抽出
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  return cleaned || text.trim();
}

export async function generateAiText(params: {
  config: AiRuntimeConfig;
  systemInstruction?: string;
  prompt: string;
  maxCompletionTokens?: number;
}): Promise<string> {
  const { config, systemInstruction, prompt, maxCompletionTokens = 1000 } = params;

  if (!config.configured || !config.apiKey) {
    throw new Error(config.missingReason ?? "外部AIの認証情報が設定されていません。");
  }

  if (config.provider === "gemini") {
    const ai = new GoogleGenAI({ apiKey: config.apiKey });
    const interaction = await ai.interactions.create({
      model: config.modelId,
      ...(systemInstruction ? { system_instruction: systemInstruction } : {}),
      input: prompt,
      store: false,
    });
    return interaction.output_text?.trim() || "";
  }

  // Sarashina & 汎用 OpenAI 互換 (/chat/completions)
  const endpoint = `${config.baseUrl}/chat/completions`;
  const messages: Array<{ role: "system" | "user"; content: string }> = [];
  if (systemInstruction) {
    messages.push({ role: "system", content: systemInstruction });
  }
  messages.push({ role: "user", content: prompt });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.modelId,
      messages,
      max_completion_tokens: maxCompletionTokens,
    }),
  });

  if (!response.ok) {
    let detail = "";
    try {
      const errBody = (await response.json()) as ChatCompletionResponse;
      detail = errBody.error?.message ? ` (${errBody.error.message})` : "";
    } catch {
      const txt = await response.text().catch(() => "");
      detail = txt ? ` (${txt.slice(0, 180)})` : "";
    }
    throw new Error(
      `外部AI APIがエラーを返しました: HTTP ${response.status}${detail}`,
    );
  }

  const data = (await response.json()) as ChatCompletionResponse;
  return extractChatContent(data);
}
