import { useId } from "react";

/** Half of a ring around the planet: the far half goes behind, the near in front. */
function Ring({ near }: { near?: boolean }) {
  const half = (rx: number, ry: number) =>
    `M${150 - rx} 130A${rx} ${ry} 0 0 ${near ? 0 : 1} ${150 + rx} 130`;
  return (
    <g fill="none">
      <path d={half(134, 35)} stroke="#f7d9a8" strokeWidth="15" />
      <path d={half(118, 30)} stroke="#c98f6a" strokeWidth="9" />
      <path d={half(105, 26)} stroke="#ffe9c4" strokeWidth="10" />
    </g>
  );
}

/** The planet on the sample page. */
export default function Saturn({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden viewBox="0 0 300 260" className={className}>
      <defs>
        <radialGradient id={`${id}shade`} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#3a1450" stopOpacity="0.72" />
        </radialGradient>
        <clipPath id={`${id}ball`}>
          <circle cx="150" cy="130" r="84" />
        </clipPath>
      </defs>
      <g transform="rotate(-18 150 130)">
        <Ring />
        <g clipPath={`url(#${id}ball)`}>
          <path fill="#f4b266" d="M60 40h180v180H60Z" />
          <path fill="#ffdba3" d="M60 66q90 14 180 0v20q-90 14-180 0Z" />
          <path fill="#e58f55" d="M60 98q90 14 180 0v12q-90 14-180 0Z" />
          <path fill="#ffcf8c" d="M60 118q90 14 180 0v22q-90 14-180 0Z" />
          <path fill="#d97b50" d="M60 172q90 14 180 0v14q-90 14-180 0Z" />
          {/* The ring's shadow. */}
          <path
            fill="none"
            stroke="#5b2350"
            strokeOpacity="0.45"
            strokeWidth="16"
            d="M40 142A112 30 0 0 0 260 142"
          />
          <circle cx="150" cy="130" r="84" fill={`url(#${id}shade)`} />
        </g>
        <Ring near />
      </g>
    </svg>
  );
}
