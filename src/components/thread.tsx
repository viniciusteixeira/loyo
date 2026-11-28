"use client";

import { ComposerPrimitive, MessagePrimitive, ThreadPrimitive, useAui, useAuiState } from "@assistant-ui/react";
import type { TextMessagePartComponent } from "@assistant-ui/react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ChevronRight, Coins, Gamepad2, Gift, Mic, ReceiptText, Sparkles, Square, Target, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { pts } from "@/lib/format";
import { Art, type ArtName } from "./art";
import { useLoyo } from "./loyo-store";
import { CountUp } from "./ui/motion";
import { Coin } from "./ui/primitives";

const CHIPS: { label: string; prompt: string; Icon: LucideIcon }[] = [
  { label: "Meus pontos", prompt: "Quantos pontos tenho?", Icon: Coins },
  { label: "Loja", prompt: "O que posso trocar?", Icon: Gift },
  { label: "Grátis", prompt: "Tem algo grátis?", Icon: Sparkles },
  { label: "Missões", prompt: "Como ganho mais pontos?", Icon: Target },
  { label: "Jogos", prompt: "Quero jogar", Icon: Gamepad2 },
  { label: "Extrato", prompt: "ver extrato", Icon: ReceiptText },
];

const STARTERS: { art: ArtName; title: string; sub: string }[] = [
  { art: "coins", title: "Quantos pontos tenho?", sub: "Saldo, valor e o que vence" },
  { art: "tier-ouro", title: "Em que nível estou?", sub: "Quanto falta para subir" },
  { art: "gift", title: "O que posso trocar?", sub: "Resgate na hora" },
  { art: "target", title: "Como ganho mais pontos?", sub: "Missões da semana" },
];

export function Thread() {
  return (
    <div className="app-backdrop h-dvh w-full">
      <ThreadPrimitive.Root className="relative mx-auto flex h-dvh w-full max-w-[460px] flex-col sm:border-x sm:border-white/[0.06] sm:shadow-[0_0_80px_-20px_rgba(139,92,246,0.25)]">
        <Header />
        <ThreadPrimitive.Viewport className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-4 pt-3">
          <ThreadPrimitive.Empty>
            <Welcome />
          </ThreadPrimitive.Empty>
          <ThreadPrimitive.Messages components={{ UserMessage, AssistantMessage }} />
          <ThreadPrimitive.If running>
            <Typing />
          </ThreadPrimitive.If>
          <div className="min-h-6 flex-1" />
          <ThreadPrimitive.ViewportFooter className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-ink via-ink/95 to-ink/0 px-4 pt-8 pb-[max(14px,env(safe-area-inset-bottom))]">
            <ThreadPrimitive.ScrollToBottom
              className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-card-2/90 px-3 py-1.5 text-[11px] font-medium text-muted shadow-lg backdrop-blur disabled:hidden"
              aria-label="Ir para as novas mensagens"
            >
              <ArrowDown className="size-3.5" /> novas mensagens
            </ThreadPrimitive.ScrollToBottom>
            <Chips />
            <Composer />
          </ThreadPrimitive.ViewportFooter>
        </ThreadPrimitive.Viewport>
      </ThreadPrimitive.Root>
    </div>
  );
}

function Header() {
  const { balance, bump } = useLoyo();
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.06] bg-ink/70 px-4 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <Image src="/mark.svg" alt="" width={34} height={34} priority className="size-[34px] drop-shadow-[0_4px_12px_rgba(139,92,246,0.45)]" />
        </div>
        <div>
          <p className="font-display text-[17px] leading-none font-bold tracking-[-0.02em]">Loyo</p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] leading-none text-muted">
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-mint/60" />
              <span className="relative size-1.5 rounded-full bg-mint" />
            </span>
            assistente de pontos
          </p>
        </div>
      </div>
      <div
        className="flex items-center gap-1.5 rounded-full border border-gold/30 bg-gradient-to-b from-gold/15 to-gold/5 py-1 pr-3 pl-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_14px_-6px_rgba(245,184,61,0.5)]"
        aria-live="polite"
        aria-label="Saldo de pontos"
      >
        <span key={bump} className={bump ? "animate-pop" : ""}>
          <Coin size={22} />
        </span>
        <span className="font-display text-[15px] font-bold text-gold-grad tabular-nums">
          {balance === null ? "…" : <CountUp value={balance} from={balance} duration={800} />}
        </span>
        <span className="text-[11px] font-semibold text-gold/70">pts</span>
      </div>
    </header>
  );
}

function MemberCard() {
  const { name, balance } = useLoyo();
  return (
    <div className="member-card rounded-[24px] p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Image src="/mark.svg" alt="" width={22} height={22} className="size-[22px]" />
          <span className="font-display text-[13px] font-bold tracking-[0.18em] text-white/90 uppercase">Loyo Rewards</span>
        </div>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-white/80 uppercase ring-1 ring-white/15 ring-inset">
          Membro
        </span>
      </div>
      <p className="mt-6 text-[11px] font-medium tracking-wide text-white/60 uppercase">Saldo disponível</p>
      <div className="mt-1 flex items-end gap-1.5">
        <span className="font-display text-[44px] leading-none font-bold tracking-[-0.03em] text-gold-grad tabular-nums">
          {balance === null ? "—" : pts(balance)}
        </span>
        <span className="mb-1 text-sm font-semibold text-gold/80">pts</span>
      </div>
      <div className="mt-6 flex items-end justify-between">
        <div>
          <p className="text-[10px] tracking-[0.16em] text-white/50 uppercase">Titular</p>
          <p className="font-display text-sm font-semibold tracking-[0.12em] text-white uppercase">{name}</p>
        </div>
        <div className="flex -space-x-2">
          <span className="size-7 rounded-full bg-gradient-to-br from-gold-soft to-gold opacity-90" />
          <span className="size-7 rounded-full bg-gradient-to-br from-violet-soft to-violet opacity-80" />
        </div>
      </div>
    </div>
  );
}

function Welcome() {
  const { name } = useLoyo();
  return (
    <div className="flex flex-col pt-3 pb-4">
      <p className="text-sm text-muted">Olá, {name}</p>
      <h1 className="mt-0.5 font-display text-[26px] leading-[1.15] font-bold tracking-[-0.02em]">
        O que vamos <span className="text-gold-grad">conquistar</span> hoje?
      </h1>
      <div className="mt-5 animate-rise">
        <MemberCard />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {STARTERS.map((s, i) => (
          <ThreadPrimitive.Suggestion
            key={s.title}
            prompt={s.title}
            send
            className="surface group animate-rise rounded-[20px] p-3 text-left transition hover:border-violet/40 active:scale-[0.98]"
            style={{ animationDelay: `${80 + i * 50}ms` }}
          >
            <Art name={s.art} size={40} alt="" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105" />
            <p className="mt-2.5 text-[13.5px] leading-snug font-semibold">{s.title}</p>
            <p className="mt-0.5 text-[11px] text-dim">{s.sub}</p>
          </ThreadPrimitive.Suggestion>
        ))}
      </div>
      <ThreadPrimitive.Suggestion
        prompt="Quero jogar"
        send
        className="group relative mt-2.5 flex animate-rise items-center gap-3 overflow-hidden rounded-[20px] border border-violet/25 bg-gradient-to-r from-violet/25 via-violet/10 to-gold/10 p-3 pr-4 text-left transition hover:border-violet/50 active:scale-[0.99]"
        style={{ animationDelay: "300ms" }}
      >
        <div className="relative flex h-12 w-[84px] shrink-0 items-center">
          <Art name="spin" size={48} alt="" className="absolute left-0 transition-transform duration-500 group-hover:rotate-45" />
          <Art name="scratch-ticket" size={42} alt="" className="absolute left-9 top-1 rotate-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold">Jogos de hoje</p>
          <p className="text-[11px] text-muted">Roleta, caixas e raspadinha grátis</p>
        </div>
        <ChevronRight className="size-4 text-violet-soft transition group-hover:translate-x-0.5" />
      </ThreadPrimitive.Suggestion>
    </div>
  );
}

/** Markdown mínimo que os modelos costumam mandar: **negrito**, *itálico* e listas com "- ". */
function renderInline(line: string, key: number) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span key={key}>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="font-semibold text-white">
            {p.slice(2, -2)}
          </strong>
        ) : (
          p.replace(/(^|\s)\*([^*\s][^*]*)\*/g, "$1$2").replace(/^#+\s*/, "")
        ),
      )}
    </span>
  );
}

const Text: TextMessagePartComponent = ({ text }) => {
  const lines = text.trim().split("\n");
  return (
    <div className="animate-text-in space-y-1.5">
      {lines.map((l, i) =>
        /^\s*[-•*]\s+/.test(l) ? (
          <p key={i} className="flex gap-2 pl-1">
            <span className="mt-[9px] size-1 shrink-0 rounded-full bg-violet-soft" />
            {renderInline(l.replace(/^\s*[-•*]\s+/, ""), i)}
          </p>
        ) : l.trim() ? (
          <p key={i}>{renderInline(l, i)}</p>
        ) : null,
      )}
    </div>
  );
};

function UserMessage() {
  return (
    <MessagePrimitive.Root className="mb-3 flex justify-end animate-bubble-r">
      <div className="max-w-[82%] rounded-[20px] rounded-br-md bg-gradient-to-b from-[#9670FF] to-[#7C4DEB] px-3.5 py-2 text-[14.5px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_18px_-8px_rgba(139,92,246,0.7)]">
        <MessagePrimitive.Parts components={{ Text }} />
      </div>
    </MessagePrimitive.Root>
  );
}

function Avatar() {
  return (
    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-white/[0.04] ring-1 ring-white/10">
      <Image src="/mark.svg" alt="" width={20} height={20} className="size-5" />
    </span>
  );
}

type LitePart = { type: string; text?: string };
const isVisiblePart = (p: LitePart) => (p.type === "text" && !!p.text?.trim()) || p.type === "tool-call";

function AssistantMessage() {
  // enquanto o modelo pensa ou entre o card e o texto, os "digitando" ficam DENTRO da mensagem (um avatar só)
  const waiting = useAuiState((s) => {
    if (!s.thread.isRunning || !s.message.isLast) return false;
    const visible = (s.message.parts as readonly LitePart[]).filter(isVisiblePart);
    return visible.length === 0 || visible[visible.length - 1].type !== "text";
  });
  return (
    <MessagePrimitive.Root className="mb-4 flex gap-2.5 animate-rise">
      <Avatar />
      <div className="min-w-0 flex-1 pt-1 text-[14.5px] leading-relaxed text-white/90">
        <MessagePrimitive.Parts components={{ Text }} />
        {waiting && <TypingDots />}
        <MessagePrimitive.Error>
          <p className="mt-1 rounded-xl border border-rose/30 bg-rose/10 px-3 py-2 text-xs text-rose">
            O modelo não respondeu agora. Tente de novo em instantes.
          </p>
        </MessagePrimitive.Error>
      </div>
    </MessagePrimitive.Root>
  );
}

function TypingDots() {
  return (
    <div className="typing surface-2 mt-1 inline-flex animate-skeleton-in gap-1 rounded-2xl px-3.5 py-3" aria-label="Digitando">
      <span className="size-1.5 rounded-full bg-violet-soft" />
      <span className="size-1.5 rounded-full bg-violet-soft" />
      <span className="size-1.5 rounded-full bg-violet-soft" />
    </div>
  );
}

/** Só aparece no instante entre enviar e a mensagem do assistente existir. */
function Typing() {
  const lastIsUser = useAuiState((s) => s.thread.messages.at(-1)?.role === "user");
  if (!lastIsUser) return null;
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <Avatar />
      <TypingDots />
    </div>
  );
}

function Chips() {
  return (
    <div className="no-scrollbar -mx-4 mb-2.5 flex gap-1.5 overflow-x-auto px-4">
      {CHIPS.map(({ label, prompt, Icon }) => (
        <ThreadPrimitive.Suggestion
          key={label}
          prompt={prompt}
          send
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-card/80 px-3 py-1.5 text-[12.5px] font-medium text-white/90 backdrop-blur transition hover:border-violet/50 hover:bg-card-2 active:scale-95"
        >
          <Icon className="size-3.5 text-violet-soft" aria-hidden />
          {label}
        </ThreadPrimitive.Suggestion>
      ))}
    </div>
  );
}

function Composer() {
  return (
    <ComposerPrimitive.Root className="surface flex items-end gap-1.5 rounded-[22px] p-1.5 pl-4 transition focus-within:border-violet/50 focus-within:shadow-[0_0_0_4px_rgba(139,92,246,0.12)]">
      <ComposerPrimitive.Input
        rows={1}
        autoFocus
        placeholder="Pergunte sobre seus pontos…"
        className="max-h-28 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-[15px] outline-none placeholder:text-dim"
      />
      <MicButton />
      <ThreadPrimitive.If running={false}>
        <ComposerPrimitive.Send
          className="btn-primary grid size-10 shrink-0 place-items-center rounded-2xl text-white transition active:scale-95 disabled:bg-none disabled:bg-white/[0.06] disabled:text-dim disabled:shadow-none"
          aria-label="Enviar"
        >
          <ArrowUp className="size-[18px]" strokeWidth={2.6} />
        </ComposerPrimitive.Send>
      </ThreadPrimitive.If>
      <ThreadPrimitive.If running>
        <ComposerPrimitive.Cancel className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-white" aria-label="Parar">
          <Square className="size-3.5 fill-current" />
        </ComposerPrimitive.Cancel>
      </ThreadPrimitive.If>
    </ComposerPrimitive.Root>
  );
}

/* Web Speech API (pt-BR) preenchendo o campo */
type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function MicButton() {
  const aui = useAui();
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<SpeechRec | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  if (!supported) return null;

  function toggle() {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "pt-BR";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      const text = Array.from(e.results)
        .map((res) => res[0].transcript)
        .join("");
      aui.composer().setText(text);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`grid size-10 shrink-0 place-items-center rounded-2xl transition ${listening ? "animate-pulse bg-rose text-white" : "text-muted hover:bg-white/[0.06] hover:text-white"}`}
      aria-label={listening ? "Parar de ouvir" : "Falar"}
      title="Falar (pt-BR)"
    >
      <Mic className="size-[18px]" />
    </button>
  );
}
