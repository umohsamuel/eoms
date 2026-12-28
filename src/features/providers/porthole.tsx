"use client";

import type { Ref } from "react";
import { CourierMarker } from "@/components/domain/courier-marker";
import { CourierPin } from "@/components/domain/courier-pin";
import { StreetMap } from "@/components/map/street-map";
import { closeUp } from "@/lib/geo";
import type { Provider } from "@/types/providers";

type Props = { ref: Ref<HTMLDivElement>; provider: Provider | undefined; open: boolean };

/** A round map beside the mouse, showing where the courier under it is. */
export function Porthole({ ref, provider, open }: Props) {
  return (
    <div ref={ref} aria-hidden className="porthole" data-open={open || undefined}>
      <div className="porthole-glass">
        {provider && (
          <StreetMap
            className="absolute inset-0"
            label="Map around the provider"
            gestures="none"
            subject={closeUp(provider.position)}
          >
            <CourierMarker key={provider.id} provider={provider}>
              <CourierPin name={provider.name} status={provider.status} />
            </CourierMarker>
          </StreetMap>
        )}
      </div>
    </div>
  );
}
