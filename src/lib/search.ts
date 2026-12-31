import { treeKeys } from "@/lib/explorer-view";
import type { BudgetDataset, BudgetNode, BudgetTreeKey } from "@/types/budget";

/** The most results listed at once. */
export const MAX_RESULTS = 20;

interface SearchEntry {
  /** Folded code and description. */
  details: string;
  /** Folded name. */
  name: string;
  node: BudgetNode;
  /** Folded names of the levels above, without the top one. */
  path: string;
  /** Names of the levels above, from the top. */
  trail: string[];
  tree: BudgetTreeKey;
}

export interface SearchResult {
  /** The code or description, when that is what matched. */
  detail?: string;
  node: BudgetNode;
  /** Names of the levels above, from the top. */
  trail: string[];
  tree: BudgetTreeKey;
}

export interface SearchResults {
  results: SearchResult[];
  /** How many matched, including those not listed. */
  total: number;
  /** The folded words searched for, to highlight. */
  words: string[];
}

/** Part of a text, and whether it matches the search. */
export interface TextPart {
  isMatch: boolean;
  /** Where it starts in the text. */
  start: number;
  text: string;
}

/**
 * One character without its accents or case. Working by character keeps track
 * of where a match is in the original text.
 */
const foldCharacter = (character: string) =>
  character
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace("ς", "σ");

const fold = (text: string) => [...text].map(foldCharacter).join("");

const toWords = (query: string) => fold(query).split(/\s+/).filter(Boolean);

const buildIndex = (dataset: BudgetDataset) => {
  const entries: SearchEntry[] = [];
  const add = (
    node: BudgetNode,
    tree: BudgetTreeKey,
    trail: string[],
    path: string
  ) => {
    const name = fold(node.name);
    const details = fold(
      [node.code, node.description].filter(Boolean).join("\n")
    );
    entries.push({ details, name, node, path, trail, tree });
    if (node.children.length === 0) return;
    const below = [...trail, node.name];
    // Every item is below the top level, so its name would match them all.
    const belowPath = trail.length === 0 ? "" : `${path}\n${name}`;
    for (const child of node.children) add(child, tree, below, belowPath);
  };
  for (const tree of treeKeys(dataset)) {
    const root = dataset.trees[tree];
    if (root) add(root, tree, [], "");
  }
  return entries;
};

/** Built on the first search, then kept for as long as the data is. */
const indexes = new WeakMap<BudgetDataset["trees"], SearchEntry[]>();

const indexOf = (dataset: BudgetDataset) => {
  const index = indexes.get(dataset.trees) ?? buildIndex(dataset);
  indexes.set(dataset.trees, index);
  return index;
};

/** 0 when the name starts with the search, 1 when it holds it, 2 elsewhere. */
const rankOf = ({ details, name, path }: SearchEntry, words: string[]) => {
  if (words.every((word) => name.includes(word))) {
    return name.startsWith(words.join(" ")) ? 0 : 1;
  }
  const everything = `${name}\n${path}\n${details}`;
  return words.every((word) => everything.includes(word)) ? 2 : null;
};

/** The code or description, if a word is in neither the name nor the path. */
const detailOf = ({ name, node, path }: SearchEntry, words: string[]) => {
  const word = words.find((each) => !`${name}\n${path}`.includes(each));
  if (word === undefined) return undefined;
  return node.code && fold(node.code).includes(word)
    ? node.code
    : node.description;
};

/**
 * Finds items by name, code or description. Every word has to appear, in any
 * order, and can also be in the names of the levels above. Accents and case
 * don't matter.
 * @param dataset - The imported dataset; all of its trees are searched
 * @param query - What the user typed
 * @param period - The selected period, whose largest amounts come first
 * @returns The best results, and how many there are in total
 */
export const searchDataset = (
  dataset: BudgetDataset,
  query: string,
  period?: string
): SearchResults => {
  const words = toWords(query);
  if (words.length === 0) return { results: [], total: 0, words };

  const valueOf = ({ values }: BudgetNode) =>
    (period === undefined ? undefined : values[period]) ?? -Infinity;
  const matches = indexOf(dataset).flatMap((entry) => {
    const rank = rankOf(entry, words);
    return rank === null ? [] : [{ entry, rank, value: valueOf(entry.node) }];
  });
  matches.sort(
    (a, b) => a.rank - b.rank || (a.value === b.value ? 0 : b.value - a.value)
  );
  return {
    results: matches.slice(0, MAX_RESULTS).map(({ entry }) => ({
      detail: detailOf(entry, words),
      node: entry.node,
      trail: entry.trail,
      tree: entry.tree,
    })),
    total: matches.length,
    words,
  };
};

/**
 * Splits a text where it matches the search, for highlighting.
 * @param text - The original text
 * @param words - The folded words, from `searchDataset`
 * @returns The parts in order, which add up to the text
 */
export const matchParts = (text: string, words: string[]): TextPart[] => {
  const characters = [...text];
  // For each folded character, which original character it came from.
  const origins: number[] = [];
  let folded = "";
  for (const [index, character] of characters.entries()) {
    const plain = foldCharacter(character);
    folded += plain;
    for (let count = 0; count < plain.length; count += 1) origins.push(index);
  }

  const matched = new Set<number>();
  for (const word of words) {
    let at = folded.indexOf(word);
    while (at !== -1) {
      for (let index = at; index < at + word.length; index += 1) {
        matched.add(origins[index]);
      }
      at = folded.indexOf(word, at + word.length);
    }
  }

  const parts: TextPart[] = [];
  let start = 0;
  for (const [index, character] of characters.entries()) {
    const last = parts.at(-1);
    // An accent typed as its own character stays with its letter.
    const isMatch =
      foldCharacter(character) === "" && last
        ? last.isMatch
        : matched.has(index);
    if (last?.isMatch === isMatch) last.text += character;
    else parts.push({ isMatch, start, text: character });
    start += character.length;
  }
  return parts;
};
