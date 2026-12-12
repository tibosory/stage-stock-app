/** Coordonnées page → pourcentage. Indépendant du sous-vue (cap, remplissage). */

export type BoitePad = { x: number; y: number; w: number; h: number };

export function percentDepuisPage(
  pageX: number,
  pageY: number,
  box: BoitePad,
  vertical: boolean
): number {
  const w = Math.max(1, box.w);
  const h = Math.max(1, box.h);
  const p = vertical ? (100 * (box.y + h - pageY)) / h : (100 * (pageX - box.x)) / w;
  if (!Number.isFinite(p)) return 0;
  return Math.max(0, Math.min(100, p));
}

export function xyDepuisPage(
  pageX: number,
  pageY: number,
  box: BoitePad
): { xPct: number; yPct: number } {
  return {
    xPct: percentDepuisPage(pageX, pageY, box, false),
    yPct: percentDepuisPage(pageX, pageY, box, true),
  };
}
