"use client";

import { useEffect, useRef } from "react";
import type { FunnelEventName, FunnelProps } from "./funnel";
import { trackFunnelEvent } from "./store";

/**
 * Records a page-view funnel event once per mount. The ref guard keeps React
 * Strict Mode's double effect invocation in development from double-counting.
 */
export function useTrackOnce(name: FunnelEventName, props?: FunnelProps): void {
  const sent = useRef<FunnelEventName | null>(null);
  const propsRef = useRef(props);

  useEffect(() => {
    if (sent.current === name) return;
    sent.current = name;
    trackFunnelEvent(name, propsRef.current ?? {});
  }, [name]);
}
