"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  ADMIN_CSRF_UPDATED_EVENT,
  ADMIN_SESSION_EXPIRED_EVENT,
  AdminApiError,
  adminRequest,
  refreshAdminCsrfToken,
} from "@/lib/admin-api";
import type { AdminUser } from "@/lib/admin-session";

interface AdminAuthValue {
  user: AdminUser;
  csrfToken: string | null;
  csrfError: string | null;
  logout: () => Promise<void>;
}

type CsrfSyncMessage =
  | { type: "csrf-token"; token: string }
  | { type: "session-ended" };

const CSRF_SYNC_CHANNEL = "admin-csrf-sync";

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({
  initialUser,
  children,
}: {
  initialUser: AdminUser;
  children: ReactNode;
}) {
  const router = useRouter();
  const [user] = useState(initialUser);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [csrfError, setCsrfError] = useState<string | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const expireSession = useCallback(() => {
    setCsrfToken(null);
    router.replace("/detective-admin/login?expired=1");
  }, [router]);

  const applyCsrfToken = useCallback((token: string, broadcast: boolean) => {
    setCsrfToken(token);
    setCsrfError(null);
    if (broadcast) {
      channelRef.current?.postMessage({
        type: "csrf-token",
        token,
      } satisfies CsrfSyncMessage);
    }
  }, []);

  useEffect(() => {
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(CSRF_SYNC_CHANNEL)
        : null;
    channelRef.current = channel;

    const handleChannelMessage = (event: MessageEvent<CsrfSyncMessage>) => {
      if (event.data?.type === "csrf-token" && typeof event.data.token === "string") {
        setCsrfToken(event.data.token);
        setCsrfError(null);
      } else if (event.data?.type === "session-ended") {
        expireSession();
      }
    };
    channel?.addEventListener("message", handleChannelMessage);

    const handleExpired = () => expireSession();
    const handleCsrfUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ csrfToken?: string }>).detail;
      if (typeof detail?.csrfToken === "string") {
        applyCsrfToken(detail.csrfToken, true);
      }
    };

    window.addEventListener(ADMIN_SESSION_EXPIRED_EVENT, handleExpired);
    window.addEventListener(ADMIN_CSRF_UPDATED_EVENT, handleCsrfUpdated);

    refreshAdminCsrfToken()
      .then((token) => {
        applyCsrfToken(token, false);
      })
      .catch((error: unknown) => {
        if (error instanceof AdminApiError && error.status === 401) {
          expireSession();
          return;
        }
        console.error("Unable to refresh admin CSRF token", error);
        setCsrfError(
          "The security token could not be refreshed. Reload the page or sign in again.",
        );
      });

    return () => {
      channel?.removeEventListener("message", handleChannelMessage);
      channel?.close();
      channelRef.current = null;
      window.removeEventListener(ADMIN_SESSION_EXPIRED_EVENT, handleExpired);
      window.removeEventListener(ADMIN_CSRF_UPDATED_EVENT, handleCsrfUpdated);
    };
  }, [applyCsrfToken, expireSession]);

  const logout = useCallback(async () => {
    const token = csrfToken ?? (await refreshAdminCsrfToken());
    await adminRequest<void>("auth/logout", {
      method: "POST",
      csrfToken: token,
    });
    channelRef.current?.postMessage({
      type: "session-ended",
    } satisfies CsrfSyncMessage);
    setCsrfToken(null);
    router.replace("/detective-admin/login");
    router.refresh();
  }, [csrfToken, router]);

  const value = useMemo(
    () => ({ user, csrfToken, csrfError, logout }),
    [user, csrfToken, csrfError, logout],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return value;
}
