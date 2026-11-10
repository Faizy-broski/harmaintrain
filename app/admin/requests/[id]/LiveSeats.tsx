"use client";

import { useEffect, useState } from "react";

type Answer =
  | { state: "ok"; seats: number | null; need: number }
  | { state: "unlisted"; train: string }
  | { state: "error" };

/** Shows HHR's live seat count for a booking's train. Loads after the page is on screen. */
export default function LiveSeats({ id }: { id: number }) {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    fetch(`/admin/requests/${id}/seats`, { signal: ctrl.signal, cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<Answer>) : ({ state: "error" } as Answer)))
      .then(setAnswer)
      .catch(() => setAnswer({ state: "error" }))
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [id]);

  if (!answer) return <span className="text-gray-400">Checking HHR…</span>;
  if (answer.state === "error") return <span className="text-amber-700">Could not check (HHR unreachable)</span>;
  if (answer.state === "unlisted") {
    return <span className="text-red-700 font-semibold">Train {answer.train} is not listed by HHR for this date</span>;
  }
  if (answer.seats === null) return <span className="text-amber-700">HHR shows no seat count</span>;
  const short = answer.seats < answer.need;
  return (
    <span
      className={short ? "text-red-700 font-semibold" : "text-emerald-700 font-semibold"}
      title="Total across all coaches of this class, not one coach"
    >
      {answer.seats} left (all coaches) {short ? `— this request needs ${answer.need}` : `— enough for ${answer.need}`}
    </span>
  );
}
