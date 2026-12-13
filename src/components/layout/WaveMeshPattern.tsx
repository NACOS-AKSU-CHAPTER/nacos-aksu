import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface WaveMeshPatternProps {
  className?: string;
}

/**
 * Flowing emerald wireframe ribbon pattern for dark hero and page-header backdrops.
 */
export const WaveMeshPattern = ({ className }: WaveMeshPatternProps) => {
  const ribbons = useMemo(() => {
    const count = 26;
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const yStart = 420 - i * 8;
      const c1x = 320 + i * 14;
      const c1y = 370 - Math.sin(t * Math.PI) * 140 - i * 4;
      const c2x = 760 - i * 10;
      const c2y = 80 + Math.cos(t * Math.PI) * 110 + i * 5;
      const yEnd = -20 + i * 9;

      // Fade lines toward the outer edges of the ribbon
      const edgeFade = Math.sin(t * Math.PI);
      const opacity = (0.06 + edgeFade * 0.24).toFixed(3);

      return {
        id: i,
        d: `M -80 ${yStart} C ${c1x} ${c1y}, ${c2x} ${c2y}, 1320 ${yEnd}`,
        opacity,
      };
    });
  }, []);

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden select-none", className)}
    >
      {/* Subtle emerald ambient glow */}
      <div
        className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full blur-3xl opacity-25"
        style={{
          background: "radial-gradient(circle, hsl(142 70% 50% / 0.55), transparent 70%)",
        }}
      />
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-90"
        fill="none"
      >
        <defs>
          <linearGradient id="nacos-wave-stroke" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(142 70% 48%)" stopOpacity="0.1" />
            <stop offset="45%" stopColor="hsl(142 75% 58%)" stopOpacity="0.85" />
            <stop offset="100%" stopColor="hsl(145 80% 68%)" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <g>
          {ribbons.map((r) => (
            <path
              key={r.id}
              d={r.d}
              stroke="url(#nacos-wave-stroke)"
              strokeWidth="1.15"
              strokeOpacity={r.opacity}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
