"use client";

import { useRef, type PointerEvent } from "react";

/** One highlight that slides from row to row, moved without re-rendering the table. */
export function useRowHighlight() {
  const highlight = useRef<HTMLDivElement>(null);

  const moveTo = (row: HTMLElement | null) => {
    if (!highlight.current) return;
    const { style } = highlight.current;
    style.opacity = row ? "1" : "0";
    if (!row) return;
    style.transform = `translateY(${row.offsetTop}px)`;
    style.height = `${row.offsetHeight}px`;
  };

  return {
    highlight,
    handlers: {
      onPointerOver: ({ target }: PointerEvent) =>
        moveTo(target instanceof Element ? target.closest<HTMLElement>("tr[data-row]") : null),
      onPointerLeave: () => moveTo(null),
    },
  };
}
