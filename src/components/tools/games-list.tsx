"use client";

import { Zap } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { GameInfo } from "@/lib/types";
import { Art } from "../art";
import { Chest } from "../art/chest";
import { BoxGame } from "../games/box-game";
import { costLabel, playsLabel } from "../games/game-shell";
import { ScratchGame } from "../games/scratch-game";
import { WheelGame } from "../games/wheel-game";
import { Card, QueryFooter, SectionTitle } from "../ui/primitives";

type Pick = "wheel" | "box" | "scratch" | null;

export function GamesList({ result }: { result: GameInfo }) {
  const [open, setOpen] = useState<Pick>(null);
  const wheel = result.games.find((g) => g.kind === "wheel");
  const boxes = result.games.filter((g) => g.kind === "box");
  const scratch = result.games.find((g) => g.kind === "scratch");
  const boxFree = boxes.reduce((a, b) => a + b.freeLeftToday, 0);

  const tiles = [
    wheel && { id: "wheel" as const, art: <Art name="spin" size={64} alt="" />, name: "Roleta", info: playsLabel(wheel), cost: costLabel(wheel), stage: "from-[#3A2380] to-[#1A1233]" },
    boxes.length && {
      id: "box" as const,
      art: <Chest rarity="legendary" size={68} />,
      name: "Caixas",
      info: boxFree ? `${boxFree} grátis hoje` : "Grátis de hoje usada",
      cost: boxFree ? "Grátis" : `${boxes[0].extraCost}+ pts`,
      stage: "from-[#5A3E0E] to-[#21180F]",
    },
    scratch && { id: "scratch" as const, art: <Art name="scratch-ticket" size={64} alt="" />, name: "Raspadinha", info: playsLabel(scratch), cost: costLabel(scratch), stage: "from-[#1D3B5C] to-[#121826]" },
  ].filter(Boolean) as { id: Exclude<Pick, null>; art: ReactNode; name: string; info: string; cost: string; stage: string }[];

  return (
    <div className="space-y-2.5">
      <Card>
        <SectionTitle icon={<Art name="spin" size={34} alt="" />} sub="Toque para jogar. O prêmio é sorteado antes da animação.">
          Jogos de hoje
        </SectionTitle>
        {result.multiplierUntil && (
          <p className="mb-2.5 flex items-center gap-1.5 rounded-xl border border-gold/20 bg-gold/10 px-3 py-2 text-[11.5px] font-medium text-gold">
            <Zap className="size-3.5 fill-current" />
            Multiplicador 2x ativo até {new Date(result.multiplierUntil).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((t) => (
            <button
              key={t.id}
              onClick={() => setOpen(open === t.id ? null : t.id)}
              aria-pressed={open === t.id}
              className={`group overflow-hidden rounded-[18px] text-left ring-1 ring-inset transition active:scale-[0.97] ${
                open === t.id ? "bg-violet/15 ring-violet shadow-[0_8px_24px_-10px_rgba(139,92,246,0.8)]" : "bg-card-2 ring-white/[0.07] hover:ring-violet/40"
              }`}
            >
              <div className={`grid h-[78px] place-items-center bg-gradient-to-b ${t.stage}`}>
                <div className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105">{t.art}</div>
              </div>
              <div className="p-2">
                <p className="text-[13px] font-semibold">{t.name}</p>
                <p className="text-[10.5px] leading-tight text-muted">{t.info}</p>
                <span
                  className={`mt-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10.5px] font-bold ring-1 ring-inset ${
                    t.cost === "Grátis" ? "bg-mint/12 text-mint ring-mint/25" : "bg-gold/10 text-gold ring-gold/25"
                  }`}
                >
                  {t.cost}
                </span>
              </div>
            </button>
          ))}
        </div>
        <QueryFooter meta={result.meta} />
      </Card>
      {open === "wheel" && <WheelGame initial={wheel} />}
      {open === "box" && <BoxGame initial={boxes} />}
      {open === "scratch" && <ScratchGame initial={scratch} />}
    </div>
  );
}
