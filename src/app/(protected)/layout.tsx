import { AppShell } from "@/components/shell/app-shell";
import { RealtimeProvider } from "@/components/realtime-provider";
import { API_ROUTES } from "@/constants/api";
import { getCurrentUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Each page redirects through requireUser(), which knows where to return to.
  if (!user) return children;
  preloadData(API_ROUTES.requestSummary);
  return (
    <RealtimeProvider>
      <AppShell user={user}>{children}</AppShell>
    </RealtimeProvider>
  );
}
