import { ChevronRight } from "lucide-react";
import { Fragment } from "react";

import { matchParts, type SearchResult } from "@/lib/search";
import { cn } from "@/lib/utils";

import Amount from "./amount";

/** Text before a match in a long description. */
const LEAD = 30;

/** A text with the words searched for marked. */
const Marked = ({ text, words }: { text: string; words: string[] }) => (
  <span dir="auto">
    {matchParts(text, words).map((part) =>
      part.isMatch ? (
        <mark
          className="bg-primary/20 rounded-xs text-inherit"
          key={part.start}
        >
          {part.text}
        </mark>
      ) : (
        <Fragment key={part.start}>{part.text}</Fragment>
      )
    )}
  </span>
);

Marked.displayName = "Marked";

/** Cuts the start of a long text, so that the match is on screen. */
const nearMatch = (text: string, words: string[]) => {
  const first = matchParts(text, words).find((part) => part.isMatch);
  return first && first.start > 2 * LEAD
    ? `…${text.slice(first.start - LEAD)}`
    : text;
};

interface SearchOptionProps {
  id: string;
  /** Chosen by pressing Enter. */
  isActive: boolean;
  onActive: () => void;
  onChoose: () => void;
  period?: string;
  result: SearchResult;
  words: string[];
}

/**
 * One search result: its name, amount, and the levels above it.
 * @returns An option for the list of results
 */
const SearchOption = ({
  id,
  isActive,
  onActive,
  onChoose,
  period,
  result,
  words,
}: SearchOptionProps) => {
  const { detail, node, trail } = result;
  return (
    // The search box handles the keys: focus stays there.
    <li
      aria-selected={isActive}
      className={cn("cursor-pointer px-4 py-2.5", isActive && "bg-muted")}
      id={id}
      onClick={onChoose}
      onMouseMove={onActive}
      role="option"
    >
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-foreground min-w-0 font-medium break-words">
          <Marked text={node.name} words={words} />
        </span>{" "}
        <span className="shrink-0">
          <Amount value={period ? node.values[period] : undefined} />
        </span>
      </span>
      {trail.length > 0 && (
        <span className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1 text-xs">
          {trail.map((name, index) => (
            // The levels above are in a fixed order, and names can repeat.
            <Fragment key={trail.slice(0, index + 1).join("\n")}>
              {index > 0 && (
                <ChevronRight
                  aria-hidden="true"
                  className="size-3 shrink-0 rtl:rotate-180"
                />
              )}{" "}
              <Marked text={name} words={index > 0 ? words : []} />
            </Fragment>
          ))}
        </span>
      )}
      {detail && (
        <span className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
          <Marked text={nearMatch(detail, words)} words={words} />
        </span>
      )}
    </li>
  );
};

SearchOption.displayName = "SearchOption";

export default SearchOption;
