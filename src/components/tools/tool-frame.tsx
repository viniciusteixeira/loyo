"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { Check, LoaderCircle, X } from "lucide-react";
import type { ComponentType } from "react";
import { ErrorCard, SkeletonCard } from "../ui/primitives";

/**
 * Envolve o componente de cada tool: linha "Usou a ferramenta: <nome>" (com ícone de status),
 * skeleton enquanto roda e card de erro se a tool falhar.
 */
export function toolUI<TArgs extends Record<string, unknown>, TResult>(
  View: ComponentType<{ result: TResult; args: TArgs }>,
  opts: { skeletonLines?: number } = {},
): ToolCallMessagePartComponent<TArgs, TResult> {
  const Comp: ToolCallMessagePartComponent<TArgs, TResult> = ({ toolName, args, result, status, isError }) => {
    const running = status.type === "running" || (status.type !== "incomplete" && result === undefined);
    const failed =
      isError ||
      (status.type === "incomplete" && status.reason !== "cancelled") ||
      (!!result && typeof result === "object" && "error" in (result as object) && !("meta" in (result as object)));
    const errorMsg =
      status.type === "incomplete" && status.error
        ? String(status.error instanceof Error ? status.error.message : status.error)
        : typeof result === "string"
          ? result
          : "A consulta falhou. Pergunte de novo em instantes.";

    return (
      <div className="my-2.5 w-full">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-white/[0.03] py-1 pr-2.5 pl-1.5 text-[11px] font-medium text-dim">
          <span
            key={running ? "run" : failed ? "fail" : "done"}
            className={`grid size-4 place-items-center rounded-full ${running ? "" : "animate-chip-done"} ${running ? "text-violet-soft" : failed ? "bg-rose/15 text-rose" : "bg-mint/15 text-mint"}`}
          >
            {running ? <LoaderCircle className="size-3.5 animate-spin" /> : failed ? <X className="size-2.5" strokeWidth={3} /> : <Check className="size-2.5" strokeWidth={3.5} />}
          </span>
          <span>
            {running ? "Usando a ferramenta" : failed ? "Falhou a ferramenta" : "Usou a ferramenta"}:{" "}
            <code className="font-mono text-muted">{toolName}</code>
          </span>
        </div>
        {failed ? (
          <ErrorCard message={errorMsg} />
        ) : running || result === undefined ? (
          <div className="animate-skeleton-in">
            <SkeletonCard lines={opts.skeletonLines} />
          </div>
        ) : (
          <div className="animate-reveal stagger">
            <View result={result} args={args} />
          </div>
        )}
      </div>
    );
  };
  return Comp;
}
