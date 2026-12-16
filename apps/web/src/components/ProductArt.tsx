import type { Step } from "@routinefit/core";

// Generic, clearly-illustrated pack shapes per step. Used until a real product photo we have the
// right to use is added (see data/README.md). Decorative only: the product name is in the text.

export const STEP_COLOURS: Record<Step, { bg: string; pack: string }> = {
  cleanser: { bg: "bg-sky", pack: "#7dd3fc" },
  moisturiser: { bg: "bg-butter", pack: "#fcd34d" },
  sunscreen: { bg: "bg-coral", pack: "#fdba74" },
  serum: { bg: "bg-pink", pack: "#f0abfc" },
  spot: { bg: "bg-lime", pack: "#bef264" },
};

const INK = "#17111f";

function Label({ x, y, w, h, text }: { x: number; y: number; w: number; h: number; text: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill="#fff" stroke={INK} strokeWidth={2.5} />
      <text
        x={x + w / 2}
        y={y + h / 2 + 4}
        textAnchor="middle"
        fontSize={text.length > 8 ? 7.5 : text.length > 6 ? 9 : 11}
        fontWeight={800}
        fill={INK}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {text}
      </text>
    </g>
  );
}

export function ProductArt({
  step,
  brand,
  className = "",
}: {
  step: Step;
  brand: string;
  className?: string;
}) {
  const fill = STEP_COLOURS[step].pack;
  const label = brand.length > 9 ? brand.slice(0, 8) + "…" : brand;
  const s = { fill, stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      {step === "cleanser" && (
        <g>
          <path d="M76 22h16" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <rect x={44} y={18} width={34} height={9} rx={3} {...s} fill="#fff" />
          <rect x={51} y={27} width={18} height={14} {...s} fill="#fff" />
          <rect x={33} y={40} width={54} height={66} rx={12} {...s} />
          <Label x={39} y={60} w={42} h={26} text={label} />
        </g>
      )}
      {step === "moisturiser" && (
        <g>
          <rect x={22} y={46} width={76} height={54} rx={12} {...s} />
          <rect x={20} y={32} width={80} height={18} rx={6} {...s} fill="#fff" />
          <Label x={34} y={62} w={52} h={24} text={label} />
        </g>
      )}
      {(step === "sunscreen" || step === "spot") && (
        <g transform={step === "spot" ? "translate(12 14) scale(0.8)" : undefined}>
          <rect x={36} y={14} width={48} height={9} rx={2} {...s} fill="#fff" />
          <path d="M37 23h46l6 70c-18 8-40 8-58 0z" {...s} />
          <rect x={46} y={92} width={28} height={16} rx={4} {...s} fill="#fff" />
          <Label x={41} y={46} w={38} h={26} text={label} />
        </g>
      )}
      {step === "serum" && (
        <g>
          <ellipse cx={60} cy={20} rx={9} ry={10} {...s} fill="#fff" />
          <rect x={49} y={28} width={22} height={11} rx={2} {...s} fill="#fff" />
          <rect x={38} y={39} width={44} height={67} rx={10} {...s} />
          <Label x={43} y={60} w={34} h={26} text={label} />
        </g>
      )}
    </svg>
  );
}
