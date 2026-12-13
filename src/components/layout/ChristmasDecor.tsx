"use client";

import type { CSSProperties } from "react";

interface SnowflakeSpec {
  left: string;
  size: number;
  duration: string;
  swayDuration: string;
  delay: string;
  opacity: number;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { left: "3%", size: 4, duration: "12s", swayDuration: "4.2s", delay: "-2s", opacity: 0.45 },
  { left: "8%", size: 6, duration: "15s", swayDuration: "5.1s", delay: "-7s", opacity: 0.55 },
  { left: "13%", size: 3, duration: "10s", swayDuration: "3.8s", delay: "-4s", opacity: 0.35 },
  { left: "18%", size: 5, duration: "14s", swayDuration: "4.6s", delay: "-9s", opacity: 0.5 },
  { left: "23%", size: 4, duration: "11s", swayDuration: "3.9s", delay: "-1s", opacity: 0.4 },
  { left: "28%", size: 6, duration: "17s", swayDuration: "5.4s", delay: "-11s", opacity: 0.55 },
  { left: "34%", size: 3, duration: "13s", swayDuration: "4.1s", delay: "-5s", opacity: 0.35 },
  { left: "39%", size: 5, duration: "16s", swayDuration: "4.8s", delay: "-8s", opacity: 0.5 },
  { left: "44%", size: 4, duration: "11.5s", swayDuration: "3.7s", delay: "-3s", opacity: 0.42 },
  { left: "49%", size: 6, duration: "18s", swayDuration: "5.5s", delay: "-12s", opacity: 0.6 },
  { left: "54%", size: 3, duration: "10.5s", swayDuration: "4.0s", delay: "-6s", opacity: 0.35 },
  { left: "59%", size: 5, duration: "14.5s", swayDuration: "4.9s", delay: "-10s", opacity: 0.48 },
  { left: "64%", size: 4, duration: "12.5s", swayDuration: "4.3s", delay: "-2.5s", opacity: 0.42 },
  { left: "69%", size: 6, duration: "16.5s", swayDuration: "5.2s", delay: "-13s", opacity: 0.55 },
  { left: "74%", size: 3, duration: "11s", swayDuration: "3.6s", delay: "-4.5s", opacity: 0.35 },
  { left: "79%", size: 5, duration: "15.5s", swayDuration: "4.7s", delay: "-9.5s", opacity: 0.5 },
  { left: "84%", size: 4, duration: "13.5s", swayDuration: "4.4s", delay: "-1.5s", opacity: 0.45 },
  { left: "89%", size: 6, duration: "17.5s", swayDuration: "5.3s", delay: "-7.5s", opacity: 0.55 },
  { left: "94%", size: 4, duration: "12s", swayDuration: "4.1s", delay: "-6.5s", opacity: 0.4 },
  { left: "98%", size: 5, duration: "14s", swayDuration: "4.5s", delay: "-11.5s", opacity: 0.48 },
];

const BULB_PALETTE = [
  { color: "#FBBF24", glow: "rgba(251, 191, 36, 0.85)" }, // Warm Gold (SLU lamp)
  { color: "#EF4444", glow: "rgba(239, 68, 68, 0.8)" },   // Crimson
  { color: "#10B981", glow: "rgba(16, 185, 129, 0.8)" },  // Pine Emerald
  { color: "#38BDF8", glow: "rgba(56, 189, 248, 0.85)" }, // SLU Ice Blue
];

const LIGHT_COUNT = 24;

export function ChristmasDecor() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45] overflow-hidden">
      {/* CodeMyUI-inspired responsive pure-CSS fairy lights along the top edge */}
      <ul className="slu-xmas-lights">
        {Array.from({ length: LIGHT_COUNT }).map((_, i) => {
          const palette = BULB_PALETTE[i % BULB_PALETTE.length];
          const style = {
            "--bulb-color": palette.color,
            "--bulb-glow": palette.glow,
            animationDelay: `${((i % 4) * 0.45).toFixed(2)}s`,
          } as CSSProperties;
          return <li key={i} className="slu-xmas-bulb" style={style} />;
        })}
      </ul>

      {/* CodeMyUI-inspired pure-CSS falling snowfall with gentle wind sway */}
      {SNOWFLAKES.map((flake, i) => (
        <span
          key={i}
          className="slu-snowflake"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}, ${flake.swayDuration}`,
            animationDelay: `${flake.delay}, ${flake.delay}`,
          }}
        />
      ))}
    </div>
  );
}
