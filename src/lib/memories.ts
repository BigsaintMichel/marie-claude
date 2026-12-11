export const SECRET_CODE = "13/09/26";

export function isValidSecretCode(input: string): boolean {
  const cleaned = input.trim().replace(/\s+/g, "");
  const normalizedTarget = SECRET_CODE.replace(/\//g, "");
  return cleaned === SECRET_CODE || cleaned === normalizedTarget;
}

/**
 * Parametric winding path in the XZ plane.
 * Spawn is near z = 12, walking toward negative Z up to the floral gazebo at z = -92.
 */
export function getPathX(z: number): number {
  return Math.sin(z * 0.055) * 4.2 + Math.cos(z * 0.025) * 1.4;
}

export function getPathTangentAngle(z: number): number {
  const dx =
    Math.cos(z * 0.055) * 4.2 * 0.055 - Math.sin(z * 0.025) * 1.4 * 0.025;
  return Math.atan2(dx, -1);
}

/**
 * Sculpted undulating terrain height (flat on the stone path and gazebo clearing,
 * gently rising into romantic hills on both sides and dipping into a moonlit pond).
 */
export function getTerrainHeight(x: number, z: number): number {
  const pathX = getPathX(z);
  const distFromPath = Math.abs(x - pathX);
  const gazeboDist = Math.hypot(x - getPathX(-92), z - -92);

  // Keep path & gazebo completely flat
  const pathMask = Math.min(1, Math.max(0, (distFromPath - 3.0) / 5.5));
  const gazeboMask = Math.min(1, Math.max(0, (gazeboDist - 6.8) / 5.0));
  const mask = pathMask * gazeboMask;

  // Gentle moonlit pond depression on the right side around z = -38..-68
  const pondDist = Math.hypot(x - (pathX + 12.5), (z + 52) * 0.55);
  if (pondDist < 10.5 && x > pathX + 3.2) {
    const pondFactor = Math.cos((pondDist / 10.5) * (Math.PI / 2));
    return -1.35 * pondFactor * mask;
  }

  const hill1 = Math.sin(x * 0.09 + 0.8) * Math.cos(z * 0.065) * 2.4;
  const hill2 = Math.sin(x * 0.17 - z * 0.11) * 0.75;
  const sideRise = Math.max(0, distFromPath - 8) * 0.22;

  return (hill1 + hill2 + sideRise) * mask;
}

export type MemoryStepLayout =
  | "text-only"
  | "screenshot"
  | "photo-video"
  | "single-photo"
  | "final";

export interface MemoryStep {
  id: number;
  label: string;
  title: string;
  subtitle: string;
  text: string;
  handwrittenText?: string;
  layout: MemoryStepLayout;
  mediaIndices: number[];
  position: [number, number, number];
  isGazebo?: boolean;
}

const STEP_Z_POSITIONS = [0, -18, -36, -54, -72, -92] as const;

export const MEMORY_STEPS: MemoryStep[] = [
  {
    id: 0,
    label: "Chapitre I",
    title: "Là où tout a commencé",
    subtitle: "Le premier regard",
    text: "La toute première fois que je t'ai parlé, j'ai immédiatement flashé sur toi. C'était pendant ton interview que j'ai réalisée avec ma collègue, et juste après au garba politique...",
    layout: "single-photo",
    mediaIndices: [0],
    position: [getPathX(STEP_Z_POSITIONS[0]), 0, STEP_Z_POSITIONS[0]],
  },
  {
    id: 1,
    label: "Chapitre II",
    title: "Ce qui nous lie vraiment",
    subtitle: "L'essentiel",
    text: "Ces derniers temps, la distance et les incompréhensions nous ont éloignés. Mais n'oublie jamais cette nuit où tu as pleuré d'amour pour moi, parce que j'étais le premier homme à te faire vivre le véritable amour. Ce que nous avons est rare et précieux.",
    layout: "text-only",
    mediaIndices: [],
    position: [getPathX(STEP_Z_POSITIONS[1]), 0, STEP_Z_POSITIONS[1]],
  },
  {
    id: 2,
    label: "Chapitre III",
    title: "Le jour où tu as dit oui",
    subtitle: "Le début de notre histoire",
    text: "Souviens-toi de ce message. Le moment où tu as accepté de sortir avec moi. C'était le début de notre histoire.",
    layout: "screenshot",
    mediaIndices: [1],
    position: [getPathX(STEP_Z_POSITIONS[2]), 0, STEP_Z_POSITIONS[2]],
  },
  {
    id: 3,
    label: "Chapitre IV",
    title: "Nos 1 mois",
    subtitle: "Un si beau sourire",
    text: "Notre cadeau pour nos 1 mois de relation, et ce moment où tu le coupais avec le sourire.",
    layout: "photo-video",
    mediaIndices: [2, 3],
    position: [getPathX(STEP_Z_POSITIONS[3]), 0, STEP_Z_POSITIONS[3]],
  },
  {
    id: 4,
    label: "Chapitre V",
    title: "Une attention pour toi",
    subtitle: "Des roses pour toi",
    text: "Parce que tu mérites toutes les attentions du monde, je te tends ces fleurs pour mettre nos différends de côté.",
    layout: "single-photo",
    mediaIndices: [4],
    position: [getPathX(STEP_Z_POSITIONS[4]), 0, STEP_Z_POSITIONS[4]],
  },
  {
    id: 5,
    label: "Le Final",
    title: "Sous les étoiles",
    subtitle: "Kiosque fleuri",
    text: "Ma maman t'apprécie et t'aime énormément, et moi aussi. Je veux vraiment qu'on puisse arranger les choses. Je veux te faire pleurer, mais uniquement de joie.",
    handwrittenText:
      "Je ne veux pas d'une femme parfaite, je veux une femme qui évolue, qui me soutient, qui s'intéresse à moi et que j'aime. Je veux ma femme, ma princesse, ma loveuse, ma Marie-Claude. Un roi n'a qu'une reine, un chevalier protège sa dame. Je t'aime.",
    layout: "final",
    mediaIndices: [5],
    position: [getPathX(STEP_Z_POSITIONS[5]), 0, STEP_Z_POSITIONS[5]],
    isGazebo: true,
  },
];

export const SPAWN_POSITION: [number, number, number] = [
  getPathX(12),
  0,
  12,
];

export async function sendTelegramNotification(message: string): Promise<void> {
  try {
    await fetch("/api/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
  } catch {
    // Non-blocking notification
  }
}
