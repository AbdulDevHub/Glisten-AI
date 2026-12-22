import { starPath } from "@/components/pricing/geometry";

/** Where stars flicker over the page while it's being reviewed. */
const GLINTS = [
  [18, 22],
  [72, 14],
  [44, 41],
  [84, 52],
  [26, 68],
  [62, 80],
];

/**
 * Shown while a critique runs: the page being reviewed, with a light moving
 * over it. `preview` is the screenshot; without one, a sketch of the page.
 */
export default function Reviewing({
  preview,
  address,
}: {
  preview?: string;
  address: string;
}) {
  return (
    <div className="grid min-h-72 flex-1 place-items-center rounded-3xl bg-[#070a24]/60 p-6">
      <div className="relative overflow-hidden rounded-xl shadow-2xl">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={preview} alt="" className="max-h-80 w-auto opacity-70" />
        ) : (
          <div aria-hidden className="w-72 bg-[#121a4d] sm:w-96">
            <p className="truncate bg-[#1d2768] px-4 py-2.5 text-center text-sm text-blue-100">
              {address}
            </p>
            <div className="grid gap-3 p-6">
              <span className="h-7 w-3/4 rounded-full bg-blue-100/25" />
              <span className="h-3 w-full rounded-full bg-blue-100/15" />
              <span className="h-3 w-5/6 rounded-full bg-blue-100/15" />
              <span className="mt-2 h-9 w-32 rounded-full bg-blue-100/25" />
              <span className="mt-3 h-20 rounded-xl bg-blue-100/10" />
            </div>
          </div>
        )}
        <span aria-hidden className="scan-beam absolute inset-x-0 top-0 h-full">
          <span className="absolute inset-x-0 bottom-0 h-24 border-b-2 border-[#ffd057] bg-gradient-to-t from-[#ffd057]/35 to-transparent" />
        </span>
        {GLINTS.map(([x, y], i) => (
          <svg
            key={i}
            aria-hidden
            viewBox="-12 -12 24 24"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${i * 380}ms`,
            }}
            className="scan-star absolute -ml-3 -mt-3 size-6 fill-[#ffd057]"
          >
            <path d={starPath(12)} />
          </svg>
        ))}
      </div>
    </div>
  );
}
