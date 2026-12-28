import { useEffect, useRef, useState } from "react";
import { SECOND } from "@/constants/time";
import type { OpenCount } from "./insights";

/** For the whole history. From a later moment it takes less. */
const REPLAY_MS = 10 * SECOND;

export type Rewind = {
  /** The earlier moment that is shown, or `null` for now. */
  moment: number | null;
  /** The place of that moment in the history. */
  cursor: number;
  replaying: boolean;
  goTo: (index: number) => void;
  backToNow: () => void;
  play: () => void;
  stop: () => void;
};

/** Lets the overview show an earlier moment, or play its history from there. */
export function useRewind(history: OpenCount[]): Rewind {
  const [moment, setMoment] = useState<number | null>(null);
  const [replaying, setReplaying] = useState(false);
  const replay = useRef<ReturnType<typeof setInterval>>(undefined);
  const last = history.length - 1;
  const cursor = moment === null ? last : indexOf(history, moment);

  useEffect(() => () => clearInterval(replay.current), []);

  const stop = () => {
    clearInterval(replay.current);
    setReplaying(false);
  };
  const goTo = (index: number) => {
    stop();
    setMoment(index >= last ? null : history[index].time);
  };
  const play = () => {
    let index = moment === null ? 0 : cursor;
    setReplaying(true);
    setMoment(history[index].time);
    replay.current = setInterval(() => {
      index += 1;
      if (index < last) setMoment(history[index].time);
      else goTo(last);
    }, REPLAY_MS / last);
  };

  return { moment, cursor, replaying, goTo, backToNow: () => goTo(last), play, stop };
}

function indexOf(history: OpenCount[], moment: number): number {
  const [first, second] = history;
  const index = Math.round((moment - first.time) / (second.time - first.time));
  return Math.min(history.length - 1, Math.max(0, index));
}
