"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-fetches the list every so often while the tab is visible, so new requests show up on their own. */
export default function AutoRefresh({ seconds = 45 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);

  return null;
}
