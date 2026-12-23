"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { buildDataset } from "@/lib/csv/build-tree";
import { detectColumns, type DetectedColumn } from "@/lib/csv/detect-columns";
import {
  applyChoice,
  type RoleChoice,
  suggestDirection,
  titleFromFileName,
} from "@/lib/csv/mapping";
import { parseCsvText, type ParsedCsv } from "@/lib/csv/parse";
import { checkFileSize, validateCsv } from "@/lib/csv/validate";
import {
  getDataset,
  getServerDataset,
  setDataset,
  subscribeDataset,
} from "@/lib/dataset-storage";
import { searchWithoutView } from "@/lib/explorer-view";
import type { BudgetDataset, DisplayDirection } from "@/types/budget";

/** A file being checked: its rows and the roles its columns are given. */
export interface Review {
  columns: DetectedColumn[];
  fileName: string;
  parsed: ParsedCsv;
}

/** The steps before a dataset exists. */
type DraftStep =
  | { kind: "reading"; fileName: string }
  | { kind: "review"; review: Review }
  | { kind: "upload" };

export type ImportStep =
  DraftStep | { dataset: BudgetDataset; kind: "imported" };

const READ_ERROR =
  "That file couldn't be read. Check that it's a CSV file saved as text, then try again.";

/** Lets the browser paint the loading state before parsing blocks the page. */
const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });

/** Drops the last dataset's view from the URL, without a history entry. */
const clearView = () => {
  const { pathname, search } = window.location;
  const next = searchWithoutView(search);
  if (next !== search) window.history.replaceState(null, "", pathname + next);
};

/**
 * Drives the upload flow on `/explore`: read a file, review its columns,
 * import it. Validation reruns when a column's role changes, but not when the
 * title or direction does, so typing stays fast on large files.
 * @returns The current step, the review settings and the actions
 */
export const useImportFlow = () => {
  const dataset = useSyncExternalStore(
    subscribeDataset,
    getDataset,
    getServerDataset
  );
  const [draft, setStep] = useState<DraftStep>({ kind: "upload" });
  // An imported dataset (also restored after a reload) wins over the draft.
  const step: ImportStep = dataset ? { dataset, kind: "imported" } : draft;
  const [title, setTitle] = useState("");
  const [direction, setDirection] = useState<DisplayDirection>("ltr");

  const review = draft.kind === "review" ? draft.review : null;
  const validation = useMemo(
    () => (review ? validateCsv(review.parsed, review.columns) : null),
    [review]
  );

  const readFile = useCallback(async (file: File) => {
    const tooLarge = checkFileSize(file.size);
    if (tooLarge) {
      toast.error(tooLarge.message);
      return;
    }
    setStep({ fileName: file.name, kind: "reading" });
    try {
      const text = await file.text();
      await nextFrame();
      const parsed = parseCsvText(text);
      const columns = detectColumns(parsed);
      setTitle(titleFromFileName(file.name));
      setDirection(suggestDirection(parsed, columns));
      setStep({
        kind: "review",
        review: { columns, fileName: file.name, parsed },
      });
    } catch {
      toast.error(READ_ERROR);
      setStep({ kind: "upload" });
    }
  }, []);

  const readSample = useCallback(
    async (file: string) => {
      try {
        const response = await fetch(`/samples/${file}`);
        if (!response.ok) throw new Error(response.statusText);
        await readFile(new File([await response.blob()], file));
      } catch {
        toast.error("That sample couldn't be loaded. Try again.");
      }
    },
    [readFile]
  );

  const setColumnRole = useCallback((index: number, choice: RoleChoice) => {
    setStep((current) =>
      current.kind === "review"
        ? {
            kind: "review",
            review: {
              ...current.review,
              columns: applyChoice(current.review.columns, index, choice),
            },
          }
        : current
    );
  }, []);

  const importReview = useCallback(() => {
    if (!review || !validation) return false;
    if (validation.errorCount > 0) {
      const count = validation.errorCount;
      toast.error(
        `Fix the ${count} ${count === 1 ? "error" : "errors"} below first.`
      );
      return false;
    }
    const name = title.trim() || titleFromFileName("");
    const built = buildDataset(review.parsed, review.columns, {
      direction,
      title: name,
    });
    toast.success(`Imported ${name}`);
    clearView();
    if (!setDataset(built)) {
      toast.warning(
        "This file is too large to keep after a reload. It stays until you leave or reload the page."
      );
    }
    setStep({ kind: "upload" });
    return true;
  }, [direction, review, title, validation]);

  const startOver = useCallback(() => {
    clearView();
    setDataset(null);
    setStep({ kind: "upload" });
  }, []);

  return {
    direction,
    importReview,
    readFile,
    readSample,
    setColumnRole,
    setDirection,
    setTitle,
    startOver,
    step,
    title,
    validation,
  };
};
