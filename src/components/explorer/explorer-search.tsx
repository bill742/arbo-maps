"use client";

import { Search } from "lucide-react";
import { type KeyboardEvent, useId, useMemo, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  searchDataset,
  type SearchResult,
  type SearchResults,
} from "@/lib/search";
import { useSearchShortcut } from "@/lib/use-search-shortcut";
import type { BudgetDataset } from "@/types/budget";

import SearchOption from "./search-option";

interface ExplorerSearchProps {
  dataset: BudgetDataset;
  onChoose: (_result: SearchResult) => void;
  /** The selected period, for the amounts. */
  period?: string;
}

const statusOf = ({ results, total }: SearchResults) => {
  if (total === 0) return "No matches. Try fewer or shorter words.";
  if (total > results.length) {
    return `Showing ${results.length} of ${total.toLocaleString("en-US")}. Type more to narrow it down.`;
  }
  return total === 1 ? "1 result" : `${total} results`;
};

/**
 * Finds any item in the dataset by name, code or description. The first
 * result is ready to choose, so typing and pressing Enter is enough.
 * @param dataset - The imported dataset
 * @param onChoose - Called with the chosen result
 * @param period - The selected period
 * @returns A search box with its results underneath
 */
const ExplorerSearch = ({ dataset, onChoose, period }: ExplorerSearchProps) => {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  useSearchShortcut(inputRef);

  const found = useMemo(
    () => searchDataset(dataset, query, period),
    [dataset, period, query]
  );
  const { results, words } = found;
  const isShown = isOpen && words.length > 0;
  const optionId = (index: number) => `${id}-option-${index}`;

  const search = (text: string) => {
    setQuery(text);
    setActive(0);
    setIsOpen(true);
  };
  const choose = (result: SearchResult) => {
    search("");
    setIsOpen(false);
    // Lets the explorer move focus to what was chosen.
    inputRef.current?.blur();
    onChoose(result);
  };
  const move = (step: number) => {
    const next = (active + step + results.length) % results.length;
    setActive(next);
    document
      .getElementById(optionId(next))
      ?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter and the arrows also work in the menus of some input methods.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") search("");
    if (!isShown || results.length === 0) return;
    if (event.key === "ArrowDown") move(1);
    else if (event.key === "ArrowUp") move(-1);
    else if (event.key === "Enter") choose(results[active]);
    else return;
    event.preventDefault();
  };

  return (
    <search className="relative block max-w-xl">
      <Search
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
      />
      <Input
        aria-activedescendant={
          isShown && results.length > 0 ? optionId(active) : undefined
        }
        aria-autocomplete="list"
        aria-controls={isShown ? `${id}-list` : undefined}
        aria-expanded={isShown}
        aria-keyshortcuts="/ Control+K Meta+K"
        aria-label="Search this budget"
        autoComplete="off"
        className="scroll-mt-24 ps-9 pe-9"
        dir="auto"
        onBlur={() => setIsOpen(false)}
        onChange={(event) => search(event.target.value)}
        onFocus={() => setIsOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search by name, code or description"
        ref={inputRef}
        role="combobox"
        spellCheck={false}
        type="text"
        value={query}
      />
      {query === "" && (
        <kbd
          aria-hidden="true"
          className="border-border text-muted-foreground pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 text-xs md:block"
        >
          /
        </kbd>
      )}
      <p className="sr-only" role="status">
        {isShown ? statusOf(found) : ""}
      </p>
      {isShown && (
        <div
          className="bg-popover text-popover-foreground border-border absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border text-sm shadow-lg"
          // Keeps focus in the search box while the list is pressed.
          onMouseDown={(event) => event.preventDefault()}
        >
          <ul
            aria-label="Search results"
            className="max-h-96 overflow-y-auto empty:hidden"
            dir={dataset.meta.direction}
            id={`${id}-list`}
            role="listbox"
          >
            {results.map((result, index) => (
              <SearchOption
                id={optionId(index)}
                isActive={index === active}
                key={`${result.tree}:${result.node.id}`}
                onActive={() => setActive(index)}
                onChoose={() => choose(result)}
                period={period}
                result={result}
                words={words}
              />
            ))}
          </ul>
          <p
            aria-hidden="true"
            className="text-muted-foreground border-border border-t px-4 py-2 text-xs"
          >
            {statusOf(found)}
          </p>
        </div>
      )}
    </search>
  );
};

ExplorerSearch.displayName = "ExplorerSearch";

export default ExplorerSearch;
