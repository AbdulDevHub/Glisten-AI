import clsx from "clsx";

import Sky, { type Hour } from "@/components/Sky";
import { displayClass, introClass } from "@/components/type";

/**
 * The opening of a marketing page: its hour of sky, up behind the menu, with
 * the title in it. `children` stand over the horizon.
 */
export default function SkyHeader({
  hour,
  heading,
  intro,
  star,
  sky = "h-[46rem]",
  children,
}: {
  hour: Hour;
  heading: string;
  intro: React.ReactNode;
  star?: string | null;
  /** The sky's height. */
  sky?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate -mt-24 px-4 pb-14 pt-36 md:px-6 md:pb-20 md:pt-44">
      <Sky hour={hour} star={star} className={sky} />
      <div className="mx-auto flex max-w-6xl flex-col items-center">
        <h1 className={clsx("text-center", displayClass)}>{heading}</h1>
        <div className={introClass}>{intro}</div>
        {children}
      </div>
    </section>
  );
}
