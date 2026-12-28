import type { CSSProperties } from "react";

export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(" ").map((word, index) => (
    <span key={`${index}-${word}`}>
      <span className="word">
        <span style={{ "--i": from + index } as CSSProperties}>{word}</span>
      </span>{" "}
    </span>
  ));
}
