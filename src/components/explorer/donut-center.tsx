import { ArrowUp } from "lucide-react";

import { formatCompact, formatShare } from "@/lib/format-amount";

interface DonutCenterProps {
  /** Goes up one level. Left out at the top, where there's nowhere to go. */
  back?: { onPress: () => void; target: string };
  /** The highlighted slice, shown in place of the level. */
  highlighted?: { name: string; share?: number; value: number };
  name: string;
  total: number;
}

const POSITION =
  "absolute inset-[20%] flex flex-col items-center justify-center rounded-full text-center";

/**
 * The middle of the donut: the level's name and total, or those of the
 * highlighted slice. Pressing it goes up one level.
 * @returns A button, or plain text at the top level
 */
const DonutCenter = ({ back, highlighted, name, total }: DonutCenterProps) => {
  const shown = highlighted ?? { name, value: total };
  const text = (
    <>
      <span
        className="text-muted-foreground line-clamp-2 max-w-full px-1 text-sm break-words"
        dir="auto"
      >
        {shown.name}
      </span>{" "}
      <span className="text-foreground text-2xl font-semibold" dir="ltr">
        {formatCompact(shown.value)}
      </span>{" "}
      <span className="text-muted-foreground flex h-5 items-center gap-1 text-sm">
        {highlighted?.share !== undefined && (
          <span dir="ltr">{formatShare(highlighted.share)}</span>
        )}
        {!highlighted && back && (
          <>
            <ArrowUp aria-hidden="true" className="size-3.5" />
            Back
          </>
        )}
      </span>
      {back && (
        // Follows the visible "Back", or stands in for it during a highlight.
        <span className="sr-only">
          {highlighted ? " Back" : ""} to {back.target}
        </span>
      )}
    </>
  );

  return back ? (
    <button
      className={`${POSITION} hover:bg-muted focus-visible:ring-ring/50 cursor-pointer transition-colors outline-none focus-visible:ring-[3px]`}
      onClick={back.onPress}
      type="button"
    >
      {text}
    </button>
  ) : (
    <div aria-hidden="true" className={`${POSITION} pointer-events-none`}>
      {text}
    </div>
  );
};

DonutCenter.displayName = "DonutCenter";

export default DonutCenter;
