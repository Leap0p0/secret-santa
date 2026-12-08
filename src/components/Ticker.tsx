const LINES = [
  "Opération prospection de Noël",
  "Objectif : 100 % de satisfaction client",
  "Budget limité, négociation interdite",
  "Même la méthode SONCASE ne révélera pas ton Secret Santa",
  "Mission commerciale confidentielle",
  "Les profs aussi ont des objectifs à atteindre",
  "Relance client autorisée jusqu'au 24 décembre",
  "Aucune objection acceptée",
];

/** Bandeau défilant façon « ticker » de salle des marchés, version Noël. */
export default function Ticker() {
  const items = [...LINES, ...LINES];
  return (
    <div className="relative z-10 overflow-hidden border-y border-gold/20 bg-black/25 py-3 backdrop-blur-sm">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-night to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-night to-transparent" />
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
        {items.map((line, i) => (
          <span key={i} className="flex items-center gap-10 text-xs font-medium uppercase tracking-[0.22em] text-snow/75 sm:text-sm">
            {line}
            <span className="text-gold">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
