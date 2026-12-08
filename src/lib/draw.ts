import "server-only";
import { randomInt } from "node:crypto";
import type { PublicParticipant } from "./types";

export interface Pair {
  giver: number;
  receiver: number;
}

/** Mélange de Fisher-Yates avec un générateur cryptographique. */
function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Tirage prof -> élève et élève -> prof.
 * Chaque prof offre à un élève différent, chaque élève offre à un prof différent :
 * tout le monde offre exactement un cadeau et en reçoit exactement un.
 * Bonus : on évite les échanges « en miroir » (A offre à B et B offre à A),
 * sinon recevoir son cadeau trahirait immédiatement son propre Secret Santa.
 */
export function computeDraw(participants: PublicParticipant[]): Pair[] {
  const profs = participants.filter((p) => p.role === "prof").map((p) => p.id);
  const eleves = participants.filter((p) => p.role === "eleve").map((p) => p.id);

  if (profs.length === 0 || profs.length !== eleves.length) {
    throw new Error("Il faut autant de professeurs que d'élèves pour respecter les règles du tirage.");
  }

  const avoidMirror = profs.length >= 2;

  // Échantillonnage par rejet : chaque tirage valide a exactement la même probabilité.
  for (let attempt = 0; attempt < 10_000; attempt++) {
    const profToEleve = shuffle(eleves); // profs[i] offre à profToEleve[i]
    const eleveToProf = shuffle(profs); // eleves[j] offre à eleveToProf[j]

    const mirror = profs.some((prof, i) => {
      const eleve = profToEleve[i];
      return eleveToProf[eleves.indexOf(eleve)] === prof;
    });
    if (avoidMirror && mirror) continue;

    return [
      ...profs.map((giver, i) => ({ giver, receiver: profToEleve[i] })),
      ...eleves.map((giver, j) => ({ giver, receiver: eleveToProf[j] })),
    ];
  }
  throw new Error("Impossible de générer un tirage valide.");
}
