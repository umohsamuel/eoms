const STEPS = [1, 2, 5, 10];

/** Whole, round numbers from 0 up to at least `max`, for an axis with about `count` lines. */
export function ticksUpTo(max: number, count = 4): number[] {
  const top = Math.max(1, max);
  const magnitude = 10 ** Math.floor(Math.log10(top / count));
  const step = Math.max(1, STEPS.find((size) => size * magnitude >= top / count)! * magnitude);
  return Array.from({ length: Math.ceil(top / step) + 1 }, (_, index) => index * step);
}
