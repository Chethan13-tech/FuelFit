import React from 'react';

interface ProgressRingProps {
  value: number;
  target: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
  label: string;
  unit: string;
  expectedMarker?: number; // 0..1 optional time-of-day pace marker
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  target,
  size = 152,
  strokeWidth = 13,
  color,
  label,
  unit,
  expectedMarker,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeTarget = Math.max(1, target);
  const ratio = Math.min(1, Math.max(0, value / safeTarget));
  const percent = Math.round((value / safeTarget) * 100);
  const strokeDashoffset = circumference * (1 - ratio);
  const remaining = Math.max(0, Math.round(target - value));

  // Optional expected pace dot position along ring
  let markerCoords: { x: number; y: number } | null = null;
  if (expectedMarker !== undefined && expectedMarker > 0.02 && expectedMarker < 0.99) {
    const angle = expectedMarker * 2 * Math.PI - Math.PI / 2;
    markerCoords = {
      x: size / 2 + radius * Math.cos(angle),
      y: size / 2 + radius * Math.sin(angle),
    };
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${label}: ${Math.round(value)} of ${Math.round(target)} ${unit} (${percent}%)`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-stone-200/80 dark:text-white/10"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-900 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              filter: ratio > 0.02 ? `drop-shadow(0 0 6px ${color}45)` : undefined,
            }}
          />
          {markerCoords && (
            <circle
              cx={markerCoords.x}
              cy={markerCoords.y}
              r={4.2}
              fill="#ffffff"
              stroke={color}
              strokeWidth={2.5}
              className="rotate-90 origin-center"
              style={{ transformOrigin: `${size / 2}px ${size / 2}px` }}
            />
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            {label}
          </span>
          <span className="font-display text-2xl sm:text-[26px] font-extrabold leading-tight tabular-nums text-stone-900 dark:text-white mt-0.5">
            {Math.round(value).toLocaleString()}
          </span>
          <span className="text-[11px] font-medium tabular-nums text-stone-500 dark:text-stone-400">
            / {Math.round(target).toLocaleString()} {unit}
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold tabular-nums">
        <span
          className="inline-block w-2 h-2 rounded-full"
          style={{ backgroundColor: color }}
        />
        {remaining > 0 ? (
          <span className="text-stone-700 dark:text-stone-300">
            {remaining.toLocaleString()} {unit} left ({Math.min(100, percent)}%)
          </span>
        ) : (
          <span className="text-emerald-600 dark:text-emerald-400">
            Goal hit! ({percent}%)
          </span>
        )}
      </div>
    </div>
  );
};
