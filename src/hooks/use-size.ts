import { useCallback, useState } from "react";

/** The content size of an element, measured whenever it changes. Zero until first measured. */
export function useSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) =>
      setSize({ width, height }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}
