"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

interface LoadingContextValue {
  /** Whether at least one tracked request is in flight. */
  isLoading: boolean;
  /** Wrapper around fetch that toggles the global loader for the request's lifetime. */
  apiFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  /** Manually mark a task as started. Returns a function to mark it as done. */
  startTask: () => () => void;
}

const LoadingContext = createContext<LoadingContextValue | null>(null);

export function LoadingProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [pending, setPending] = useState(0);
  const pendingRef = useRef(0);

  const startTask = useCallback((): (() => void) => {
    pendingRef.current += 1;
    setPending(pendingRef.current);
    let stopped = false;
    return () => {
      if (stopped) {
        return;
      }
      stopped = true;
      pendingRef.current = Math.max(0, pendingRef.current - 1);
      setPending(pendingRef.current);
    };
  }, []);

  const apiFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const done = startTask();
      try {
        return await fetch(input, init);
      } finally {
        done();
      }
    },
    [startTask]
  );

  const value = useMemo<LoadingContextValue>(
    () => ({ isLoading: pending > 0, apiFetch, startTask }),
    [pending, apiFetch, startTask]
  );

  return (
    <LoadingContext.Provider value={value}>
      {children}
      {pending > 0 && (
        <div className="loader-overlay" role="status" aria-live="polite" aria-label="Loading">
          <div className="loader-box">
            <span className="loader-spinner" />
            <span className="loader-text">Loading…</span>
          </div>
        </div>
      )}
    </LoadingContext.Provider>
  );
}

export function useLoading(): LoadingContextValue {
  const ctx = useContext(LoadingContext);
  if (!ctx) {
    throw new Error("useLoading must be used within a LoadingProvider");
  }
  return ctx;
}
