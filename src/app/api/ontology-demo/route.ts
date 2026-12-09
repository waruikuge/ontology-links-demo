import { NextResponse, type NextRequest } from "next/server";
import {
  buildConditionPrompt,
  type ConditionId,
  type SimTimeSlot,
} from "@/data/ontologyScenario";
import {
  DEMO_AUTH_COOKIE_NAME,
  getConfiguredDemoPassword,
  verifyDemoAuthToken,
} from "@/lib/demoAuth";
import { generateAiText, getAiRuntimeConfig } from "@/lib/aiProvider";

interface RequestPayload {
  action?: "ping" | "run_condition" | "run_all";
  condition?: ConditionId;
  simTime?: SimTimeSlot;
  salmonQty?: number;
  cautiousMode?: boolean;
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
  const config = getAiRuntimeConfig();
  return NextResponse.json({
    ok: true,
    provider: config.provider,
    model: config.modelId,
    configured: config.configured,
  });
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorizedRequest(request))) {
    return NextResponse.json(
      { ok: false, error: "閲覧パスワードの認証が必要です。" },
      { status: 401 },
    );
  }

  const config = getAiRuntimeConfig();
  if (!config.configured) {
    return NextResponse.json(
      {
        ok: false,
        provider: config.provider,
        model: config.modelId,
        error:
          config.missingReason ??
          "外部AIの環境変数が設定されていません（ローカルモックへ切り替えてお試しください）。",
      },
      { status: 500 },
    );
  }

  let body: RequestPayload = {};
  try {
    body = (await request.json()) as RequestPayload;
  } catch {
    return NextResponse.json(
      {
        ok: false,
        provider: config.provider,
        model: config.modelId,
        error: "リクエストJSONの解析に失敗しました。",
      },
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

  if (action === "ping") {
    const start = Date.now();
    try {
      const reply = await generateAiText({
        config,
        prompt: "接続テストです。「OK」とだけ短く返答してください。",
        maxCompletionTokens: 32,
      });
      const latencyMs = Date.now() - start;
      return NextResponse.json({
        ok: true,
        provider: config.provider,
        model: config.modelId,
        latencyMs,
        reply: reply || "OK",
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "外部AIへの接続に失敗しました。";
      return NextResponse.json(
        {
          ok: false,
          provider: config.provider,
          model: config.modelId,
          error: message,
        },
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
    const text = await generateAiText({
      config,
      systemInstruction,
      prompt,
      maxCompletionTokens: 900,
    });
    const latencyMs = Date.now() - start;
    return {
      condition,
      text: text || "（応答が空でした）",
      latencyMs,
    };
  };

  if (action === "run_all") {
    try {
      const [noneRes, docRes, ontRes] = await Promise.all([
        runOne("none"),
        runOne("doc_only"),
        runOne("ontology"),
      ]);
      return NextResponse.json({
        ok: true,
        provider: config.provider,
        model: config.modelId,
        results: {
          none: noneRes,
          doc_only: docRes,
          ontology: ontRes,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "AI実行中にエラーが発生しました。";
      return NextResponse.json(
        {
          ok: false,
          provider: config.provider,
          model: config.modelId,
          error: message,
        },
        { status: 502 },
      );
    }
  }

  if (!isValidCondition(body.condition)) {
    return NextResponse.json(
      {
        ok: false,
        provider: config.provider,
        model: config.modelId,
        error: "有効な条件ID（none / doc_only / ontology）を指定してください。",
      },
      { status: 400 },
    );
  }

  try {
    const result = await runOne(body.condition);
    return NextResponse.json({
      ok: true,
      provider: config.provider,
      model: config.modelId,
      result,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "AI実行中にエラーが発生しました。";
    return NextResponse.json(
      {
        ok: false,
        provider: config.provider,
        model: config.modelId,
        error: message,
      },
      { status: 502 },
    );
  }
}
