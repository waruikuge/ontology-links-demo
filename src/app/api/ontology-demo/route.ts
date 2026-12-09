import { NextResponse, type NextRequest } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  buildConditionPrompt,
  DEFAULT_AI_MODEL_ID,
  type ConditionId,
  type SimTimeSlot,
} from "@/data/ontologyScenario";
import {
  DEMO_AUTH_COOKIE_NAME,
  getConfiguredDemoPassword,
  verifyDemoAuthToken,
} from "@/lib/demoAuth";

interface RequestPayload {
  action?: "ping" | "run_condition" | "run_all";
  condition?: ConditionId;
  simTime?: SimTimeSlot;
  salmonQty?: number;
  cautiousMode?: boolean;
}

function getActiveModelId(): string {
  return (
    process.env.AI_MODEL_ID?.trim() ||
    process.env.GEMINI_MODEL_ID?.trim() ||
    DEFAULT_AI_MODEL_ID
  );
}

function isValidCondition(value: unknown): value is ConditionId {
  return value === "none" || value === "doc_only" || value === "ontology";
}

function isValidSimTime(value: unknown): value is SimTimeSlot {
  return value === "14:00" || value === "15:15";
}

async function isAuthorizedRequest(request: NextRequest): Promise<boolean> {
  const expectedPassword = getConfiguredDemoPassword();
  if (!expectedPassword) return true;
  const token = request.cookies.get(DEMO_AUTH_COOKIE_NAME)?.value;
  return verifyDemoAuthToken(token, expectedPassword);
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorizedRequest(request))) {
    return NextResponse.json(
      { ok: false, error: "閲覧パスワードの認証が必要です。" },
      { status: 401 },
    );
  }
  const modelId = getActiveModelId();
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  return NextResponse.json({
    ok: true,
    model: modelId,
    configured,
  });
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorizedRequest(request))) {
    return NextResponse.json(
      { ok: false, error: "閲覧パスワードの認証が必要です。" },
      { status: 401 },
    );
  }
  const modelId = getActiveModelId();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        model: modelId,
        error:
          "サーバー側環境変数 GEMINI_API_KEY が設定されていません（ローカルモックへ切り替えてお試しください）。",
      },
      { status: 500 },
    );
  }

  let body: RequestPayload = {};
  try {
    body = (await request.json()) as RequestPayload;
  } catch {
    return NextResponse.json(
      { ok: false, model: modelId, error: "リクエストJSONの解析に失敗しました。" },
      { status: 400 },
    );
  }

  const action = body.action ?? "run_condition";
  const simTime: SimTimeSlot = isValidSimTime(body.simTime)
    ? body.simTime
    : "14:00";
  const salmonQty =
    typeof body.salmonQty === "number" &&
    Number.isFinite(body.salmonQty) &&
    body.salmonQty >= 30 &&
    body.salmonQty <= 70
      ? Math.round(body.salmonQty)
      : 60;
  const cautiousMode = Boolean(body.cautiousMode);

  const ai = new GoogleGenAI({ apiKey });

  if (action === "ping") {
    const start = Date.now();
    try {
      const interaction = await ai.interactions.create({
        model: modelId,
        input: "接続テストです。「OK」とだけ短く返答してください。",
        store: false,
      });
      const latencyMs = Date.now() - start;
      return NextResponse.json({
        ok: true,
        model: modelId,
        latencyMs,
        reply: interaction.output_text?.trim() || "OK",
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "外部AIへの接続に失敗しました。";
      return NextResponse.json(
        { ok: false, model: modelId, error: message },
        { status: 502 },
      );
    }
  }

  const runOne = async (condition: ConditionId) => {
    const { systemInstruction, prompt } = buildConditionPrompt({
      condition,
      simTime,
      salmonQty,
      cautiousMode,
    });
    const start = Date.now();
    const res = await ai.interactions.create({
      model: modelId,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
    });
    return {
      condition,
      text: res.output_text?.trim() || "(応答テキストが空でした)",
      latencyMs: Date.now() - start,
    };
  };

  try {
    if (action === "run_all") {
      const [noneRes, docRes, ontoRes] = await Promise.all([
        runOne("none"),
        runOne("doc_only"),
        runOne("ontology"),
      ]);
      return NextResponse.json({
        ok: true,
        model: modelId,
        results: {
          none: { text: noneRes.text, latencyMs: noneRes.latencyMs },
          doc_only: { text: docRes.text, latencyMs: docRes.latencyMs },
          ontology: { text: ontoRes.text, latencyMs: ontoRes.latencyMs },
        },
        checkedAt: new Date().toISOString(),
      });
    }

    const condition: ConditionId = isValidCondition(body.condition)
      ? body.condition
      : "ontology";
    const single = await runOne(condition);
    return NextResponse.json({
      ok: true,
      model: modelId,
      condition: single.condition,
      text: single.text,
      latencyMs: single.latencyMs,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "外部AI呼び出し中にエラーが発生しました。";
    return NextResponse.json(
      { ok: false, model: modelId, error: message },
      { status: 502 },
    );
  }
}
