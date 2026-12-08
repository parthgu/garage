/**
 * The Garage logo.
 *
 * The G is the owner's mark: a wide, hard-slanted G with one rounded shoulder, bar ends cut
 * on the diagonal and an arrow-like spur. The rest of the word is lettering drawn for it
 * from the same parts - the same slant (28 degrees), stroke weights, rounded top-left corner,
 * cut bar ends and wedge-shaped cross strokes - so "GARAGE" is the mark and five letters
 * built to stand next to it, not a typeface.
 *
 * Each letter is designed upright in a 248-unit-tall box and then slanted; the paths below
 * are the slanted result. They take the current text colour.
 */

/** the G on its own: the mark, and the first and fifth letters of the word */
const MARK =
  "M191.0,0 L470.0,0 L398.0,57 L196.3,57 Q174.3,57 165.3,74 L102.8,189 L281.0,189 L208.0,240.5 Q198.0,248 184.0,248 L0.0,248 L103.9,52 C120.9,20 154.8,0 191.0,0 Z M203.0,109 L416.2,109 L343.0,248 L272.0,248 L321.1,153.5 Z";
const MARK_WIDTH = 474.5;

const WORD =
  "M191.0,0 L470.0,0 L398.0,57 L196.3,57 Q174.3,57 165.3,74 L102.8,189 L281.0,189 L208.0,240.5 Q198.0,248 184.0,248 L0.0,248 L103.9,52 C120.9,20 154.8,0 191.0,0 Z M203.0,109 L416.2,109 L343.0,248 L272.0,248 L321.1,153.5 Z M377.0,248 L480.9,52 C497.9,20 531.8,0 568.0,0 L830.5,0 L699.0,248 L627.0,248 L728.3,57 L573.3,57 Q551.3,57 542.3,74 L450.0,248 Z M545.9,118 L695.9,118 L671.5,164 Z M733.0,248 L836.9,52 C853.9,20 887.8,0 924.0,0 L1186.5,0 L1120.8,124 L1060.4,170 L1029.4,170 L1055.0,248 L976.0,248 L950.4,170 L847.4,170 L806.0,248 Z M929.3,57 Q907.3,57 898.3,74 L877.6,113 L1054.6,113 L1084.3,57 Z M1089.0,248 L1192.9,52 C1209.9,20 1243.8,0 1280.0,0 L1542.5,0 L1411.0,248 L1339.0,248 L1440.3,57 L1285.3,57 Q1263.3,57 1254.3,74 L1162.0,248 Z M1257.9,118 L1407.9,118 L1383.5,164 Z M1636.0,0 L1915.0,0 L1843.0,57 L1641.3,57 Q1619.3,57 1610.3,74 L1547.8,189 L1726.0,189 L1653.0,240.5 Q1643.0,248 1629.0,248 L1445.0,248 L1548.9,52 C1565.9,20 1599.8,0 1636.0,0 Z M1648.0,109 L1861.2,109 L1788.0,248 L1717.0,248 L1766.1,153.5 Z M2013.0,0 L2265.5,0 L2193.3,57 L2018.3,57 Q1996.3,57 1987.3,74 L1926.3,189 L2165.3,189 L2092.5,240.5 Q2082.0,248 2068.0,248 L1822.0,248 L1925.9,52 C1942.9,20 1976.8,0 2013.0,0 Z M1990.9,118 L2156.9,118 L2098.1,163 Z";
const WORD_WIDTH = 2265.5;

const HEIGHT = 248;

/** "GARAGE", in the logo's own lettering. Sized by its height: give it an `h-*` class. */
export function Wordmark({ className = "h-[1.125rem]" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${WORD_WIDTH} ${HEIGHT}`} className={`block w-auto ${className}`} role="img" aria-label="Garage">
      <path d={WORD} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** The G alone, for where the whole word does not fit. */
export function Mark({ className = "h-5" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${MARK_WIDTH} ${HEIGHT}`} className={`block w-auto ${className}`} role="img" aria-label="Garage">
      <path d={MARK} fill="currentColor" />
    </svg>
  );
}
