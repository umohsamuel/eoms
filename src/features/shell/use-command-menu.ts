"use client";

import { useEffect, useState } from "react";
import { SECOND } from "@/constants/time";

const PRELOAD_AFTER_MS = 3 * SECOND;

/** Ctrl K opens and closes the menu. Its code loads once the page has settled, or on first use. */
export function useCommandMenu(load: () => Promise<unknown>) {
  const [state, setState] = useState<"unused" | "open" | "closed">("unused");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setState((current) => (current === "open" ? "closed" : "open"));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), PRELOAD_AFTER_MS);
    return () => clearTimeout(timer);
  }, [load]);

  return {
    used: state !== "unused",
    open: state === "open",
    setOpen: (open: boolean) => setState(open ? "open" : "closed"),
  };
}
