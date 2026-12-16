import {
  isServer,
  MutationCache,
  QueryCache,
  QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessageOf, isApiError } from "@/utils/apiClient";

/**
 * What a mutation can declare in its `meta`. The cache-level handlers below act on it, so each
 * `useXxx` mutation hook only states its intent:
 *
 *   useMutation({ mutationFn: createSale, meta: { invalidates: [QUERY_KEYS.sales.all] } })
 */
export interface IMutationMeta extends Record<string, unknown> {
  /** Query keys to refresh after a successful write. */
  invalidates?: readonly QueryKey[];
  /** A success toast with the API's message is shown by default. `false`: the caller shows its own. */
  successToast?: false;
  /** Errors are shown as a toast by default. `false`: the caller handles them. */
  errorToast?: false;
}

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: IMutationMeta;
  }
}

let isRedirectingToLogin = false;

/** The session is gone (expired, signed out elsewhere, user removed): go back to /login. */
const handleSignedOut = (error: unknown): boolean => {
  if (!isApiError(error) || !error.isSignedOut) return false;
  if (!isRedirectingToLogin && window.location.pathname !== "/login") {
    isRedirectingToLogin = true;
    const loginUrl = new URL("/login", window.location.origin);
    loginUrl.searchParams.set("next", `${window.location.pathname}${window.location.search}`);
    // A full page load, so no data from the old session stays in memory.
    window.location.assign(loginUrl);
  }
  return true;
};

/** Retry only what can succeed on retry: dropped connections and server errors. */
const shouldRetry = (failureCount: number, error: unknown): boolean =>
  failureCount < 2 && isApiError(error) && (error.status === 0 || error.status >= 500);

const hasMessage = (data: unknown): data is { message: string } =>
  typeof data === "object" &&
  data !== null &&
  typeof (data as { message?: unknown }).message === "string";

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
    queryCache: new QueryCache({
      // Screens render their own error states; only a lost session is handled globally.
      onError: (error) => void handleSignedOut(error),
    }),
    mutationCache: new MutationCache({
      onSuccess: (data, _variables, _onMutateResult, mutation, context) => {
        const meta = mutation.meta;
        if (meta?.successToast !== false && hasMessage(data)) toast.success(data.message);
        // Not awaited: the sheet closes at once and lists refresh in the background.
        for (const queryKey of meta?.invalidates ?? []) {
          void context.client.invalidateQueries({ queryKey });
        }
      },
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (handleSignedOut(error)) return;
        if (mutation.meta?.errorToast === false) return;
        // For a validation error this says "Please check the highlighted fields"; the form puts
        // each message under its field (see utils/formErrors.ts).
        toast.error(errorMessageOf(error));
      },
    }),
  });

let browserQueryClient: QueryClient | undefined;

/**
 * A fresh client for each server render, one shared client in the browser (the pattern from the
 * Next.js TanStack Query guide), so the cache survives re-renders and suspensions.
 */
export const getQueryClient = (): QueryClient => {
  if (isServer) return createQueryClient();
  browserQueryClient ??= createQueryClient();
  return browserQueryClient;
};
