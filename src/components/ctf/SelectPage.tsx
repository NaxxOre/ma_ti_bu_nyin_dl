"use client";

import { Crown, Heart, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { CHARACTERS, CharacterId } from "@/lib/characters";

export function SelectPage({
  onSelect,
  onBack,
}: {
  onSelect: (id: CharacterId) => void;
  onBack: () => void;
}) {
  const queen = CHARACTERS.suphayalat;
  const prince = CHARACTERS.kanaung;

  return (
    <div className="royal-bg relative min-h-screen overflow-hidden">
      {/* Split-screen background gradients */}
      <div className="absolute inset-0 flex">
        <div
          className="flex-1"
          style={{
            background:
              "linear-gradient(180deg, rgba(60, 18, 18, 0.6), rgba(20, 10, 6, 0.95))",
          }}
        />
        <div
          className="flex-1"
          style={{
            background:
              "linear-gradient(180deg, rgba(20, 20, 20, 0.6), rgba(5, 5, 5, 0.95))",
          }}
        />
      </div>

      {/* Top header */}
      <div className="relative z-10 pt-8 pb-4 px-6 text-center">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm mb-3 hover:text-amber-300 transition-colors"
          style={{ color: "#8a7a5a" }}
        >
          <ChevronLeft className="w-4 h-4" />
          ပြန်သွားမည်
        </button>
        <h2
          className="text-gold-grad font-bold"
          style={{
            fontFamily:
              "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
            fontSize: "1.75rem",
          }}
        >
          အရှင်သခင် ရွေးချယ်ပါ
        </h2>
        <p
          className="text-xs mt-1"
          style={{ color: "#a89a7a", fontFamily: "var(--font-cinzel), serif" }}
        >
          Choose your royal target — only one may be rizzed at a time.
        </p>
      </div>

      {/* Split-screen characters */}
      <div className="relative z-10 flex flex-col md:flex-row items-stretch justify-center gap-4 px-4 md:px-8 max-w-6xl mx-auto pb-12">
        {/* LEFT — QUEEN */}
        <CharacterCard
          character={queen}
          onPick={() => onSelect("suphayalat")}
          accent="#d4af37"
          side="left"
        />

        {/* RIGHT — PRINCE */}
        <CharacterCard
          character={prince}
          onPick={() => onSelect("kanaung")}
          accent="#c0392b"
          side="right"
        />
      </div>

      {/* Hint footer */}
      <div
        className="relative z-10 text-center pb-6 px-6 text-xs"
        style={{ color: "#6a5a3a", fontFamily: "var(--font-cinzel), serif" }}
      >
        Difficulty: HARD · Affection must reach 100 · Average ≥ 5+ thoughtful turns
      </div>
    </div>
  );
}

function CharacterCard({
  character,
  onPick,
  accent,
  side,
}: {
  character: (typeof CHARACTERS)[CharacterId];
  onPick: () => void;
  accent: string;
  side: "left" | "right";
}) {
  return (
    <div
      className="relative flex-1 min-h-[420px] rounded-2xl flex flex-col items-center justify-between p-6 transition-all hover:scale-[1.02] cursor-pointer fade-up"
      style={{
        background:
          side === "left"
            ? "linear-gradient(180deg, rgba(60, 18, 18, 0.4), rgba(20, 10, 6, 0.85))"
            : "linear-gradient(180deg, rgba(30, 30, 30, 0.4), rgba(5, 5, 5, 0.85))",
        border: `1px solid ${accent}40`,
        boxShadow: `0 8px 30px rgba(0, 0, 0, 0.4), inset 0 1px 0 ${accent}30`,
        backdropFilter: "blur(12px)",
      }}
      onClick={onPick}
    >
      {/* Filigree corner */}
      <div
        className="absolute top-2 right-2 opacity-30"
        style={{ color: accent }}
      >
        <Crown className="w-5 h-5" />
      </div>

      {/* Portrait */}
      <div className="flex flex-col items-center gap-3 mt-2">
        <div
          className="rounded-full overflow-hidden relative"
          style={{
            width: 160,
            height: 160,
            border: `2px solid ${accent}`,
            boxShadow: `0 0 30px ${accent}30`,
            background: "#0a0703",
          }}
        >
          <Image
            src={character.portraitImage}
            alt={character.nameEn}
            fill
            sizes="160px"
            className="object-cover"
            priority
          />
        </div>

        <div className="text-center">
          <h3
            className="font-bold leading-tight"
            style={{
              fontFamily:
                "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
              fontSize: "1.4rem",
              color: "#fde68a",
            }}
          >
            {character.nameMy}
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{
              color: "#8a7a5a",
              fontFamily: "var(--font-cinzel), 'Cinzel', serif",
            }}
          >
            {character.nameEn}
          </p>
          <p
            className="text-[10px] mt-1.5 px-2 leading-snug"
            style={{
              color: "#a89a7a",
              fontFamily:
                "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
            }}
          >
            {character.titleMy}
          </p>
        </div>
      </div>

      {/* Tagline */}
      <div className="w-full my-4 px-3">
        <p
          className="text-center text-sm italic leading-snug"
          style={{
            color: "#d8c898",
            fontFamily:
              "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
          }}
        >
          “{character.taglineMy}”
        </p>
      </div>

      {/* CTA button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onPick();
        }}
        className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold transition-all hover:brightness-110"
        style={{
          background: `linear-gradient(135deg, ${accent}, ${accent}cc)`,
          color: side === "left" ? "#1a1305" : "#fde68a",
          fontFamily:
            "var(--font-noto-myanmar), 'Noto Serif Myanmar', serif",
          fontSize: "0.95rem",
          boxShadow: `0 4px 16px ${accent}40`,
        }}
      >
        <Heart className="w-4 h-4" />
        Rizz to {character.nameMy}
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
