import { Words } from "./words";

export function PageHeading({ children }: { children: string }) {
  return (
    <h1 className="display pt-2 pb-6 text-[clamp(2.75rem,6vw,5.5rem)] sm:pt-4 sm:pb-8">
      <Words text={children} />
    </h1>
  );
}
