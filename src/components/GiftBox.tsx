function Bow({ className }: { className: string }) {
  return (
    <svg className={`gift-bow ${className}`} viewBox="0 0 120 64" aria-hidden>
      <defs>
        <linearGradient id="bowGold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff1c4" />
          <stop offset="0.45" stopColor="#e3bf72" />
          <stop offset="1" stopColor="#9c6f25" />
        </linearGradient>
      </defs>
      <path d="M60 58 C 30 70, 4 40, 14 22 C 24 4, 52 24, 60 52 Z" fill="url(#bowGold)" />
      <path d="M60 58 C 90 70, 116 40, 106 22 C 96 4, 68 24, 60 52 Z" fill="url(#bowGold)" />
      <ellipse cx="60" cy="56" rx="9" ry="7" fill="#c99a45" />
    </svg>
  );
}

export type GiftState = "idle" | "shaking" | "open";

/** Cadeau en vraie 3D CSS (faces, couvercle, ruban, nœud) qui tourne sur lui-même. */
export default function GiftBox({
  size = 150,
  state = "idle",
  spin = true,
  className = "",
}: {
  size?: number;
  state?: GiftState;
  spin?: boolean;
  className?: string;
}) {
  const cls = ["gift", state === "shaking" && "is-shaking", state === "open" && "is-open", !spin && "is-static", className]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cls} style={{ ["--s" as string]: `${size}px` }} aria-hidden>
      <div className="gift-shadow" />
      <div className="gift-scene">
        <div className="gift-face gift-front" />
        <div className="gift-face gift-back" />
        <div className="gift-face gift-right" />
        <div className="gift-face gift-left" />
        <div className="gift-lid">
          <div className="gift-lid-face gift-lid-front" />
          <div className="gift-lid-face gift-lid-back" />
          <div className="gift-lid-face gift-lid-right" />
          <div className="gift-lid-face gift-lid-left" />
          <div className="gift-lid-top" />
          <Bow className="gift-bow-a" />
          <Bow className="gift-bow-b" />
        </div>
      </div>
    </div>
  );
}
