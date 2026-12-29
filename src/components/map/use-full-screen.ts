"use client";

import { createContext, useContext, useEffect, useState, type RefObject } from "react";

type FullScreen = { on: boolean; toggle: () => void };

/**
 * Spreads an element over the whole window by CSS (`data-full-screen`), and over the whole
 * screen where the browser allows that, which Safari on the iPhone does not.
 */
export function useFullScreen(element: RefObject<HTMLElement | null>): FullScreen {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!on) return;
    const leave = () => setOn(false);
    const onChange = () => !document.fullscreenElement && leave();
    const onKeyDown = ({ key }: KeyboardEvent) => key === "Escape" && leave();
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKeyDown);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [on]);

  function toggle() {
    setOn(!on);
    if (!on) void element.current?.requestFullscreen?.().catch(() => {});
  }

  return { on, toggle };
}

export const FullScreenContext = createContext<FullScreen>({ on: false, toggle: () => {} });
export const useMapFullScreen = () => useContext(FullScreenContext);
