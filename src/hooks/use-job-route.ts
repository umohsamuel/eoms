"use client";

import { useMemo } from "react";
import { isPickingUp, routeParts } from "@/lib/route-parts";
import type { Coordinates, RouteParts } from "@/types/geo";
import type { Provider } from "@/types/providers";
import type { ServiceRequest } from "@/types/requests";
import { useDirections } from "./use-directions";

type JobRoute = {
  route: RouteParts | null;
  /** Everything that a map of the job has to show. */
  places: Coordinates[] | null;
};

const LOADING: JobRoute = { route: null, places: null };

/** The streets of a job, from wherever its courier is. */
export function useJobRoute(
  job: ServiceRequest | undefined,
  courier: Provider | undefined,
): JobRoute {
  const { data: delivery } = useDirections(job && { from: job.pickup, to: job.destination });
  const { data: approach, isLoading } = useDirections(
    courier && isPickingUp(courier) ? courier.leg : undefined,
  );

  const isCompleted = job?.status === "completed";

  return useMemo(() => {
    if (!delivery || isLoading) return LOADING;
    return {
      route: isCompleted
        ? { done: delivery.path, now: [], next: [] }
        : routeParts(delivery.path, approach?.path, courier),
      places: [...(approach?.path ?? []), ...delivery.path],
    };
  }, [delivery, approach, isLoading, isCompleted, courier]);
}
