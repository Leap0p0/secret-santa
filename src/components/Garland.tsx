"use client";

import { useEffect, useState } from "react";

const COLORS = ["#ef4a62", "#f5dfa4", "#3fd18f", "#ffffff", "#d8b062"];

/**
 * Guirlande lumineuse : deux festons dessinés en SVG + ampoules qui scintillent
 * en décalé. Le nombre d'ampoules s'adapte à la largeur de l'écran.
 */
export default function Garland() {
  const [count, setCount] = useState(14);

  useEffect(() => {
    const update = () => setCount(window.innerWidth < 640 ? 10 : window.innerWidth < 1024 ? 16 : 22);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const SAG = 38; // creux du feston en px
  const swags = 2;
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count; // 0..1 sur toute la largeur
    const local = (t * swags) % 1; // position dans le feston
    const y = 4 * SAG * local * (1 - local); // parabole
    return { left: t * 100, top: y, color: COLORS[i % COLORS.length], delay: (i % 5) * 0.37 + (i % 3) * 0.21 };
  });

  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 select-none">
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 80">
        {Array.from({ length: swags }, (_, s) => {
          const x0 = (s * 100) / swags;
          const x1 = ((s + 1) * 100) / swags;
          return (
            <path
              key={s}
              d={`M ${x0} 0 Q ${(x0 + x1) / 2} ${SAG * 2} ${x1} 0`}
              fill="none"
              stroke="#0b2a1f"
              strokeWidth="1.4"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      {bulbs.map((b, i) => (
        <span
          key={i}
          className="absolute -translate-x-1/2"
          style={{ left: `${b.left}%`, top: b.top }}
        >
          <span className="mx-auto block h-1.5 w-1.5 rounded-sm bg-[#1a3b2f]" />
          <span
            className="block h-4 w-2.5 animate-twinkle rounded-full sm:h-5 sm:w-3"
            style={{
              background: `radial-gradient(circle at 40% 30%, #fff 0%, ${b.color} 45%, ${b.color} 100%)`,
              boxShadow: `0 0 12px 3px ${b.color}, 0 0 28px 6px ${b.color}55`,
              animationDelay: `${b.delay}s`,
            }}
          />
        </span>
      ))}
    </div>
  );
}
