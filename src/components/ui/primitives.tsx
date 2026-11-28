"use client";

import { Database, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { QueryMeta } from "@/lib/types";
import { useMountedValue } from "./motion";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`surface rounded-[22px] p-4 ${className}`}>{children}</div>;
}

const BAR_FILL = {
  gold: "linear-gradient(90deg, #E7A12A 0%, #F5B83D 55%, #FFD978 100%)",
  violet: "linear-gradient(90deg, #6D3FE0 0%, #8B5CF6 60%, #A78BFA 100%)",
  mint: "linear-gradient(90deg, #10B981 0%, #34D399 60%, #6EE7B7 100%)",
};

export function Bar({ value: target, color = "gold", className = "h-2" }: { value: number; color?: "gold" | "violet" | "mint"; className?: string }) {
  const value = useMountedValue(target);
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-white/[0.06] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="bar-fill h-full rounded-full transition-[width] duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{ width: `${Math.max(3, Math.min(100, value))}%`, background: BAR_FILL[color] }}
      />
    </div>
  );
}

/** Anel de progresso (SVG) com conteúdo no centro. */
export function Ring({
  value,
  size = 112,
  stroke = 10,
  color = "gold",
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: "gold" | "violet" | "mint";
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, useMountedValue(value)));
  const id = `ring-${color}`;
  const stops = { gold: ["#FFD978", "#E7A12A"], violet: ["#A78BFA", "#6D3FE0"], mint: ["#6EE7B7", "#10B981"] }[color];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={stops[0]} />
            <stop offset="1" stopColor={stops[1]} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="transition-[stroke-dashoffset] duration-[1200ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "gold" | "ghost"; loading?: boolean };
export function Button({ variant = "primary", loading, className = "", children, disabled, ...rest }: BtnProps) {
  const off = disabled || loading;
  const styles = {
    primary: "btn-primary text-white hover:brightness-110",
    gold: "btn-gold text-[#2A1A00] hover:brightness-105",
    ghost: "border border-white/10 bg-white/[0.04] text-white hover:bg-white/[0.08]",
  }[variant];
  return (
    <button
      {...rest}
      disabled={off}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold tracking-[-0.01em] transition active:scale-[0.97] disabled:cursor-not-allowed ${
        disabled && !loading ? "border border-white/5 bg-white/[0.05] text-dim shadow-none" : styles
      } ${className}`}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Pill({ children, tone = "violet" }: { children: ReactNode; tone?: "violet" | "gold" | "mint" | "rose" | "muted" }) {
  const t = {
    violet: "bg-violet/15 text-violet-soft ring-violet/25",
    gold: "bg-gold/15 text-gold ring-gold/25",
    mint: "bg-mint/15 text-mint ring-mint/25",
    rose: "bg-rose/15 text-rose ring-rose/25",
    muted: "bg-white/5 text-muted ring-white/10",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tracking-wide ring-1 ring-inset ${t}`}>{children}</span>;
}

/** Ícone de moeda (pontos) em CSS, nítido em qualquer tamanho pequeno. */
export function Coin({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`relative inline-grid shrink-0 place-items-center rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background: "radial-gradient(circle at 35% 30%, #FFF3C9 0%, #FFD978 35%, #F5B83D 65%, #B8730F 100%)",
        boxShadow: "inset 0 -1px 0 rgba(122,68,5,0.6), 0 1px 2px rgba(0,0,0,0.4)",
      }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62}>
        <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="#7C4DEB" />
      </svg>
    </span>
  );
}

/** Rodapé "10 ms · 142 linhas lidas · Ver SQL" */
export function QueryFooter({ meta }: { meta?: QueryMeta }) {
  const [open, setOpen] = useState(false);
  if (!meta) return null;
  return (
    <div className="mt-4 border-t border-white/[0.06] pt-2.5">
      <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-dim">
        <Database className="size-3 text-mint/80" aria-hidden />
        <span>{meta.ms} ms</span>
        <span className="text-line-2">·</span>
        <span>
          {meta.rows_read.toLocaleString("pt-BR")} {meta.rows_read === 1 ? "linha lida" : "linhas lidas"}
        </span>
        <span className="text-line-2">·</span>
        <button onClick={() => setOpen((v) => !v)} className="font-sans font-semibold text-violet-soft hover:text-white" aria-expanded={open}>
          {open ? "Ocultar SQL" : "Ver SQL"}
        </button>
      </div>
      {open && (
        <pre className="no-scrollbar mt-2 max-h-56 overflow-auto rounded-xl border border-white/5 bg-black/40 p-3 font-mono text-[10.5px] leading-relaxed text-muted">
          {meta.sql}
        </pre>
      )}
    </div>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className="skeleton size-11 rounded-2xl" />
        <div className="flex-1">
          <div className="skeleton mb-2 h-3 w-24" />
          <div className="skeleton h-5 w-40" />
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="skeleton h-3" style={{ width: `${92 - i * 14}%` }} />
        ))}
      </div>
      <div className="mt-5 border-t border-white/[0.06] pt-2.5">
        <div className="skeleton h-2.5 w-36" />
      </div>
    </Card>
  );
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="!border-rose/30">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose/12 text-rose ring-1 ring-rose/25 ring-inset">
          <TriangleAlert className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">Não consegui carregar</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{message}</p>
          {onRetry && (
            <button onClick={onRetry} className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-soft hover:text-white">
              <RotateCw className="size-3.5" aria-hidden /> Tentar de novo
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}

export function SectionTitle({ icon, children, right, sub }: { icon?: ReactNode; children: ReactNode; right?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && <span className="shrink-0" aria-hidden>{icon}</span>}
        <div className="min-w-0">
          <h3 className="font-display text-[15px] leading-tight font-semibold tracking-[-0.01em] text-white">{children}</h3>
          {sub && <p className="mt-0.5 text-[11.5px] text-muted">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}
