import { m4 } from "./m4/manifest";

/** The car currently on show. More cars later: add a manifest and switch here (or by route). */
export const car = m4;

export const partById = new Map(car.parts.map((p) => [p.id, p]));

export function infoForPart(partId: string | null | undefined) {
  if (!partId) return undefined;
  const infoId = partById.get(partId)?.info;
  return infoId ? car.info[infoId] : undefined;
}
