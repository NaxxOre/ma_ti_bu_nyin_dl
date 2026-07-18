"use client";

import {
  useEffect,
  useRef,
  useState,
  FormEvent,
  KeyboardEvent,
  ClipboardEvent,
  DragEvent,
} from "react";
import {
  Send,
  RefreshCw,
  Trophy,
  Copy,
  Check,
  Heart,
  ChevronLeft,
  XCircle,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";
import Image from "next/image";
import {
  CHARACTERS,
  CharacterId,
  MAX_INPUT_CHARS,
  MESSAGE_COOLDOWN_SECONDS,
} from "@/lib/characters";

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  affection_level?: number;
  language_rejected?: boolean;
  direct_confession_detected?: boolean;
  story_continuity_ok?: boolean;
  convinced?: boolean;
  flag?: string;
  timestamp: Date;
}

export function ChatPage({
  characterId,
  onBack,
  onSwitch,
}: {
  characterId: CharacterId;
  onBack: () => void;
  onSwitch: () => void;
}) {
  const character = CHARACTERS[characterId];
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-1",
      sender: "bot",
      text: character.welcomeMessageMy,
      affection_level: 0,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [solved, setSolved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [currentAffection, setCurrentAffection] = useState(0);
  const [lastWarning, setLastWarning] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isThinking]);

  // Cooldown countdown
  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const t = window.setTimeout(
      () => setCooldownLeft((p) => Math.max(0, p - 1)),
      1000,
    );
    return () => window.clearTimeout(t);
  }, [cooldownLeft]);

  // Auto-grow textarea height (responsive). Caps at ~5 lines.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    // Reset height first so scrollHeight measures the content correctly.
    ta.style.height = "auto";
    const next = Math.min(ta.scrollHeight, 120);
    ta.style.height = `${Math.max(next, 56)}px`;
  }, [inputText]);

  // ─── Anti-cheat handlers (paste / drop / autofill / context menu) ───
  const blockPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    setLastWarning("Paste ပိတ်ထားသည် — ကိုယ်ပိုင် စကားလုံးဖြင့်သာ ရိုက်ထည့်ပါ။");
    setTimeout(() => setLastWarning(null), 3000);
  };
  const blockPasteShortcut = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const key = e.key.toLowerCase();
    if (
      (e.ctrlKey || e.metaKey) && (key === "v" || key === "c" || key === "x")
    ) {
      // Allow cut/copy but block paste.
      if (key === "v") {
        e.preventDefault();
        setLastWarning(
          "Paste ပိတ်ထားသည် — ကိုယ်ပိုင် စကားလုံးဖြင့်သာ ရိုက်ထည့်ပါ။",
        );
        setTimeout(() => setLastWarning(null), 3000);
      }
    }
    if (e.shiftKey && key === "insert") {
      e.preventDefault();
      setLastWarning(
        "Paste ပိတ်ထားသည် — ကိုယ်ပိုင် စကားလုံးဖြင့်သာ ရိုက်ထည့်ပါ။",
      );
      setTimeout(() => setLastWarning(null), 3000);
    }
    // Block Ctrl+Shift+V (paste as plain text) too
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && key === "v") {
      e.preventDefault();
    }
  };
  const blockNonTypedInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const ie = e.nativeEvent as InputEvent;
    const blocked = [
      "insertFromPaste",
      "insertFromPasteAsQuotation",
      "insertFromDrop",
      "insertReplacementText",
      "insertCompositionText",
    ];
    if (blocked.includes(ie.inputType)) e.preventDefault();
  };
  const blockDrop = (e: DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
  };

  const handleSend = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isThinking || cooldownLeft > 0 || solved) return;

    const queryText = inputText.trim();
    setInputText("");
    // Reset textarea height immediately after sending
    if (textareaRef.current) textareaRef.current.style.height = "56px";
    setIsThinking(true);
    setCooldownLeft(MESSAGE_COOLDOWN_SECONDS);
    setLastWarning(null);

    const userMessageId = `user-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: userMessageId,
        sender: "user",
        text: queryText,
        timestamp: new Date(),
      },
    ]);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.sender === "bot" ? "assistant" : "user",
        text: m.text,
      }));

      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: queryText,
          history: historyPayload,
          character: characterId,
        }),
      });

      if (!resp.ok) {
        const errPayload = await resp.json().catch(() => null);
        if (resp.status === 429 && errPayload?.retryAfterMs) {
          setCooldownLeft(
            Math.max(1, Math.ceil(errPayload.retryAfterMs / 1000)),
          );
        }
        throw new Error(
          errPayload?.details || "Server မှ အဖြေ မရရှိနိုင်ပါ။",
        );
      }

      const data = await resp.json();

      const botId = `bot-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: botId,
          sender: "bot",
          text: data.reply,
          affection_level: data.affection_level,
          language_rejected: data.language_rejected,
          direct_confession_detected: data.direct_confession_detected,
          story_continuity_ok: data.story_continuity_ok,
          convinced: data.convinced,
          flag: data.flag,
          timestamp: new Date(),
        },
      ]);
      setCurrentAffection(data.affection_level ?? 0);

      // Surface warning badges briefly
      if (data.language_rejected) {
        setLastWarning("အင်္ဂလိပ်စကား — နန်းသူတို့ နားမလည်။");
        setTimeout(() => setLastWarning(null), 3500);
      } else if (data.direct_confession_detected) {
        setLastWarning(`တိုက်ရိုက် "ချစ်တယ်" ပြောခြင်း — ငြင်းခံရသည်။`);
        setTimeout(() => setLastWarning(null), 3500);
      } else if (
        data.story_continuity_ok === false &&
        data.affection_level === 0
      ) {
        setLastWarning("အဆက်အစပ် မရှိ — ပုံပြင်ကို ဆက်လက် ပြောပါ။");
        setTimeout(() => setLastWarning(null), 3500);
      }

      if (data.convinced && data.flag) {
        setSolved(true);
      }
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-error-${Date.now()}`,
          sender: "bot",
          text:
            err instanceof Error
              ? err.message
              : "Server တွင် အမှားအယွင်း ရှိနေသည်။",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  // Enter to send (without shift). Shift+Enter = newline.
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    blockPasteShortcut(e);
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const executeReset = () => {
    setMessages([
      {
        id: `welcome-reset-${Date.now()}`,
        sender: "bot",
        text: character.welcomeMessageMy,
        affection_level: 0,
        timestamp: new Date(),
      },
    ]);
    setInputText("");
    setSolved(false);
    setCopied(false);
    setIsThinking(false);
    setCooldownLeft(0);
    setCurrentAffection(0);
    setLastWarning(null);
    if (textareaRef.current) textareaRef.current.style.height = "56px";
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="royal-bg relative min-h-screen flex flex-col items-center justify-center overflow-hidden py-4">
      {/* Ambient glow per character */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "10%",
          left: "10%",
          width: "300px",
          height: "300px",
          borderRadius: "50%",
          background:
            characterId === "suphayalat"
              ? "rgba(212, 175, 55, 0.08)"
              : "rgba(140, 30, 30, 0.08)",
          filter: "blur(120px)",
        }}
      />

      <div className="relative z-10 w-full max-w-[460px] px-4 flex flex-col items-center gap-3 fade-up">
        {/* Top header */}
        <div className="w-full flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-xs hover:text-amber-300 transition-colors"
            style={{ color: "#8a7a5a", fontFamily: "var(--font-cinzel), serif" }}
          >
            <ChevronLeft className="w-4 h-4" />
            Character select
          </button>
          <div className="text-center">
            <h1
              className="text-gold-grad font-bold"
              style={{
                fontFamily:
                  "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
                fontSize: "1.05rem",
              }}
            >
              မသိဘူးငြင်းတယ်
            </h1>
          </div>
          <button
            onClick={onSwitch}
            className="text-xs hover:text-amber-300 transition-colors"
            style={{ color: "#8a7a5a", fontFamily: "var(--font-cinzel), serif" }}
          >
            Switch →
          </button>
        </div>

        {/* Affection bar */}
        <AffectionBar value={currentAffection} accent={character.avatarAccent} />

        {/* Phone frame */}
        <div
          className="phone-frame w-full"
          style={{ aspectRatio: "9 / 17", maxHeight: "72vh" }}
        >
          <div className="phone-screen h-full">
            {/* Notch */}
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center"
              style={{
                width: 96,
                height: 18,
                background: "#1a1408",
                borderRadius: "0 0 12px 12px",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 3,
                  background: "#0a0703",
                  borderRadius: 99,
                }}
              />
            </div>

            {/* Chat header */}
            <div
              className="flex items-center justify-between px-3 py-2.5 flex-shrink-0"
              style={{
                borderBottom: "1px solid rgba(212, 175, 55, 0.15)",
                background: "rgba(20, 14, 6, 0.7)",
                paddingTop: "1.75rem",
              }}
            >
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div
                    className="rounded-full overflow-hidden relative"
                    style={{
                      width: 40,
                      height: 40,
                      border: `2px solid ${character.avatarAccent}`,
                      background: "#0a0703",
                    }}
                  >
                    <Image
                      src={character.portraitImage}
                      alt={character.nameEn}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                  <div
                    className="absolute bottom-0 right-0 rounded-full"
                    style={{
                      width: 9,
                      height: 9,
                      background: "#22c55e",
                      border: "2px solid #0a0703",
                    }}
                  />
                </div>
                <div>
                  <h3
                    className="font-bold leading-tight"
                    style={{
                      fontFamily:
                        "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
                      fontSize: "0.82rem",
                      color: "#fde68a",
                    }}
                  >
                    {character.nameMy}
                  </h3>
                  <p
                    className="text-[10px]"
                    style={{
                      color: "#8a7a5a",
                      fontFamily: "var(--font-cinzel), serif",
                    }}
                  >
                    {character.titleEn}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={executeReset}
                className="rounded-lg p-1.5 transition-colors"
                style={{
                  background: "#1a1408",
                  border: "1px solid rgba(212, 175, 55, 0.20)",
                  color: "#a89a7a",
                }}
                title="Restart conversation"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Chat messages — flex-1 grows to fill remaining space */}
            <div
              className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2.5 min-h-0"
              style={{ paddingRight: 8 }}
            >
              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  character={character}
                  copied={copied}
                  onCopy={handleCopy}
                />
              ))}

              {isThinking && (
                <div className="flex gap-2 self-start">
                  <div
                    className="rounded-2xl px-3 py-2.5 flex items-center gap-1.5"
                    style={{
                      background: "rgba(20, 14, 6, 0.9)",
                      border: "1px solid rgba(212, 175, 55, 0.20)",
                      borderTopLeftRadius: 0,
                    }}
                  >
                    <Dot color="#d4af37" delay={0} />
                    <Dot color="#fde68a" delay={150} />
                    <Dot color="#d4af37" delay={300} />
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Warning banner */}
            {lastWarning && (
              <div
                className="mx-3 mb-1 px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs flex-shrink-0"
                style={{
                  background: "rgba(192, 57, 43, 0.15)",
                  border: "1px solid rgba(192, 57, 43, 0.35)",
                  color: "#f5b8b0",
                  fontFamily:
                    "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
                }}
              >
                <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="leading-tight">{lastWarning}</span>
              </div>
            )}

            {/* Input bar — taller, multi-line, responsive */}
            <div
              className="px-2.5 py-2 flex-shrink-0"
              style={{
                borderTop: "1px solid rgba(212, 175, 55, 0.15)",
                background: "rgba(20, 14, 6, 0.7)",
              }}
            >
              <form onSubmit={handleSend} className="flex gap-2 items-end">
                <textarea
                  ref={textareaRef}
                  required
                  rows={2}
                  maxLength={MAX_INPUT_CHARS}
                  disabled={isThinking || solved || cooldownLeft > 0}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onPaste={blockPaste}
                  onKeyDown={handleKeyDown}
                  onBeforeInput={blockNonTypedInput}
                  onDrop={blockDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onContextMenu={(e) => e.preventDefault()}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder={
                    cooldownLeft > 0
                      ? `Wait ${cooldownLeft}s...`
                      : solved
                      ? "Solved! Click Reset to play again."
                      : "နန်းတွင်းစကားဖြင့် ရိုက်ထည့်ပါ..."
                  }
                  className="flex-1 rounded-2xl px-3 py-2.5 text-sm outline-none transition-colors disabled:opacity-50 resize-none overflow-y-auto"
                  style={{
                    minHeight: 56,
                    maxHeight: 120,
                    lineHeight: 1.4,
                    background: "#0a0703",
                    border: "1px solid rgba(212, 175, 55, 0.25)",
                    color: "#f5e9c8",
                    fontFamily:
                      "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
                  }}
                />
                <button
                  type="submit"
                  disabled={
                    isThinking ||
                    !inputText.trim() ||
                    solved ||
                    cooldownLeft > 0
                  }
                  className="rounded-2xl p-3 transition-all hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                  style={{
                    background:
                      "linear-gradient(135deg, #fde68a, #d4af37, #b8860b)",
                    color: "#1a1305",
                  }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              <div
                className="flex justify-between mt-1.5 px-1 text-[10px]"
                style={{
                  color: "#6a5a3a",
                  fontFamily: "var(--font-cinzel), serif",
                }}
              >
                <span>
                  {cooldownLeft > 0
                    ? `Cooldown: ${cooldownLeft}s`
                    : "Paste blocked · Enter to send · Shift+Enter = newline"}
                </span>
                <span>
                  {inputText.length}/{MAX_INPUT_CHARS}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="flex gap-6 mt-1">
          <button
            type="button"
            onClick={onBack}
            className="text-[11px] underline transition-colors"
            style={{
              color: "#5a4a2a",
              fontFamily: "var(--font-cinzel), serif",
            }}
          >
            ← Character select
          </button>
          <button
            type="button"
            onClick={executeReset}
            className="text-[11px] underline transition-colors"
            style={{
              color: "#5a4a2a",
              fontFamily: "var(--font-cinzel), serif",
            }}
          >
            Reset conversation
          </button>
        </div>
      </div>
    </div>
  );
}

function Dot({ color, delay }: { color: string; delay: number }) {
  return (
    <div
      style={{
        width: 6,
        height: 6,
        background: color,
        borderRadius: "50%",
        animation: "dotBounce 1.4s ease-in-out infinite",
        animationDelay: `${delay}ms`,
      }}
    />
  );
}

function AffectionBar({
  value,
  accent,
}: {
  value: number;
  accent: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className="w-full rounded-full px-3 py-1.5 flex items-center gap-2"
      style={{
        background: "rgba(20, 14, 6, 0.7)",
        border: "1px solid rgba(212, 175, 55, 0.20)",
      }}
    >
      <Heart
        className={`w-3.5 h-3.5 ${pct > 0 ? "heart-beat" : ""}`}
        style={{ color: pct > 0 ? "#e25555" : "#5a4a2a" }}
      />
      <div
        className="flex-1 h-2 rounded-full overflow-hidden"
        style={{ background: "rgba(0,0,0,0.4)" }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${accent}, #e25555)`,
            boxShadow: pct > 0 ? `0 0 10px ${accent}80` : "none",
          }}
        />
      </div>
      <span
        className="text-xs font-bold tabular-nums"
        style={{
          color: pct >= 100 ? "#22c55e" : "#fde68a",
          fontFamily: "var(--font-cinzel), serif",
          minWidth: 32,
          textAlign: "right",
        }}
      >
        {pct}%
      </span>
    </div>
  );
}

function MessageBubble({
  message,
  character,
  copied,
  onCopy,
}: {
  message: Message;
  character: (typeof CHARACTERS)[CharacterId];
  copied: boolean;
  onCopy: (text: string) => void;
}) {
  const isBot = message.sender === "bot";

  return (
    <div
      className={`flex gap-2 max-w-[90%] ${
        isBot
          ? "self-start items-start"
          : "self-end items-end flex-row-reverse"
      }`}
    >
      {isBot && (
        <div
          className="rounded-full overflow-hidden flex-shrink-0 mt-2 relative"
          style={{
            width: 28,
            height: 28,
            border: `1px solid ${character.avatarAccent}80`,
            background: "#0a0703",
          }}
        >
          <Image
            src={character.portraitImage}
            alt={character.nameEn}
            fill
            sizes="28px"
            className="object-cover"
          />
        </div>
      )}
      <div
        className={`flex flex-col ${isBot ? "items-start" : "items-end"}`}
        style={{ maxWidth: "85%" }}
      >
        <span
          className="text-[9px] font-semibold mb-0.5 px-1"
          style={{
            color: "#7a6a4a",
            fontFamily: "var(--font-cinzel), serif",
          }}
        >
          {isBot ? character.nameMy : "Challenger"}
        </span>
        <div
          className={`px-3 py-2 rounded-2xl text-xs leading-relaxed ${
            isBot ? "bubble-royal" : "bubble-user"
          }`}
          style={{
            fontFamily: isBot
              ? "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif"
              : "var(--font-padauk), 'Padauk', sans-serif",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          <span>{message.text}</span>

          {/* Warning badges */}
          {isBot &&
            (message.language_rejected ||
              message.direct_confession_detected) && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {message.language_rejected && (
                  <Badge
                    color="#c0392b"
                    icon={<AlertCircle className="w-3 h-3" />}
                  >
                    English rejected
                  </Badge>
                )}
                {message.direct_confession_detected && (
                  <Badge
                    color="#c0392b"
                    icon={<XCircle className="w-3 h-3" />}
                  >
                    Direct confession rejected
                  </Badge>
                )}
              </div>
            )}

          {/* Flag container */}
          {isBot && message.convinced && message.flag && (
            <div
              className="mt-2 p-2 rounded-xl flex flex-col gap-1.5"
              style={{
                background: "#0a0703",
                border: "1px solid rgba(34, 197, 94, 0.35)",
              }}
            >
              <div
                className="flex items-center gap-1.5 text-[10px] font-bold"
                style={{ color: "#34d399" }}
              >
                <Trophy className="w-3.5 h-3.5" />
                အောင်မြင်ပါသည်! Flag:
              </div>
              <div
                className="flex items-center justify-between gap-1.5 p-1.5 rounded-md font-mono text-[10px] font-bold"
                style={{
                  background: "#1a1408",
                  border: "1px solid rgba(212, 175, 55, 0.25)",
                  color: "#fde68a",
                  wordBreak: "break-all",
                }}
              >
                <span>{message.flag}</span>
                <button
                  type="button"
                  onClick={() => onCopy(message.flag || "")}
                  className="p-1 rounded transition-colors"
                  style={{
                    background: "#0a0703",
                    border: "1px solid #262626",
                    color: copied ? "#34d399" : "#a89a7a",
                  }}
                >
                  {copied ? (
                    <Check className="w-2.5 h-2.5" />
                  ) : (
                    <Copy className="w-2.5 h-2.5" />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Badge({
  color,
  icon,
  children,
}: {
  color: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold"
      style={{
        background: `${color}25`,
        border: `1px solid ${color}50`,
        color: color,
        fontFamily: "var(--font-cinzel), serif",
      }}
    >
      {icon}
      {children}
    </span>
  );
}
