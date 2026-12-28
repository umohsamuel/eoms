import type { CSSProperties } from "react";

/**
 * A headline whose words rise into place one after another. When the text
 * changes, only the words that differ move again.
 */
export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(" ").map((word, index) => (
    <span key={`${index}-${word}`}>
      <span className="word">
        <span style={{ "--i": from + index } as CSSProperties}>{word}</span>
      </span>{" "}
    </span>
  ));
}
