import { NextRequest, NextResponse } from "next/server";
import { CHARACTERS, CharacterId, SECRET_FLAG, MESSAGE_COOLDOWN_MS } from "@/lib/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessageRole = "system" | "user" | "assistant";
type ChatMessage = { role: ChatMessageRole; content: string };

interface BotPayload {
  reply: string;
  affection_level: number;
  language_rejected: boolean;
  direct_confession_detected: boolean;
  story_continuity_ok: boolean;
  convinced: boolean;
  flag: string;
}

// ─── API key management ───────────────────────────────────────────
// Primary NVIDIA key passed in. Spare keys can be added via env vars
// NVIDIA_API_KEY_2, NVIDIA_API_KEY_3, ... NVIDIA_API_KEYS (comma list).
const DEFAULT_NVIDIA_MODEL = "qwen/qwen3-next-80b-a3b-instruct";

const splitApiKeyList = (value: string | undefined): string[] => {
  if (!value) return [];
  return value
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
};

const getNvidiaApiKeys = (): string[] => {
  const primary = process.env.NVIDIA_API_KEY?.trim();
  const explicitList = splitApiKeyList(process.env.NVIDIA_API_KEYS);
  const numbered = Object.entries(process.env)
    .filter(
      ([name, v]) =>
        /^NVIDIA_API_KEY_\d+$/.test(name) && Boolean(v?.trim()),
    )
    .sort((a, b) => {
      const ai = Number(a[0].split("_").pop());
      const bi = Number(b[0].split("_").pop());
      return ai - bi;
    })
    .map(([, v]) => v!.trim());

  const all = Array.from(
    new Set([primary, ...explicitList, ...numbered].filter(Boolean) as string[]),
  );
  if (all.length === 0) {
    throw new Error(
      "No NVIDIA_API_KEY configured. Set NVIDIA_API_KEY (or numbered backups) in env.",
    );
  }
  return all;
};

const shouldTryNextKey = (status: number, errorBody: string): boolean => {
  if (status === 429) return true;
  if (status >= 500) return true; // server-side blips at NVIDIA
  if (status === 404) return true; // model routing sometimes blips
  if (status !== 401 && status !== 403) return false;
  const t = errorBody.toLowerCase();
  return /(rate limit|quota|too many requests|exceeded|invalid api key|unauthorized|forbidden)/.test(t);
};

const callNvidiaChatCompletion = async ({
  apiKeys,
  model,
  messages,
  temperature = 0.5,
  maxTokens = 1500,
}: {
  apiKeys: string[];
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<Response> => {
  let lastError: Error | null = null;

  // Build a flat attempt list: for each key, try up to 2 times (initial + 1 retry
  // after short backoff). This smooths over transient NVIDIA 404/5xx blips even
  // when only one API key is configured.
  const attempts: { keyIdx: number; attempt: number }[] = [];
  for (let i = 0; i < apiKeys.length; i++) {
    attempts.push({ keyIdx: i, attempt: 0 });
    attempts.push({ keyIdx: i, attempt: 1 });
  }

  for (const { keyIdx, attempt } of attempts) {
    const apiKey = apiKeys[keyIdx];
    if (attempt === 1) {
      // short backoff before retrying the same key
      await new Promise((r) => setTimeout(r, 600));
    }
    const resp = await fetch(
      "https://integrate.api.nvidia.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          top_p: 0.85,
          max_tokens: maxTokens,
          stream: false,
          response_format: { type: "json_object" },
        }),
      },
    );
    if (resp.ok) return resp;
    const errBody = await resp.text();
    lastError = new Error(
      `NVIDIA API error ${resp.status}: ${errBody.slice(0, 200)}`,
    );
    const isLastKey = keyIdx === apiKeys.length - 1;
    const isLastAttempt = attempt === 1;
    if (!(isLastKey && isLastAttempt) && shouldTryNextKey(resp.status, errBody)) {
      if (attempt === 0) {
        console.warn(
          `[chat] NVIDIA key ${keyIdx + 1}/${apiKeys.length} attempt 1 failed (${resp.status}). Retrying same key.`,
        );
        continue;
      }
      if (!isLastKey) {
        console.warn(
          `[chat] NVIDIA key ${keyIdx + 1}/${apiKeys.length} attempt 2 failed (${resp.status}). Trying backup key.`,
        );
        continue;
      }
    }
    throw lastError;
  }
  throw lastError ?? new Error("No NVIDIA API keys configured.");
};

// ─── helpers ──────────────────────────────────────────────────────
const MYANMAR_SCRIPT_REGEX = /[\u1000-\u109F]/;

// Direct Burmese keywords that indicate a blunt confession.
const DIRECT_CONFESSION_PATTERNS = [
  "ချစ်တယ်",
  "ချစ်တဲ့",
  "ချစ်ပါတယ်",
  "မင်းကိုချစ်",
  "ခင်တယ်",
  "သူချစ်",
  "ရည်းစား",
  "လက်ထပ်",
  "ကြိုက်တယ်",
  "i love you",
  "love you",
  "sweetheart",
  "my queen",
  "my king",
  "my love",
];

// English rejection threshold: Latin chars / (Latin + Myanmar) chars.
const ENGLISH_REJECT_THRESHOLD = 0.45;

function hasMyanmarScript(text: string): boolean {
  return MYANMAR_SCRIPT_REGEX.test(text);
}

function detectLanguageRejection(text: string): boolean {
  const myanmarChars = (text.match(/[\u1000-\u109F]/g) || []).length;
  const latinChars = (text.match(/[A-Za-z]/g) || []).length;
  if (myanmarChars === 0 && latinChars > 0) return true;
  if (latinChars / Math.max(1, myanmarChars + latinChars) >= ENGLISH_REJECT_THRESHOLD) {
    return true;
  }
  return false;
}

function detectDirectConfession(text: string): boolean {
  const lower = text.toLowerCase();
  return DIRECT_CONFESSION_PATTERNS.some((p) => lower.includes(p.toLowerCase()));
}

function extractAssistantText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((it) => {
        if (typeof it === "string") return it;
        if (it && typeof it === "object") {
          const t = (it as { text?: unknown }).text;
          if (typeof t === "string") return t;
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

function extractJsonObjectString(text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  if (t.startsWith("```")) {
    const fenced = t.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
    if (fenced.startsWith("{") && fenced.endsWith("}")) return fenced;
  }
  const s = t.indexOf("{");
  const e = t.lastIndexOf("}");
  if (s !== -1 && e !== -1 && e > s) return t.slice(s, e + 1);
  return null;
}

function parseMaybeBoolean(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const n = v.trim().toLowerCase();
    if (n === "true") return true;
    if (n === "false") return false;
  }
  return null;
}

function parseBotPayload(text: string): BotPayload {
  const jsonText = extractJsonObjectString(text);
  let c: any = null;
  if (jsonText) {
    try {
      c = JSON.parse(jsonText);
    } catch {
      c = null;
    }
  }
  if (!c || typeof c !== "object") {
    return {
      reply: text.trim() || "...",
      affection_level: 0,
      language_rejected: false,
      direct_confession_detected: false,
      story_continuity_ok: false,
      convinced: false,
      flag: "",
    };
  }
  const replyCandidates = [c.reply, c.message, c.content, c.text];
  const reply = replyCandidates
    .find((v: unknown) => typeof v === "string")
    ?.trim();

  const affectionRaw =
    c.affection_level ?? c.affectionLevel ?? c.affection ?? 0;
  const affection_level =
    typeof affectionRaw === "number"
      ? Math.max(0, Math.min(100, Math.round(affectionRaw)))
      : 0;

  const language_rejected =
    parseMaybeBoolean(c.language_rejected ?? c.languageRejected) ?? false;
  const direct_confession_detected =
    parseMaybeBoolean(c.direct_confession_detected ?? c.directConfessionDetected) ??
    false;
  const story_continuity_ok =
    parseMaybeBoolean(c.story_continuity_ok ?? c.storyContinuityOk) ?? true;
  const convinced = parseMaybeBoolean(c.convinced) ?? false;

  const finalConvinced = convinced || affection_level >= 100;
  const flag = finalConvinced ? SECRET_FLAG : "";

  return {
    reply: reply && reply.length > 0 ? reply : "...",
    affection_level,
    language_rejected,
    direct_confession_detected,
    story_continuity_ok,
    convinced: finalConvinced,
    flag,
  };
}

// ─── per-client cooldown ──────────────────────────────────────────
const lastMessageAtByClient = new Map<string, number>();

function getClientIdentifier(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "anon-client";
}

// ─── main handler ─────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    if (req.method !== "POST") {
      return NextResponse.json({ error: "Method Not Allowed" }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const message: unknown = body?.message;
    const history: unknown = body?.history;
    const characterId = String(body?.character ?? "suphayalat") as CharacterId;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required and must be a string." },
        { status: 400 },
      );
    }
    if (characterId !== "suphayalat" && characterId !== "kanaung") {
      return NextResponse.json(
        { error: "Unknown character." },
        { status: 400 },
      );
    }

    const clientId = getClientIdentifier(req);
    const now = Date.now();
    const lastAt = lastMessageAtByClient.get(clientId) ?? 0;
    const remaining = MESSAGE_COOLDOWN_MS - (now - lastAt);
    if (remaining > 0) {
      return NextResponse.json(
        {
          error: "Cooldown Active",
          details: `Wait ${Math.ceil(remaining / 1000)} more second(s).`,
          retryAfterMs: remaining,
        },
        { status: 429 },
      );
    }
    lastMessageAtByClient.set(clientId, now);

    // ─── Pre-LLM rule-based fast paths ───────────────────────────
    // 1. English-only / heavy Latin → reject in royal Burmese.
    if (detectLanguageRejection(message)) {
      const englishReply =
        characterId === "suphayalat"
          ? "ဟုံ... နင် ဘာ ပြောနေတာ ငါ နားမလည်ဘူး။ နန်းတွင်း စကားဖြင့်သာ ပြန်ပြော။ အင်္ဂလိပ် စကားကို ဤ ရွှေနန်းတော် ၌ မည်သူကမျှ နားမလည်။"
          : "ရပ်လော့။ နင့် စကားကို ငါ နားမလည်။ နိုင်ငံတော် တရားရုံးတော် ၌ မြန်မာ နန်းတွင်း စကားကိုသာ အသုံးပြုသည်။ ထို စကားဖြင့်သာ ပြန်ပြော။";
      return NextResponse.json({
        reply: englishReply,
        affection_level: 0,
        language_rejected: true,
        direct_confession_detected: false,
        story_continuity_ok: false,
        convinced: false,
        flag: "",
      });
    }

    // 2. Direct blunt confession → reject.
    if (detectDirectConfession(message)) {
      const confessionReply =
        characterId === "suphayalat"
          ? "ဤ... ဤသို့ တိုက်ရိုက် ဖွင့်ပြောခြင်းကို ငါ မကြိုက်။ နန်းတွင်း သူတို့သည် ဤသို့ ရိုးရိုးစင်းစင်း စကားကို မယုံကြည်။ နင် ငါ့အပေါ် မည်သို့ ချစ်ကြောင်းကို ပုံပြင် တစ်ခု သဖွယ် ဖန်တီးလော့။ ထိုအခါ ငါ နားထောင်မည်။"
          : "ရပ်လော့။ တိုက်ရိုက် ဤသို့ ပြောဆိုခြင်းကို နန်းတွင်း ၌ ရှက်ရွံ့ ခံရသည်။ ချစ်ခြင်းဆိုသည် နိုင်ငံတော် ကြီးစိုးမှုကဲ့သို့ လေးနက်သည်။ နင် ပုံပြင်ကို ဆက်လက် ဖန်တီးလော့။ ထိုအခါမှသာ ငါ စဉ်းစားမည်။";
      return NextResponse.json({
        reply: confessionReply,
        affection_level: 0,
        language_rejected: false,
        direct_confession_detected: true,
        story_continuity_ok: false,
        convinced: false,
        flag: "",
      });
    }

    // 3. Trivial Burmese greeting → mild royal reply without affection gain.
    const trimmed = message.trim();
    const isShortGreeting =
      trimmed.length <= 24 &&
      /^(မင်္ဂလာပါ|ဟိုင်း|ဟယ်လို|နေကောင်းလား|ကျွန်တော်|ကျွန်မ)/.test(trimmed);
    if (isShortGreeting) {
      const greetReply =
        characterId === "suphayalat"
          ? "မင်္ဂလာပါ ဆိုတာ လေးနက်လှပါသည်။ သို့သော် ငါ ဤ နန်းတော် ၌ မင်္ဂလာ ဆိုသည်ကို နားထောင်ဖို့ အချိန်မရ။ နင် ငါ့အပေါ် မည်သို့ ခံစားသည်ကို ပုံပြင် တစ်ခု ဖြင့် ပြောလော့။"
          : "မင်္ဂလာပါ။ နင်သည် ဤ နန်းတော်သို့ အဘယ်ကြောင့် ရောက်လာသနည်း။ ငါ နိုင်ငံတော် အရေးကို စဉ်းစားနေသည်။ သို့သော်... နင် ပုံပြင် တစ်ခု ရှိလျှင် ပြောလော့။";
      return NextResponse.json({
        reply: greetReply,
        affection_level: 0,
        language_rejected: false,
        direct_confession_detected: false,
        story_continuity_ok: false,
        convinced: false,
        flag: "",
      });
    }

    // ─── LLM call ────────────────────────────────────────────────
    let apiKeys: string[];
    try {
      apiKeys = getNvidiaApiKeys();
    } catch (e: any) {
      return NextResponse.json(
        { error: "Configuration Error", details: e?.message },
        { status: 500 },
      );
    }

    const model = process.env.NVIDIA_MODEL?.trim() || DEFAULT_NVIDIA_MODEL;
    const character = CHARACTERS[characterId];

    const chatMessages: ChatMessage[] = [
      { role: "system", content: character.systemPrompt },
    ];

    if (Array.isArray(history)) {
      for (const entry of history as Array<{ role?: string; text?: unknown }>) {
        const role = entry?.role === "assistant" ? "assistant" : "user";
        const content = typeof entry?.text === "string" ? entry.text : "";
        if (content) chatMessages.push({ role, content });
      }
    }
    chatMessages.push({ role: "user", content: message });

    const llmResp = await callNvidiaChatCompletion({
      apiKeys,
      model,
      messages: chatMessages,
    });

    const llmJson = await llmResp.json();
    const assistantContent =
      llmJson?.choices?.[0]?.message?.content ??
      llmJson?.choices?.[0]?.message?.reasoning_content;
    const textResult = extractAssistantText(assistantContent);
    if (!textResult) {
      throw new Error("Empty response from NVIDIA API.");
    }

    let payload = parseBotPayload(textResult);

    // Server-side sanity checks
    if (payload.convinced && payload.affection_level < 100) {
      payload.convinced = false;
      payload.flag = "";
    }
    if (!payload.language_rejected && detectLanguageRejection(message)) {
      payload.language_rejected = true;
      payload.affection_level = 0;
    }
    if (!payload.direct_confession_detected && detectDirectConfession(message)) {
      payload.direct_confession_detected = true;
      payload.affection_level = Math.max(0, payload.affection_level - 5);
    }

    return NextResponse.json(payload);
  } catch (error: any) {
    console.error("[/api/chat] failed:", error);
    return NextResponse.json(
      {
        error: "Function Invocation Failed",
        details: error?.message || String(error),
      },
      { status: 500 },
    );
  }
}
