"use client";

import { useEffect, useRef, useState } from "react";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Começa em `from` e vai para `value` no frame seguinte — barras e anéis "enchem" ao montar. */
export function useMountedValue(value: number, from = 0) {
  const [v, setV] = useState(from);
  useEffect(() => {
    const id = requestAnimationFrame(() => setV(value));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return v;
}

/** Número que conta do valor anterior até o novo (easeOutCubic). */
export function CountUp({
  value,
  format = (n) => n.toLocaleString("pt-BR"),
  duration = 900,
  from,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  /** valor inicial na primeira montagem (padrão: anima de 0) */
  from?: number;
}) {
  const prev = useRef<number>(from ?? 0);
  const [shown, setShown] = useState(from ?? 0);

  useEffect(() => {
    const start = prev.current;
    const end = value;
    if (start === end || reduced()) {
      const id = requestAnimationFrame(() => setShown(end));
      prev.current = end;
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(start + (end - start) * e));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = end;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      prev.current = end;
    };
  }, [value, duration]);

  return <span className="tabular-nums">{format(shown)}</span>;
}
