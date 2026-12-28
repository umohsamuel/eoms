import { DotText } from "./dot-text";

export const WORDMARK = "EOMS";

export function Wordmark({ className }: { className?: string }) {
  return <DotText text={WORDMARK} className={className} />;
}
