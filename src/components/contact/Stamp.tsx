import clsx from "clsx";
import type { IconType } from "react-icons";
import {
  PiBugBeetleFill,
  PiChatCircleDotsFill,
  PiCreditCardFill,
  PiRocketLaunchFill,
} from "react-icons/pi";

import type { ContactTopic } from "@/content/contact";

export const topicIcons: Record<ContactTopic, IconType> = {
  general: PiChatCircleDotsFill,
  "early-access": PiRocketLaunchFill,
  billing: PiCreditCardFill,
  feedback: PiBugBeetleFill,
};

/** The letter's stamp shows its topic. A sent letter gets a postmark too. */
export default function Stamp({
  topic,
  postmarked,
  className,
}: {
  topic: ContactTopic;
  postmarked?: boolean;
  className?: string;
}) {
  const Icon = topicIcons[topic];
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 120"
      className={clsx("overflow-visible", className)}
    >
      {/* A new topic turns the stamp over. */}
      <g key={topic} className="stamp-turn">
        <rect width="100" height="120" className="fill-[#ffd057]" />
        {/* Dots in the letter's colour bite the edge into perforations. */}
        <rect
          width="100"
          height="120"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="0 10"
          className="stroke-[#0c0e20]"
        />
        <rect x="11" y="11" width="78" height="98" className="fill-[#0f1c4d]" />
        <Icon x="22" y="22" size={56} fill="#ffd057" />
        {!postmarked && (
          <text
            x="50"
            y="98"
            textAnchor="middle"
            className="fill-blue-100 text-[13px] font-medium"
          >
            glisten
          </text>
        )}
      </g>
      {postmarked && (
        <g transform="translate(8 92) rotate(-14)">
          <g
            fill="none"
            strokeWidth="2.5"
            className="postmark stroke-blue-100"
            strokeLinecap="round"
          >
            <circle r="30" />
            <circle r="21" />
            {[-12, -4, 4, 12].map((y) => (
              <path
                key={y}
                d={`M34 ${y}q8-6 16 0t16 0t16 0`}
                className="opacity-90"
              />
            ))}
            <path d="M-9 0l6 7L10-8" />
          </g>
        </g>
      )}
    </svg>
  );
}
