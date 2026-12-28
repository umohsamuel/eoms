import Link from "next/link";
import { HOME_PATH } from "@/lib/navigation";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted">The address may be mistyped, or the page may have moved.</p>
      <Link href={HOME_PATH} className="mt-6 inline-block font-medium text-brand underline">
        Go to requests
      </Link>
    </main>
  );
}
