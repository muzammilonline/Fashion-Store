"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 15;

// While the webhook hasn't recorded the payment yet, re-render the server
// component every few seconds (about 30s in total). It only re-reads the
// order; it never changes it. Unmounts as soon as the status moves on.
export function RefreshWhilePending() {
  const router = useRouter();
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      router.refresh();
      if (attempts >= MAX_ATTEMPTS) {
        clearInterval(timer);
        setGaveUp(true);
      }
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [router]);

  if (!gaveUp) return null;
  return (
    <p className="mt-3 type-caption">
      This is taking longer than usual. You don&apos;t need to pay again. We
      email your receipt as soon as the payment is confirmed, or{" "}
      <button
        type="button"
        onClick={() => router.refresh()}
        className="text-foreground link"
      >
        check again
      </button>
      .
    </p>
  );
}
