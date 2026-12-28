"use client";

import type { CSSProperties } from "react";

type Props<Value extends string> = {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A few exclusive choices in a row, built on radio buttons for free keyboard support. */
export function Segmented<Value extends string>({ label, options, value, onChange }: Props<Value>) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <fieldset
      className="segmented"
      style={{ "--count": options.length, "--index": index } as CSSProperties}
    >
      <legend className="sr-only">{label}</legend>
      <span aria-hidden className="segmented-pill" />
      {options.map((option) => (
        <label key={option.value} className="segmented-option">
          <input
            type="radio"
            name={label}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
