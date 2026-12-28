import { AppShell } from "@/components/shell/app-shell";
import { RealtimeProvider } from "@/components/realtime-provider";
import { apiPaths } from "@/lib/api-client";
import { getCurrentUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Each page redirects through requireUser(), which knows where to return to.
  if (!user) return children;
  preloadData(apiPaths.summary);
  return (
    <RealtimeProvider>
      <AppShell user={user}>{children}</AppShell>
    </RealtimeProvider>
  );
}
