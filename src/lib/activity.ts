import { JOB_STAGE_ACTIVITIES } from "@/constants/providers";
import type { Provider } from "@/types/providers";

/** What a courier is doing, worded to follow their name and "is". */
export function activityOf({ status, stage, leg }: Provider): string {
  const activity = status === "offline" ? "last seen at" : "waiting at";
  return `${stage ? JOB_STAGE_ACTIVITIES[stage] : activity} ${leg.to.label}`;
}
