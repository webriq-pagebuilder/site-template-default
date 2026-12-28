import { useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { getSessionClient } from "./sanity.session";

const DEBOUNCE_MS = 300;
const POLL_MS = 5000;

interface DraftUpdatesOptions {
  enabled: boolean;
  onChange: (documentId?: string) => void;
  query?: string;
  /** Poll when the viewer has no Studio session to listen with. */
  poll?: boolean;
}

/**
 * Calls `onChange` when content is edited. The browser only learns *that*
 * something changed, through the editor's own Studio session. Draft content is
 * always read on the server, so no API token is sent to the browser.
 */
export function useDraftUpdates({
  enabled,
  onChange,
  query = `*[!(_id in path("_.**"))]`,
  poll = true,
}: DraftUpdatesOptions) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!enabled) return;

    let isActive = true;
    let debounce: ReturnType<typeof setTimeout>;
    let interval: ReturnType<typeof setInterval>;
    let subscription: { unsubscribe: () => void } | undefined;

    const startPolling = () => {
      if (!isActive || !poll) return;
      interval = setInterval(() => {
        if (document.visibilityState === "visible") onChangeRef.current();
      }, POLL_MS);
    };

    getSessionClient().then((client) => {
      if (!isActive) return;
      if (!client) return startPolling();

      subscription = client
        .listen(query, {}, { includeResult: false, visibility: "query" })
        .subscribe({
          next: (event) => {
            if (event.type !== "mutation") return;
            clearTimeout(debounce);
            debounce = setTimeout(
              () => onChangeRef.current(event.documentId),
              DEBOUNCE_MS
            );
          },
          error: startPolling,
        });
    });

    return () => {
      isActive = false;
      clearTimeout(debounce);
      clearInterval(interval);
      subscription?.unsubscribe();
    };
  }, [enabled, query, poll]);
}

/** Re-runs the page's getStaticProps on every edit, for live draft previews. */
export function usePreviewRefresh() {
  const router = useRouter();

  useDraftUpdates({
    enabled: true,
    onChange: () => {
      // A URL with a hash is treated as an in-page jump and would not refetch
      const [url] = router.asPath.split("#");
      router.replace(url, undefined, { scroll: false });
    },
  });
}
