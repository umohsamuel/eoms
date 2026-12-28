import { Fact } from "@/components/ui/fact";
import { Panel } from "@/components/ui/panel";
import { Timestamp } from "@/components/ui/timestamp";
import { formatFullDateTime } from "@/lib/format";
import type { ServiceRequest } from "@/types/requests";
import { Journey } from "./journey";
import { RouteMap } from "./route-map";

export function RequestFacts({ request }: { request: ServiceRequest }) {
  const { customer, service, provider, updatedAt } = request;
  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-[7fr_5fr]">
      <RouteMap request={request} />
      <Panel title="Journey" className="flex flex-col">
        <Journey request={request} />
        <dl className="mt-auto grid gap-x-6 gap-y-4 border-t border-line pt-6 sm:grid-cols-2">
          <Fact label="Customer">{customer}</Fact>
          <Fact label="Service">{service}</Fact>
          <Fact label="Assigned provider">
            {provider ? `${provider.name}, ${provider.id}` : "Unassigned"}
          </Fact>
          <Fact label="Last updated">
            <Timestamp at={updatedAt} format={formatFullDateTime} />
          </Fact>
        </dl>
      </Panel>
    </div>
  );
}
