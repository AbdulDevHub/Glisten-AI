import { starPath } from "@/components/pricing/geometry";

/** An outlined constellation, shown where scores will be. */
export default function FirstStar() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 220"
      className="w-full max-w-md self-center"
    >
      <path
        d="M30 180 130 130 235 145 350 45"
        fill="none"
        strokeDasharray="2 9"
        strokeLinecap="round"
        strokeWidth="2.5"
        className="stroke-blue-100/50"
      />
      {["30 180", "130 130", "235 145"].map((place) => (
        <path
          key={place}
          d={starPath(13)}
          transform={`translate(${place})`}
          strokeWidth="1.5"
          className="fill-[#141b5c] stroke-blue-100/70"
        />
      ))}
      <path
        d={starPath(30)}
        transform="translate(350 45)"
        strokeWidth="2"
        className="fill-[#141b5c] stroke-[#ffd057]"
      />
    </svg>
  );
}
