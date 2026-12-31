import {
  formatAmount,
  formatChange,
  formatChangeRatio,
} from "@/lib/format-amount";
import type { TrendBar as Bar } from "@/lib/trend";
import { cn } from "@/lib/utils";

interface TrendBarProps {
  bar: Bar;
  /** Whether there is room for its name. */
  labelled: boolean;
  onActive: (_period: string | null) => void;
  onPress: () => void;
  selected: boolean;
  /** Where 0 is, as a fraction from the top. */
  zero: number;
}

/** What the bar shows, such as "FY2026, 1,300,000, change +50,000 (+4.0%)". */
const labelOf = ({ change, period, value }: Bar) => {
  const amount = value === undefined ? "No data" : formatAmount(value);
  if (!change) return `${period}, ${amount}`;
  const ratio =
    change.ratio === undefined ? "" : ` (${formatChangeRatio(change.ratio)})`;
  return `${period}, ${amount}, change ${formatChange(change.amount)}${ratio}`;
};

const percent = (fraction: number) => `${fraction * 100}%`;

/**
 * One period, as a button with a bar in it. The whole height can be pressed,
 * so a short bar is as easy to hit as a tall one.
 * @returns A list item for the trend chart
 */
const TrendBar = ({
  bar,
  labelled,
  onActive,
  onPress,
  selected,
  zero,
}: TrendBarProps) => (
  <li className="max-w-16 min-w-6 flex-1">
    <button
      aria-label={labelOf(bar)}
      aria-pressed={selected}
      className="group focus-visible:ring-ring/50 relative flex w-full cursor-pointer flex-col-reverse items-center gap-1 rounded outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
      onBlur={() => onActive(null)}
      onClick={onPress}
      onFocus={() => onActive(bar.period)}
      onMouseEnter={() => onActive(bar.period)}
      onMouseLeave={() => onActive(null)}
      type="button"
    >
      <span className="flex h-5 w-full justify-center text-xs">
        {labelled && (
          <span
            className={cn(
              "max-w-16 shrink-0 truncate px-0.5",
              selected ? "text-foreground font-medium" : "text-muted-foreground"
            )}
            dir="auto"
          >
            {bar.period}
          </span>
        )}
      </span>
      <svg aria-hidden="true" className="h-28 w-full overflow-visible">
        {bar.value === undefined ? (
          <text
            className="fill-muted-foreground text-[0.625rem]"
            direction="ltr"
            dy="-6"
            textAnchor="middle"
            x="50%"
            y={percent(Math.max(zero, 0.2))}
          >
            {labelled ? "No data" : ""}
          </text>
        ) : (
          <rect
            className={cn(
              "transition-colors",
              selected
                ? "fill-primary"
                : "fill-primary/35 group-hover:fill-primary/60"
            )}
            height={percent(bar.height)}
            rx="2"
            width="76%"
            x="12%"
            y={percent(bar.top)}
          />
        )}
        <line
          className="stroke-border"
          x1="0"
          x2="100%"
          y1={percent(zero)}
          y2={percent(zero)}
        />
      </svg>
    </button>
  </li>
);

TrendBar.displayName = "TrendBar";

export default TrendBar;
