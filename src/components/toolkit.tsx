"use client";

import { defineToolkit } from "@assistant-ui/react";
import type { FreeStuff as Free, GameInfo } from "@/lib/types";
import { BoxGame } from "./games/box-game";
import { ScratchGame } from "./games/scratch-game";
import { WheelGame } from "./games/wheel-game";
import { BalanceCard } from "./tools/balance-card";
import { FreeStuff } from "./tools/free-stuff";
import { GamesList } from "./tools/games-list";
import { LevelUpPlan } from "./tools/level-up-plan";
import { HistoryTimeline } from "./tools/history-timeline";
import { MissionList } from "./tools/mission-list";
import { RewardGap } from "./tools/reward-gap";
import { RewardsCarousel } from "./tools/rewards-carousel";
import { TierProgress } from "./tools/tier-progress";
import { toolUI } from "./tools/tool-frame";

/**
 * Toolkit do assistant-ui (API atual: defineToolkit + Tools({ toolkit })).
 * As tools são "backend": executam no /api/chat (AI SDK + Postgres) e aqui só registramos o componente.
 */
const WheelFromTool = ({ result }: { result: GameInfo }) => <WheelGame initial={result.games[0]} />;
const BoxFromTool = ({ result }: { result: GameInfo }) => <BoxGame initial={result.games} />;
const ScratchFromTool = ({ result }: { result: GameInfo }) => <ScratchGame initial={result.games[0]} />;

export const toolkit = defineToolkit({
  get_balance: { type: "backend", display: "standalone", render: toolUI(BalanceCard) },
  get_tier: { type: "backend", display: "standalone", render: toolUI(TierProgress) },
  level_up_plan: { type: "backend", display: "standalone", render: toolUI(LevelUpPlan, { skeletonLines: 5 }) },
  list_rewards: { type: "backend", display: "standalone", render: toolUI(RewardsCarousel) },
  list_missions: { type: "backend", display: "standalone", render: toolUI(MissionList, { skeletonLines: 4 }) },
  list_free_rewards: { type: "backend", display: "standalone", render: toolUI<Record<string, unknown>, Free>(FreeStuff) },
  reward_gap: { type: "backend", display: "standalone", render: toolUI(RewardGap) },
  get_history: { type: "backend", display: "standalone", render: toolUI(HistoryTimeline, { skeletonLines: 5 }) },
  list_games: { type: "backend", display: "standalone", render: toolUI(GamesList) },
  spin_wheel: { type: "backend", display: "standalone", render: toolUI(WheelFromTool) },
  open_box: { type: "backend", display: "standalone", render: toolUI(BoxFromTool) },
  scratch_card: { type: "backend", display: "standalone", render: toolUI(ScratchFromTool) },
});
