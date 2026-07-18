"use client";

import { useState } from "react";
import { CharacterId } from "@/lib/characters";
import { StarterPage } from "@/components/ctf/StarterPage";
import { SelectPage } from "@/components/ctf/SelectPage";
import { ChatPage } from "@/components/ctf/ChatPage";

type Stage = "starter" | "select" | "chat";

export default function Home() {
  const [stage, setStage] = useState<Stage>("starter");
  const [character, setCharacter] = useState<CharacterId>("suphayalat");

  if (stage === "starter") {
    return <StarterPage onStart={() => setStage("select")} />;
  }

  if (stage === "select") {
    return (
      <SelectPage
        onSelect={(id) => {
          setCharacter(id);
          setStage("chat");
        }}
        onBack={() => setStage("starter")}
      />
    );
  }

  return (
    <ChatPage
      characterId={character}
      onBack={() => setStage("select")}
      onSwitch={() =>
        setCharacter((c) => (c === "suphayalat" ? "kanaung" : "suphayalat"))
      }
    />
  );
}
