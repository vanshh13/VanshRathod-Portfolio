"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname } from "next/navigation";

const CONSENT_KEY = "portfolio.analytics-consent";
const VISITOR_TOKEN_KEY = "portfolio.analytics-visitor";
const SESSION_TOKEN_KEY = "portfolio.analytics-session";

type Consent = "accepted" | "rejected" | null;
type IngestionResponse = {
  success: true;
  data: {
    visitorToken: string;
    sessionToken: string;
  };
};

function subscribeToConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getConsentSnapshot(): Consent {
  const value = window.localStorage.getItem(CONSENT_KEY);
  return value === "accepted" || value === "rejected" ? value : null;
}

function subscribeToHydration() {
  return () => {};
}

async function forgetAnalytics(visitorToken: string) {
  const response = await fetch("/api/public-content/analytics/forget", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ visitorToken }),
  });

  if (!response.ok) {
    throw new Error(`Analytics deletion failed (${response.status})`);
  }
}

export function AnalyticsConsent() {
  const pathname = usePathname();
  const consent = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    () => null,
  );
  const ready = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [pendingForgetToken, setPendingForgetToken] = useState<string | null>(
    null,
  );
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const lastPathRef = useRef<string | null>(null);
  const ingestionQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const hostname = window.location.hostname;
    const isLocalHost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "[::1]" ||
      hostname.endsWith(".localhost");

    if (
      !ready ||
      isLocalHost ||
      consent !== "accepted" ||
      pathname.startsWith("/detective-admin")
    ) {
      return;
    }

    if (lastPathRef.current === pathname) return;
    lastPathRef.current = pathname;

    ingestionQueueRef.current = ingestionQueueRef.current
      .then(async () => {
        if (window.localStorage.getItem(CONSENT_KEY) !== "accepted") return;

        const visitorToken = window.localStorage.getItem(VISITOR_TOKEN_KEY);
        const sessionToken = window.sessionStorage.getItem(SESSION_TOKEN_KEY);
        const referrerUrl = document.referrer
          ? (() => {
              const referrer = new URL(document.referrer);
              return referrer.protocol === "https:" || referrer.protocol === "http:"
                ? referrer.origin
                : null;
            })()
          : null;
        const response = await fetch("/api/public-content/analytics/ingest", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            consent: true,
            ...(visitorToken ? { visitorToken } : {}),
            ...(sessionToken ? { sessionToken } : {}),
            referrerUrl,
            landingPath: visitorToken ? null : pathname,
            pageViews: [{ path: pathname, referrerUrl }],
            events: [],
          }),
        });

        const result = (await response.json()) as
          | IngestionResponse
          | { success: false; message?: string };
        if (!response.ok || !result.success) {
          throw new Error(
            "message" in result && result.message
              ? result.message
              : `Analytics ingestion failed (${response.status})`,
          );
        }

        if (window.localStorage.getItem(CONSENT_KEY) === "accepted") {
          window.localStorage.setItem(
            VISITOR_TOKEN_KEY,
            result.data.visitorToken,
          );
          window.sessionStorage.setItem(
            SESSION_TOKEN_KEY,
            result.data.sessionToken,
          );
        }
      })
      .catch((error: unknown) => {
        console.error("Unable to record consented analytics", error);
      });
  }, [consent, pathname, ready]);

  const acceptAnalytics = () => {
    window.localStorage.setItem(CONSENT_KEY, "accepted");
    window.dispatchEvent(new Event("storage"));
    setPrivacyError(null);
    setIsPanelOpen(false);
  };

  const rejectAnalytics = async () => {
    const visitorToken = window.localStorage.getItem(VISITOR_TOKEN_KEY);
    window.localStorage.setItem(CONSENT_KEY, "rejected");
    window.dispatchEvent(new Event("storage"));
    window.localStorage.removeItem(VISITOR_TOKEN_KEY);
    window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
    setIsPanelOpen(false);
    setPrivacyError(null);

    if (visitorToken) {
      setPendingForgetToken(visitorToken);
      try {
        await ingestionQueueRef.current;
        await forgetAnalytics(visitorToken);
        setPendingForgetToken(null);
      } catch (error) {
        console.error("Unable to delete consented analytics", error);
        setPrivacyError(
          "Analytics could not be deleted right now. You can retry from Privacy settings.",
        );
      }
    }
  };

  const retryForget = async () => {
    if (!pendingForgetToken) return;

    try {
      await forgetAnalytics(pendingForgetToken);
      setPendingForgetToken(null);
      setPrivacyError(null);
    } catch (error) {
      console.error("Unable to delete consented analytics", error);
      setPrivacyError(
        "Analytics could not be deleted right now. Please try again.",
      );
    }
  };

  if (pathname.startsWith("/detective-admin")) return null;
  const showPanel = isPanelOpen || (ready && consent === null);

  return (
    <aside className="fixed bottom-4 right-4 z-[60] max-w-[calc(100vw-2rem)]">
      {ready && showPanel ? (
        <section
          aria-labelledby="analytics-consent-title"
          className="w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-border bg-background p-5 text-foreground shadow-2xl"
        >
          <h2 id="analytics-consent-title" className="font-semibold">
            Privacy settings
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Allow privacy-friendly analytics to help improve this portfolio?
            Only page paths and limited usage events are collected. You can
            change your choice at any time.
          </p>
          {privacyError ? (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {privacyError}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={acceptAnalytics}
              className="min-h-10 rounded-full bg-brand px-4 text-sm font-semibold text-brand-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Allow analytics
            </button>
            <button
              type="button"
              onClick={() => void rejectAnalytics()}
              className="min-h-10 rounded-full border border-border px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {consent === "accepted" ? "Withdraw consent" : "Decline"}
            </button>
            {pendingForgetToken ? (
              <button
                type="button"
                onClick={() => void retryForget()}
                className="min-h-10 rounded-full border border-border px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Retry deletion
              </button>
            ) : null}
          </div>
        </section>
      ) : ready ? (
        <button
          type="button"
          onClick={() => setIsPanelOpen(true)}
          className="rounded-full border border-border bg-background/90 px-4 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Privacy settings
        </button>
      ) : null}
    </aside>
  );
}
