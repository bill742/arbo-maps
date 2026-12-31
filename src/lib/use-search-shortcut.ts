"use client";

import { type RefObject, useEffect } from "react";

/** Places where a "/" is text, or belongs to an open menu. */
const TYPING =
  'input:not([type="radio"], [type="checkbox"]), textarea, select, [contenteditable="true"], [role="listbox"], [role="dialog"]';

/**
 * Moves the cursor to a search box with "/" or Ctrl/Cmd+K.
 * @param inputRef - The search box
 */
export const useSearchShortcut = (
  inputRef: RefObject<HTMLInputElement | null>
) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { altKey, ctrlKey, key, metaKey, target } = event;
      const isTyping = target instanceof Element && target.closest(TYPING);
      const isCommand =
        (ctrlKey || metaKey) && !altKey && key.toLowerCase() === "k";
      const isSlash = key === "/" && !ctrlKey && !metaKey && !isTyping;
      if (event.defaultPrevented || !(isCommand || isSlash)) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [inputRef]);
};
