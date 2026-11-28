import Image from "next/image";

/**
 * Registro central de ilustrações. As chaves vêm do banco (rewards.icon, missions.icon,
 * prize_table.symbol) e dos componentes. Toda arte é SVG própria em /public/illustrations.
 */
const ART = {
  // prêmios do catálogo
  truck: "Caminhão de entrega",
  spins: "Pacote de giros",
  coupon: "Cupom de desconto",
  cinema: "Pipoca e ingresso de cinema",
  package: "Caixa de encomenda",
  gift: "Presente de aniversário",
  // missões
  bag: "Sacola de compras",
  review: "Avaliação com estrelas",
  streak: "Calendário com sequência",
  referral: "Indicar amigo",
  target: "Alvo",
  flame: "Chama de sequência",
  // prêmios de jogos / símbolos
  coins: "Moedas de pontos",
  spin: "Giro na roleta",
  bolt: "Multiplicador 2x",
  diamond: "Diamante",
  star: "Estrela",
  clover: "Trevo",
  cherry: "Cerejas",
  bell: "Sino",
  lemon: "Limão",
  crown: "Coroa",
  moon: "Lua",
  // jogos
  "scratch-ticket": "Raspadinha",
  // níveis
  "tier-bronze": "Medalha Bronze",
  "tier-prata": "Medalha Prata",
  "tier-ouro": "Medalha Ouro",
} as const;

export type ArtName = keyof typeof ART;

/** Aliases para chaves antigas / sinônimos vindos dos dados. */
const ALIAS: Record<string, ArtName> = { shipping: "truck", extra_spin: "spin", multiplier: "bolt", points: "coins" };

export function artName(key: string | null | undefined, fallback: ArtName = "gift"): ArtName {
  if (!key) return fallback;
  if (key in ART) return key as ArtName;
  return ALIAS[key] ?? fallback;
}

export function Art({
  name,
  size = 48,
  className = "",
  alt,
  priority,
}: {
  name: string | null | undefined;
  size?: number;
  className?: string;
  /** "" = decorativa */
  alt?: string;
  priority?: boolean;
}) {
  const key = artName(name);
  return (
    <Image
      src={`/illustrations/${key}.svg`}
      alt={alt ?? ART[key]}
      width={size}
      height={size}
      unoptimized
      priority={priority}
      draggable={false}
      className={`pointer-events-none select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

const TIER_KEY: Record<string, ArtName> = { Bronze: "tier-bronze", Prata: "tier-prata", Ouro: "tier-ouro" };

export function TierMedal({ tier, size = 56, className = "" }: { tier: string; size?: number; className?: string }) {
  return <Art name={TIER_KEY[tier] ?? "tier-bronze"} size={size} alt={`Nível ${tier}`} className={className} />;
}

/** Cores por nível (texto e brilho) para combinar com a medalha. */
export const TIER_TONE: Record<string, { text: string; glow: string; ring: string }> = {
  Bronze: { text: "text-[#F0A56B]", glow: "bg-[#CD7F32]", ring: "#CD7F32" },
  Prata: { text: "text-[#E3E6EC]", glow: "bg-[#C7CBD4]", ring: "#C7CBD4" },
  Ouro: { text: "text-gold", glow: "bg-gold", ring: "#F5B83D" },
};
