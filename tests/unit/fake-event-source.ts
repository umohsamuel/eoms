/** Stands in for the browser's EventSource; tests push messages through `emit`. */
export class FakeEventSource extends EventTarget {
  static instances: FakeEventSource[] = [];
  static get latest(): FakeEventSource {
    const latest = FakeEventSource.instances.at(-1);
    if (!latest) throw new Error("No event stream has been opened");
    return latest;
  }

  onerror: (() => void) | null = null;
  closed = false;

  constructor() {
    super();
    FakeEventSource.instances.push(this);
  }

  close(): void {
    this.closed = true;
  }

  emit(name: string, data: unknown = { serverTime: new Date().toISOString() }): void {
    if (this.closed) return;
    this.dispatchEvent(new MessageEvent(name, { data: JSON.stringify(data) }));
  }

  asEventSource(): EventSource {
    return this as unknown as EventSource;
  }
}
