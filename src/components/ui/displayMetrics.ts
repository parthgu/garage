/** type settings of the giant model words, and of the small copy of the word in the viewer's corner */
export const WORD_STYLE = { fontWeight: 700, fontStyle: "italic", letterSpacing: "-0.03em" } as const;

/**
 * Vertical metrics of the display face as the giant words are set (bold italic), as fractions of the
 * font size: the cap height, and where the baseline sits in a `line-height: 1` box.
 * The giant words are placed by their baseline and sized by their cap height.
 */
export function displayMetrics(family: string) {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `italic 700 100px ${family}`;
  const m = ctx.measureText("M");
  const capRatio = (m.actualBoundingBoxAscent || 70) / 100;
  const ascent = (m.fontBoundingBoxAscent || 90) / 100;
  const descent = (m.fontBoundingBoxDescent || 25) / 100;
  return { capRatio, baselineRatio: (1 - (ascent + descent)) / 2 + ascent };
}
