import clsx from "clsx";

import PictureCard from "@/components/PictureCard";
import { starPath } from "@/components/pricing/geometry";

const EASE =
  "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** What customers can count on. Each picture acts its promise out on hover. */
export default function Promises() {
  return (
    <div className="mt-14 grid w-full gap-5 lg:grid-cols-12">
      <PictureCard
        as="h3"
        href="/blog/why-we-are-building-glisten"
        title="Claims You Can Check"
        description="We don’t invent customers, logos or reviews. If a feature isn’t ready, we say so."
        span="lg:col-span-7"
        picture={<FakeReview />}
      />
      <PictureCard
        as="h3"
        href="/blog/pricing-without-a-free-tier"
        title="Prices We Can Keep"
        description="Free with your own API key, or a flat plan. There’s no free tier that might vanish later."
        span="lg:col-span-5"
        picture={<FlatPrice />}
      />
      <PictureCard
        as="h3"
        href="/privacy"
        title="Your Work Is Yours"
        description="Uploads stay private to you or your team, and the code you generate belongs to you."
        span="lg:col-span-5"
        picture={<Padlock />}
      />
      <PictureCard
        as="h3"
        href="/docs/critic"
        title="You Have the Last Word"
        description="Every suggestion comes with its reason. Fix it yourself, send it to the generator or leave it as it is."
        span="lg:col-span-7"
        picture={<Issues />}
      />
    </div>
  );
}

/** The kind of review we won't write, crossed out. It falls off on hover. */
function FakeReview() {
  return (
    <svg viewBox="0 0 500 240" className="size-full p-4">
      <g
        className={clsx(
          EASE,
          "[transform-box:fill-box] [transform-origin:80%_100%] group-hover:translate-y-10 group-hover:rotate-12 group-hover:opacity-30",
        )}
      >
        <rect
          x="80"
          y="34"
          width="340"
          height="172"
          rx="18"
          className="fill-[#161a38] stroke-blue-200/40"
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={starPath(13)}
            transform={`translate(${122 + i * 32} 72)`}
            fill="#ffd057"
          />
        ))}
        <text x="108" y="122" fontSize="22" className="fill-blue-50">
          “It changed my life!”
        </text>
        <circle cx="124" cy="166" r="16" className="fill-blue-400/50" />
        <text x="152" y="172" fontSize="16" className="fill-slate-300">
          A customer we made up
        </text>
        <path
          d="M66 200L434 40"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-red-400"
        />
      </g>
    </svg>
  );
}

const MONTHS = [50, 125, 200, 275, 350];

/** A price that stays level, over an offer that runs out. */
function FlatPrice() {
  return (
    <svg viewBox="0 0 400 260" className="size-full p-4">
      <path
        d="M50 175H190C230 175 236 236 300 240"
        fill="none"
        strokeWidth="2"
        strokeDasharray="5 7"
        strokeLinecap="round"
        className="stroke-blue-200/50"
      />
      <text x="50" y="162" fontSize="15" className="fill-slate-300">
        A free tier that ends
      </text>
      <path d="M50 90H350" strokeWidth="2" className="stroke-[#ffd057]/60" />
      <path
        d="M50 90H350"
        pathLength={1}
        strokeWidth="3"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-100"
      />
      {MONTHS.map((x, i) => (
        <g key={x} transform={`translate(${x} 90)`}>
          <path
            d={starPath(17)}
            style={{ transitionDelay: `${i * 70}ms` }}
            className={clsx(EASE, "fill-[#ffd057] group-hover:rotate-90")}
          />
        </g>
      ))}
      <text x="50" y="58" fontSize="15" className="fill-slate-100">
        One flat price
      </text>
    </svg>
  );
}

const BODY = [
  [130, 120],
  [200, 120],
  [270, 120],
  [270, 172],
  [270, 224],
  [200, 224],
  [130, 224],
  [130, 172],
];
const BODY_LINE = `M${BODY.map((point) => point.join(" ")).join("L")}Z`;
const SHACKLE = [
  [155, 120],
  [155, 74],
  [174, 44],
  [200, 34],
  [226, 44],
  [245, 74],
  [245, 120],
];

/** A padlock of stars that clicks shut. */
function Padlock() {
  return (
    <svg viewBox="0 0 400 260" className="size-full p-4">
      <g
        className={clsx(
          EASE,
          "-translate-y-4 group-hover:translate-y-0 motion-reduce:translate-y-0",
        )}
      >
        <path
          d={`M${SHACKLE.map((point) => point.join(" ")).join("L")}`}
          fill="none"
          strokeWidth="1.5"
          className="stroke-blue-200/60"
        />
        {SHACKLE.map(([x, y]) => (
          <path
            key={`${x},${y}`}
            d={starPath(9)}
            transform={`translate(${x} ${y})`}
            className="fill-blue-100"
          />
        ))}
      </g>
      <path
        d={BODY_LINE}
        strokeWidth="1.5"
        className="fill-[#12183f] stroke-blue-200/60"
      />
      <path
        d={BODY_LINE}
        fill="none"
        pathLength={1}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-200"
      />
      {BODY.map(([x, y]) => (
        <path
          key={`${x},${y}`}
          d={starPath(9)}
          transform={`translate(${x} ${y})`}
          className="fill-blue-100"
        />
      ))}
      <g transform="translate(200 172)">
        <path
          d={starPath(26)}
          className={clsx(EASE, "fill-[#ffd057] group-hover:rotate-90")}
        />
      </g>
    </svg>
  );
}

const ISSUES = [
  { text: "Low contrast on the price", color: "fill-red-400", done: true },
  { text: "Two buttons compete", color: "fill-yellow-300", done: true },
  { text: "Uneven card padding", color: "fill-blue-300", done: false },
];

/** A critique's issues: two accepted, one left alone. */
function Issues() {
  return (
    <svg viewBox="0 0 500 240" className="size-full p-4">
      {ISSUES.map(({ text, color, done }, i) => (
        <g key={text} transform={`translate(40 ${18 + i * 72})`}>
          <rect
            width="420"
            height="58"
            rx="16"
            className="fill-[#161a38] stroke-blue-200/30"
          />
          <circle cx="32" cy="29" r="14" className={color} />
          <text
            x="32"
            y="34.5"
            fontSize="16"
            fontWeight="600"
            textAnchor="middle"
            className="fill-slate-950"
          >
            {i + 1}
          </text>
          <text x="60" y="35.5" fontSize="19" className="fill-blue-50">
            {text}
          </text>
          <g transform="translate(386 29)">
            <circle
              r="15"
              fill="none"
              strokeWidth="2"
              className="stroke-blue-200/50"
            />
            {done && (
              <path
                d={starPath(19)}
                style={{ transitionDelay: `${i * 90}ms` }}
                className={clsx(EASE, "fill-[#ffd057] group-hover:rotate-90")}
              />
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}
