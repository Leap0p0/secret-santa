import HomeClient from "@/components/HomeClient";
import { getPublicParticipants, getPublicSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

// Seules les données publiques (prénoms, budget, date) sont envoyées au navigateur.
// Les attributions ne quittent le serveur qu'après vérification du code.
export default async function Home() {
  const [participants, settings] = await Promise.all([getPublicParticipants(), getPublicSettings()]);
  return <HomeClient participants={participants} settings={settings} />;
}
