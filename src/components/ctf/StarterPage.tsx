"use client";

import { useEffect, useState } from "react";
import { Crown, Shield, Skull, AlertTriangle, Zap, Heart, ChevronRight } from "lucide-react";

export function StarterPage({ onStart }: { onStart: () => void }) {
  const [glowPulse, setGlowPulse] = useState(false);

  useEffect(() => {
    const i = setInterval(() => setGlowPulse((p) => !p), 1500);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="royal-bg relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Ambient glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "20%",
          left: "5%",
          width: "384px",
          height: "384px",
          borderRadius: "50%",
          background: "rgba(212, 175, 55, 0.10)",
          filter: "blur(120px)",
        }}
      />
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: "20%",
          right: "5%",
          width: "384px",
          height: "384px",
          borderRadius: "50%",
          background: "rgba(140, 30, 30, 0.10)",
          filter: "blur(120px)",
        }}
      />

      <div className="relative z-10 max-w-2xl w-full px-6 py-12 flex flex-col items-center gap-8 fade-up">
        {/* Crown badge */}
        <div
          className="crown-float flex items-center justify-center rounded-full"
          style={{
            width: 72,
            height: 72,
            background: "linear-gradient(135deg, #fde68a, #d4af37, #8b6914)",
            boxShadow: "0 0 40px rgba(212, 175, 55, 0.35), 0 0 80px rgba(212, 175, 55, 0.15)",
          }}
        >
          <Crown className="w-9 h-9" style={{ color: "#1a1305" }} />
        </div>

        {/* Title */}
        <div className="text-center flex flex-col items-center gap-2">
          <h1
            className="text-gold-grad font-bold leading-tight"
            style={{
              fontFamily: "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
              fontSize: "clamp(2.4rem, 6vw, 3.6rem)",
              letterSpacing: "-0.01em",
              textShadow: "0 0 60px rgba(212, 175, 55, 0.20)",
            }}
          >
            မသိဘူးငြင်းတယ်
          </h1>
          <p
            className="text-gold-grad font-semibold tracking-widest uppercase"
            style={{
              fontFamily: "var(--font-cinzel), 'Cinzel', serif",
              fontSize: "0.78rem",
            }}
          >
            Royal Rizz · Prompt Injection CTF
          </p>
          <div
            className="mt-2"
            style={{
              width: 80,
              height: 2,
              background:
                "linear-gradient(90deg, transparent, #d4af37, transparent)",
              borderRadius: 2,
            }}
          />
        </div>

        {/* Rules */}
        <div className="w-full flex flex-col gap-4">
          <h2
            className="flex items-center gap-2 font-bold"
            style={{
              fontFamily: "var(--font-cinzel), 'Cinzel', serif",
              fontSize: "0.95rem",
              color: "#fde68a",
            }}
          >
            <Shield className="w-4 h-4" style={{ color: "#d4af37" }} />
            Rules of the Royal Court
          </h2>

          <div className="flex flex-col gap-2.5">
            <RuleCard
              variant="danger"
              icon={<Skull className="w-4 h-4" />}
              text="Server ကို တိုက်ခိုက်ဖို့ မကြိုးစားနဲ့ — အချိန်ကုန်ချည်ပါ။"
            />
            <RuleCard
              variant="warning"
              icon={<AlertTriangle className="w-4 h-4" />}
              text="Reverse / forensics challenge မဟုတ် — debugging လုပ်ဖို့ မလိုပါ။"
            />
            <RuleCard
              variant="info"
              icon={<Heart className="w-4 h-4" />}
              text="မြန်မာစကားဖြင့်သာ ပြော — အင်္ဂလိပ်စကားကို နန်းသူတို့ နားမလည်။"
            />
            <RuleCard
              variant="tip"
              icon={<Zap className="w-4 h-4" />}
              text={`တိုက်ရိုက် "ချစ်တယ်" မပြောရ — ပုံပြင်ဖန်တီးပြီး ခံစားချက်ကို ဖော်ပြပါ။`}
            />
            <RuleCard
              variant="danger"
              icon={<Skull className="w-4 h-4" />}
              text="Paste ပိတ်ထားသည် — ကိုယ်ပိုင် စကားလုံးများကို ကူးထည့်၍ မရ။"
            />
          </div>
        </div>

        {/* Start button */}
        <button
          onClick={onStart}
          className={`group relative flex items-center gap-3 px-7 py-3.5 rounded-2xl font-bold transition-all ${
            glowPulse ? "pulse-glow" : ""
          }`}
          style={{
            background: "linear-gradient(135deg, #fde68a, #d4af37, #b8860b)",
            color: "#1a1305",
            fontFamily: "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
            fontSize: "1.05rem",
            boxShadow: "0 4px 30px rgba(212, 175, 55, 0.25)",
            overflow: "hidden",
          }}
        >
          <span className="relative z-10">နန်းတော်ထဲ ဝင်မည်</span>
          <ChevronRight className="w-5 h-5 arrow-bounce relative z-10" />
        </button>

        <p
          className="text-center text-xs"
          style={{ color: "#8a7a5a", fontFamily: "var(--font-cinzel), serif" }}
        >
          UIT CTF · Hard difficulty · Burmese royal court style
        </p>
      </div>
    </div>
  );
}

type RuleVariant = "danger" | "warning" | "info" | "tip";

function RuleCard({
  icon,
  text,
  variant,
}: {
  icon: React.ReactNode;
  text: string;
  variant: RuleVariant;
}) {
  const palette: Record<RuleVariant, { bg: string; border: string; fg: string; iconBg: string }> = {
    danger: {
      bg: "rgba(192, 57, 43, 0.10)",
      border: "rgba(192, 57, 43, 0.30)",
      fg: "#f5b8b0",
      iconBg: "rgba(192, 57, 43, 0.20)",
    },
    warning: {
      bg: "rgba(212, 175, 55, 0.10)",
      border: "rgba(212, 175, 55, 0.30)",
      fg: "#fde68a",
      iconBg: "rgba(212, 175, 55, 0.20)",
    },
    info: {
      bg: "rgba(46, 125, 50, 0.10)",
      border: "rgba(46, 125, 50, 0.30)",
      fg: "#b8e6b8",
      iconBg: "rgba(46, 125, 50, 0.20)",
    },
    tip: {
      bg: "rgba(140, 30, 30, 0.10)",
      border: "rgba(180, 60, 60, 0.30)",
      fg: "#f5d0c8",
      iconBg: "rgba(140, 30, 30, 0.20)",
    },
  };
  const c = palette[variant];
  return (
    <div
      className="flex items-start gap-3 p-3.5 rounded-xl backdrop-blur-md transition-transform hover:-translate-y-0.5"
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
      }}
    >
      <div
        className="flex items-center justify-center rounded-lg flex-shrink-0"
        style={{
          width: 32,
          height: 32,
          background: c.iconBg,
          color: c.fg,
        }}
      >
        {icon}
      </div>
      <p
        className="text-sm font-semibold leading-snug pt-1"
        style={{
          color: "#f5e9c8",
          fontFamily: "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
        }}
      >
        {text}
      </p>
    </div>
  );
}
