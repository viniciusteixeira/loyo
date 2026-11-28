"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type LoyoState = {
  name: string;
  balance: number | null;
  /** muda a cada atualização para animar a pill do header */
  bump: number;
  setBalance: (b: number) => void;
  refresh: () => Promise<void>;
  sound: boolean;
  setSound: (v: boolean) => void;
};

const Ctx = createContext<LoyoState | null>(null);

export function LoyoProvider({ children }: { children: ReactNode }) {
  const [balance, setBal] = useState<number | null>(null);
  const [name, setName] = useState("Ana");
  const [bump, setBump] = useState(0);
  const [sound, setSoundState] = useState(false);

  const setBalance = useCallback((b: number) => {
    setBal((prev) => {
      if (prev !== b) setBump((x) => x + 1);
      return b;
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      if (!r.ok) return;
      const d = (await r.json()) as { balance: number; name: string };
      setName(d.name);
      setBalance(d.balance);
    } catch {}
  }, [setBalance]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    try {
      if (localStorage.getItem("loyo:sound") === "1") setSoundState(true);
    } catch {}
  }, [refresh]);

  const setSound = useCallback((v: boolean) => {
    setSoundState(v);
    try {
      localStorage.setItem("loyo:sound", v ? "1" : "0");
    } catch {}
  }, []);

  const value = useMemo(
    () => ({ name, balance, bump, setBalance, refresh, sound, setSound }),
    [name, balance, bump, setBalance, refresh, sound, setSound],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLoyo() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLoyo fora do LoyoProvider");
  return v;
}
