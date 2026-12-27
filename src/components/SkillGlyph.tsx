/** Small drawings for the skill tiles, in the order of `skillGroups`. Parts pop in one by one (`.g-pop`). */
const at = (i: number) => ({ "--i": i }) as React.CSSProperties;

const POINTS = [
  [18, 66, 0], [30, 48, 0], [38, 72, 0], [50, 58, 0], [26, 80, 0], [58, 78, 0], [44, 38, 0],
  [82, 22, 1], [96, 40, 1], [104, 18, 1], [118, 34, 1], [90, 56, 1], [124, 54, 1], [110, 60, 1],
] as const;

const DRAWINGS = [
  // two classes and the line that separates them
  <g key="ml">
    {POINTS.map(([x, y, c], i) => (
      <circle key={i} className={`g-pop ${c ? "fill-accent" : "fill-hud"}`} style={at(i)} cx={x} cy={y} r="4" />
    ))}
    <path className="g-pop stroke-fg/60" style={at(15)} d="M34 14 104 88" strokeDasharray="5 5" />
  </g>,
  // an aircraft inside its detection box
  <g key="cv">
    <path className="g-pop fill-accent" style={at(1)} d="M70 26l5 15 27 9v5l-27-4-2 15 8 6v4l-11-3-11 3v-4l8-6-2-15-27 4v-5l27-9z" />
    {["M28 28V14H44", "M112 28V14H96", "M28 74V88H44", "M112 74V88H96"].map((d, i) => (
      <path key={d} className="g-pop stroke-hud" style={at(5 + i)} d={d} />
    ))}
  </g>,
  // a route through waypoints
  <g key="robotics">
    <path className="g-pop stroke-hud/60" style={at(0)} d="M14 78C34 40 50 86 70 56S96 14 126 24" strokeDasharray="5 5" />
    {[[14, 78], [44, 65], [70, 56], [92, 30]].map(([x, y], i) => (
      <circle key={x} className="g-pop fill-hud" style={at(2 + i * 2)} cx={x} cy={y} r="4.5" />
    ))}
    <path className="g-pop fill-accent" style={at(10)} d="M134 21l-20-7 5 11-7 9z" />
  </g>,
  // a page taking shape
  <g key="web">
    <rect className="g-pop stroke-hud" style={at(0)} x="16" y="14" width="108" height="74" rx="7" />
    <path className="g-pop stroke-hud" style={at(1)} d="M16 32H124" />
    <rect className="g-pop fill-accent" style={at(4)} x="27" y="43" width="34" height="34" rx="3" />
    {[[72, 46, 40], [72, 58, 30], [72, 70, 36]].map(([x, y, w], i) => (
      <path key={y} className="g-pop stroke-fg/60" style={at(6 + i * 2)} d={`M${x} ${y}h${w}`} />
    ))}
  </g>,
];

export function SkillGlyph({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 140 100" fill="none" strokeWidth="2" className="w-28 shrink-0" aria-hidden="true">
      {DRAWINGS[index % DRAWINGS.length]}
    </svg>
  );
}
