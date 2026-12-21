import { dust, starPath } from "@/components/pricing/geometry";

/** An A and a K, with the A's peak as the bright star. */
const STARS = [
  [118, 60],
  [94, 122],
  [70, 190],
  [142, 122],
  [166, 190],
  [214, 60],
  [214, 128],
  [214, 190],
  [288, 60],
  [288, 190],
];
const LINES =
  "M70 190L118 60L166 190M94 122H142M214 60V190M288 60L214 128L288 190";
const DUST = dust(34, 360, 250);

/** The maker's initials as a constellation. */
export default function Monogram({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 360 250" className={className}>
      {DUST.map(({ x, y, size }) => (
        <path
          key={`${x},${y}`}
          d={starPath(size)}
          transform={`translate(${x} ${y})`}
          className="fill-blue-100/30"
        />
      ))}
      <path
        d={LINES}
        fill="none"
        className="stroke-blue-200/60"
        strokeWidth="1.5"
      />
      <path
        d={LINES}
        fill="none"
        pathLength={1}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-200"
      />
      {STARS.map(([x, y], i) => (
        <path
          key={`${x},${y}`}
          d={starPath(i === 0 ? 20 : 9)}
          transform={`translate(${x} ${y})`}
          className={i === 0 ? "fill-[#ffd057]" : "fill-blue-100"}
        />
      ))}
    </svg>
  );
}
