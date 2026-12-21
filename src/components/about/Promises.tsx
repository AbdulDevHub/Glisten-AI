import clsx from "clsx";

import PictureCard from "@/components/PictureCard";
import { starPath } from "@/components/pricing/geometry";
import { REPO_URL } from "@/content/about";

const EASE =
  "transition duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** How Glisten is run. Each picture acts its promise out on hover. */
export default function Promises() {
  return (
    <div className="mt-14 grid w-full gap-5 lg:grid-cols-12">
      <PictureCard
        as="h3"
        href="/blog/why-we-are-building-glisten"
        title="Honest Copy"
        description="No invented customers, logos or reviews. If something is planned and not ready, we say so."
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
        href={REPO_URL}
        title="Built in the Open"
        description="The code is public on GitHub, commit by commit. The galaxy above is drawn from it."
        span="lg:col-span-7"
        picture={<Commits />}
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

/** Real commits from the repository. Long messages are cut short. */
const LOG = [
  { text: "Initial commit", when: "Apr 2024" },
  { text: "Upgrade to Next 16", when: "Nov 2026" },
  { text: "Add design critic", when: "Nov 2026" },
  { text: "Add the component generator", when: "Dec 2026" },
];

function Commits() {
  return (
    <svg viewBox="0 0 500 240" className="size-full p-4">
      <path d="M40 36V204" strokeWidth="2" className="stroke-blue-200/40" />
      <path
        d="M40 36V204"
        pathLength={1}
        strokeWidth="3"
        strokeLinecap="round"
        className="cover-beam stroke-yellow-100"
      />
      {LOG.map(({ text, when }, i) => (
        <g key={text} transform={`translate(40 ${36 + i * 56})`}>
          <path
            d={starPath(i === LOG.length - 1 ? 20 : 14)}
            style={{ transitionDelay: `${i * 70}ms` }}
            className={clsx(EASE, "fill-[#ffd057] group-hover:rotate-90")}
          />
          <g
            style={{ transitionDelay: `${i * 70}ms` }}
            className={clsx(EASE, "group-hover:translate-x-2")}
          >
            <text x="36" y="7" fontSize="20" className="fill-blue-50">
              {text}
            </text>
            <text
              x="430"
              y="7"
              fontSize="16"
              textAnchor="end"
              className="fill-slate-300"
            >
              {when}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}
