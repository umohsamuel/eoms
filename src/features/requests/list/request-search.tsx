"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

const SEARCH_DELAY_MS = 300;

type Props = { value: string; onChange: (value: string) => void };

export function RequestSearch({ value, onChange }: Props) {
  const [text, setText] = useState(value);
  const [applied, setApplied] = useState(value);

  // The URL can change without typing (a link, or "Clear filters"); follow it when it does.
  if (value !== applied) {
    setApplied(value);
    if (value !== text.trim()) setText(value);
  }

  useEffect(() => {
    const search = text.trim();
    if (search === value) return;
    const timer = setTimeout(() => onChange(search), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <label className="search-field relative block min-w-64 flex-1 lg:max-w-88">
      <span className="sr-only">Search requests</span>
      <Search aria-hidden className="absolute top-1/2 left-4.5 size-4.5 -translate-y-1/2 text-soft" />
      <input
        type="search"
        value={text}
        maxLength={100}
        onChange={(event) => setText(event.target.value)}
        placeholder="ID, customer or provider"
        className="h-11 w-full rounded-full bg-panel outlined pr-4 pl-12 font-medium placeholder:font-normal placeholder:text-soft max-sm:text-base"
      />
    </label>
  );
}
