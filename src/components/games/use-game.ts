"use client";

import { useCallback, useEffect, useState } from "react";
import { postJSON, rid } from "@/lib/format";
import type { GameInfo, GameState, PlayResult } from "@/lib/types";
import { useLoyo } from "../loyo-store";

/** Estado de um jogo + jogada. O resultado vem do servidor; a animação só revela. */
export function useGame(gameId: string, initial?: GameState) {
  const { setBalance, balance } = useLoyo();
  const [game, setGame] = useState<GameState | undefined>(initial);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const r = await fetch(`/api/games?ids=${gameId}`, { cache: "no-store" });
      if (!r.ok) throw new Error("Falha ao carregar o jogo");
      const d = (await r.json()) as GameInfo;
      setGame(d.games[0]);
      setBalance(d.balance);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, [gameId, setBalance]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!initial) void load();
  }, [initial, load]);

  /** Sorteia no servidor. Não atualiza saldo/estado ainda — chame commit() quando a animação terminar. */
  const play = useCallback(async (): Promise<PlayResult | null> => {
    setPlaying(true);
    setError(null);
    try {
      return await postJSON<PlayResult>(`/api/play/${gameId}`, { requestId: rid() });
    } catch (e) {
      setError((e as Error).message);
      setPlaying(false);
      return null;
    }
  }, [gameId]);

  const commit = useCallback(
    (r: PlayResult) => {
      setGame(r.game);
      setBalance(r.newBalance);
      setPlaying(false);
    },
    [setBalance],
  );

  const canAfford = !!game && (game.nextCost === 0 || (balance ?? 0) >= game.nextCost);
  return { game, loadError, reload: load, playing, error, play, commit, canAfford };
}
