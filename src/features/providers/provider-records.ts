import { MINUTE } from "@/constants/time";
import { median } from "@/lib/quantile";
import type { Life } from "@/lib/request-life";

export type ProviderRecord = { completed: number; medianMinutes: number };

export function providerRecords(lives: Life[]): Map<string, ProviderRecord> {
  const durations = new Map<string, number[]>();
  for (const { item, accepted, closed } of lives) {
    if (item.status !== "completed" || !item.provider) continue;
    const list = durations.get(item.provider.id) ?? [];
    list.push((closed - accepted) / MINUTE);
    durations.set(item.provider.id, list);
  }
  return new Map(
    [...durations].map(([id, minutes]) => [
      id,
      { completed: minutes.length, medianMinutes: median(minutes) },
    ]),
  );
}
