import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import type { OpenCount } from "./insights";

const REPLAY_SECONDS = 10;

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
  const replay = useRef<gsap.core.Tween | null>(null);
  const last = history.length - 1;
  const cursor = moment === null ? last : indexOf(history, moment);

  useEffect(() => () => void replay.current?.kill(), []);

  const stop = () => {
    replay.current?.kill();
    setReplaying(false);
  };
  const goTo = (index: number) => {
    stop();
    setMoment(index >= last ? null : history[index].time);
  };
  const play = () => {
    const start = moment === null ? 0 : cursor;
    const position = { index: start };
    setReplaying(true);
    replay.current = gsap.to(position, {
      index: last,
      duration: (REPLAY_SECONDS * (last - start)) / last,
      ease: "none",
      onUpdate: () => setMoment(history[Math.floor(position.index)].time),
      onComplete: () => goTo(last),
    });
  };

  return { moment, cursor, replaying, goTo, backToNow: () => goTo(last), play, stop };
}

function indexOf(history: OpenCount[], moment: number): number {
  const [first, second] = history;
  const index = Math.round((moment - first.time) / (second.time - first.time));
  return Math.min(history.length - 1, Math.max(0, index));
}
