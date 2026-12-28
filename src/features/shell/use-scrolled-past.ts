"use client";

import { useEffect, useRef, useState } from "react";

/** True once the element with this ref has left through the top of the window. */
export function useScrolledPast() {
  const element = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);

  useEffect(() => {
    if (!element.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(element.current);
    return () => observer.disconnect();
  }, []);

  return [element, past] as const;
}
