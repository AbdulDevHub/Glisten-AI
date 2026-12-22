import clsx from "clsx";
import {
  SiAmericanexpress,
  SiDinersclub,
  SiDiscover,
  SiJcb,
  SiMastercard,
  SiVisa,
} from "react-icons/si";

import { dust, starPath } from "@/components/pricing/geometry";

export type CardField = "number" | "name" | "expiry" | "cvc";
/** Stripe says how far along a field is, but never what's in it. */
export type Progress = "empty" | "typing" | "done";

type Props = {
  progress: Record<Exclude<CardField, "name">, Progress>;
  name: string;
  /** Stripe's name for the kind of card, such as "visa". */
  brand: string;
  /** The field being filled in, which the card points out. */
  active: CardField | null;
  /** What Stripe tells us about the card once somebody pays. */
  known: { last4: string; expiry: string } | null;
  paid: boolean;
  onPick: (field: CardField) => void;
};

const BRANDS: Record<string, React.ComponentType<{ className?: string }>> = {
  visa: SiVisa,
  mastercard: SiMastercard,
  amex: SiAmericanexpress,
  discover: SiDiscover,
  diners: SiDinersclub,
  jcb: SiJcb,
};

const MAX_DIGITS = 16;
const STEP = 17;
const GROUP_GAP = 16;
const NUMBER_WIDTH = 330;
const GROUPS: Record<string, number[]> = {
  amex: [4, 6, 5],
  diners: [4, 6, 4],
};

/** Where each digit of a card number sits, in the groups its brand uses. */
function digitPlaces(brand: string) {
  const groups = GROUPS[brand] ?? [4, 4, 4, 4];
  return groups.flatMap((size, group) => {
    const before = groups.slice(0, group).reduce((sum, n) => sum + n, 0);
    return Array.from(
      { length: size },
      (_, i) => 10 + (before + i) * STEP + group * GROUP_GAP,
    );
  });
}

/** Where the outline goes for each field, in hundredths of the card's width. */
const OUTLINES: Record<CardField, React.CSSProperties> = {
  number: { left: "3.5cqw", top: "24cqw", width: "93cqw", height: "13cqw" },
  name: { left: "3.5cqw", top: "43.5cqw", width: "66cqw", height: "15.5cqw" },
  expiry: {
    left: "72cqw",
    top: "43.5cqw",
    width: "24.5cqw",
    height: "15.5cqw",
  },
  // Only American Express has its code on the front.
  cvc: { left: "78cqw", top: "36cqw", width: "18.5cqw", height: "7.5cqw" },
};

const DUST = dust(70, 428, 270);

/**
 * A card that fills in along with the form. Each digit is a star: faint while
 * it's missing, lit once Stripe says the field is complete. It turns over for
 * the security code, and the stars join up when the payment goes through.
 */
export default function PayCard({
  progress,
  name,
  brand,
  active,
  known,
  paid,
  onPick,
}: Props) {
  const Brand = BRANDS[brand];
  const codeInFront = brand === "amex";
  const turned = active === "cvc" && !codeInFront;
  const outline = active && !turned ? OUTLINES[active] : null;
  const places = digitPlaces(brand);

  return (
    <div
      aria-hidden
      className="relative aspect-[1.586] w-full select-none [container-type:inline-size] [perspective:1400px]"
    >
      <div
        className={clsx(
          "pointer-events-none absolute -inset-x-[24cqw] -inset-y-[26cqw] -z-10 bg-[radial-gradient(closest-side,rgba(255,208,87,0.5)_30%,rgba(255,208,87,0.16)_70%,transparent)] transition-opacity duration-1000",
          !paid && "opacity-0",
        )}
      />
      <div
        className={clsx(
          "relative size-full transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] [transform-style:preserve-3d] motion-reduce:transition-none",
          turned && "[transform:rotateY(180deg)]",
          paid && "[transform:translateY(-2cqw)]",
        )}
      >
        <Face>
          <Chip />
          <div className="absolute right-[6.5cqw] top-[5.5cqw] grid h-[11cqw] place-items-center text-white">
            {Brand ? (
              <Brand
                key={brand}
                className={clsx(
                  "star-pop h-auto",
                  brand === "visa" ? "size-[16cqw]" : "size-[11cqw]",
                )}
              />
            ) : (
              <svg viewBox="-12 -12 24 24" className="size-[9cqw]">
                <path d={starPath(11)} className="fill-white" />
              </svg>
            )}
          </div>

          <div
            onClick={() => onPick("number")}
            className="absolute inset-x-[5cqw] top-[25cqw] h-[11cqw] cursor-text"
          >
            <svg
              viewBox={`0 0 ${NUMBER_WIDTH} 40`}
              className="size-full overflow-visible"
            >
              <path
                d={`M${places[0]} 20H${places[places.length - 1]}`}
                pathLength={1}
                className={clsx(
                  "stroke-[#ffd057] [stroke-dasharray:1] [stroke-width:1.5]",
                  paid
                    ? "motion-safe:animate-[route-draw_0.9s_0.15s_cubic-bezier(0.23,1,0.32,1)_backwards]"
                    : "opacity-0",
                )}
              />
              {Array.from({ length: MAX_DIGITS }, (_, i) => {
                const fromEnd = places.length - i;
                const digit =
                  known && fromEnd >= 1 && fromEnd <= known.last4.length
                    ? known.last4[known.last4.length - fromEnd]
                    : null;
                return (
                  <g
                    key={i}
                    style={{
                      transform: `translate(${places[i] ?? places[places.length - 1]}px, 20px)`,
                      transitionDelay: `${i * 18}ms`,
                    }}
                    className={clsx(
                      "transition-[transform,opacity] duration-500 motion-reduce:transition-none",
                      i >= places.length && "opacity-0",
                    )}
                  >
                    <DigitStar
                      progress={progress.number}
                      paid={paid}
                      order={i}
                      hidden={digit !== null && !paid}
                    />
                    {digit && !paid && (
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="star-pop fill-white text-[21px] font-medium"
                      >
                        {digit}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {codeInFront && (
            <div
              onClick={() => onPick("cvc")}
              className="absolute left-[79.5cqw] top-[37cqw] h-[5.5cqw] w-[15.5cqw] cursor-text"
            >
              <Stars count={4} progress={progress.cvc} paid={paid} />
            </div>
          )}

          <div
            onClick={() => onPick("name")}
            className="absolute left-[6.5cqw] top-[45.5cqw] w-[60cqw] cursor-text"
          >
            <Caption>Card Holder</Caption>
            <p
              className={clsx(
                "truncate text-[5cqw] font-medium leading-[1.4]",
                name ? "text-white" : "text-blue-100/50",
              )}
            >
              {name || "Full Name"}
            </p>
          </div>
          <div
            onClick={() => onPick("expiry")}
            className="absolute left-[75cqw] top-[45.5cqw] w-[18.5cqw] cursor-text"
          >
            <Caption>Expires</Caption>
            {known ? (
              <p className="text-[5cqw] font-medium tabular-nums leading-[1.4]">
                {known.expiry}
              </p>
            ) : (
              <div className="h-[7cqw]">
                <Stars count={4} split progress={progress.expiry} paid={paid} />
              </div>
            )}
          </div>

          <div
            style={outline ?? OUTLINES.number}
            className={clsx(
              "pointer-events-none absolute rounded-[2.4cqw] border-2 border-[#ffd057] bg-[#ffd057]/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              !outline && "opacity-0",
            )}
          />
        </Face>

        <Face back>
          <div className="absolute inset-x-0 top-[7cqw] h-[12cqw] bg-[#05060f]" />
          <div
            onClick={() => onPick("cvc")}
            className="absolute inset-x-[6.5cqw] top-[26cqw] cursor-text"
          >
            <Caption>Security Code</Caption>
            <div
              className={clsx(
                "mt-[1.5cqw] flex h-[12cqw] items-center justify-end rounded-[2cqw] bg-[repeating-linear-gradient(-45deg,#eef3ff_0_6px,#dde6fb_6px_12px)] px-[3cqw]",
                turned && "ring-2 ring-[#ffd057]",
              )}
            >
              <div className="h-[7cqw] w-[17cqw]">
                <Stars count={3} progress={progress.cvc} paid={paid} dark />
              </div>
            </div>
          </div>
          <div className="absolute bottom-[5cqw] right-[6.5cqw] text-white/80">
            {Brand && <Brand className="size-[10cqw]" />}
          </div>
        </Face>
      </div>
    </div>
  );
}

function Face({
  back = false,
  children,
}: {
  back?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        "absolute inset-0 overflow-hidden rounded-[5cqw] bg-[radial-gradient(130%_150%_at_100%_0%,rgba(125,100,228,0.9),rgba(94,80,200,0.45)_38%,transparent_72%),radial-gradient(120%_140%_at_0%_100%,rgba(38,99,205,0.85),rgba(32,72,170,0.4)_40%,transparent_72%),linear-gradient(#171d5c,#171d5c)] shadow-[0_1.5rem_3.5rem_-1rem_rgba(2,4,20,0.9)] [backface-visibility:hidden]",
        back && "[transform:rotateY(180deg)]",
      )}
    >
      <svg
        viewBox="0 0 428 270"
        className="absolute inset-0 size-full fill-white/25"
      >
        <path
          d={starPath(150)}
          transform="translate(330 150)"
          className="fill-white/[0.06]"
        />
        {DUST.map(({ x, y, size }) => (
          <path
            key={`${x},${y}`}
            d={starPath(size)}
            transform={`translate(${x} ${y})`}
          />
        ))}
      </svg>
      {children}
      <div className="pointer-events-none absolute inset-0 rounded-[5cqw] ring-1 ring-inset ring-white/20" />
    </div>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[3.1cqw] leading-[1.5] text-blue-100/80">{children}</p>
  );
}

function Chip() {
  return (
    <svg
      viewBox="0 0 48 36"
      className="absolute left-[6.5cqw] top-[6.5cqw] w-[12.5cqw]"
    >
      <rect width="48" height="36" rx="7" className="fill-[#ffd057]" />
      <path
        d="M0 12h15v12H0M48 12H33v12h15M15 0v36M33 0v36M15 18h18"
        className="fill-none stroke-[#8a6410]/70 [stroke-width:1.5]"
      />
    </svg>
  );
}

/** A short row of stars. `split` puts a slash in the middle, for a date. */
function Stars({
  count,
  progress,
  paid,
  split = false,
  dark = false,
}: {
  count: number;
  progress: Progress;
  paid: boolean;
  split?: boolean;
  /** On the white strip on the back. */
  dark?: boolean;
}) {
  const gap = split ? 14 : 0;
  const width = count * STEP + gap;
  return (
    <svg
      viewBox={`0 0 ${width} 24`}
      preserveAspectRatio="xMinYMid meet"
      className="size-full overflow-visible"
    >
      {split && (
        <path
          d={`M${width / 2 + 3} 5L${width / 2 - 3} 19`}
          className="stroke-blue-100/60 [stroke-width:1.5]"
        />
      )}
      {Array.from({ length: count }, (_, i) => (
        <g
          key={i}
          transform={`translate(${STEP / 2 + i * STEP + (i >= count / 2 ? gap : 0)} 12)`}
        >
          <DigitStar progress={progress} paid={paid} order={i} dark={dark} />
        </g>
      ))}
    </svg>
  );
}

function DigitStar({
  progress,
  paid,
  order,
  hidden = false,
  dark = false,
}: {
  progress: Progress;
  paid: boolean;
  order: number;
  hidden?: boolean;
  dark?: boolean;
}) {
  const lit = progress === "done";
  return (
    <path
      d={starPath(8)}
      style={{
        transitionDelay: `${order * 25}ms`,
        animationDelay: `${order * 90}ms`,
      }}
      className={clsx(
        "transition-[fill,opacity,transform] duration-300 motion-reduce:transition-none",
        paid ? "fill-[#ffd057]" : dark ? "fill-[#171d5c]" : "fill-white",
        hidden
          ? "opacity-0"
          : lit || paid
            ? "opacity-100"
            : "scale-[0.7] opacity-40",
        progress === "typing" && !paid && "digit-star",
      )}
    />
  );
}
