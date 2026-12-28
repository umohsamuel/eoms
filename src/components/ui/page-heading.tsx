import { Words } from "./words";

export function PageHeading({ children }: { children: string }) {
  return (
    <h1 className="display pt-2 pb-6 text-page">
      <Words text={children} />
    </h1>
  );
}
