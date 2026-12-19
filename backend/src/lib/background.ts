import { waitUntil } from "@vercel/functions";

/** Work that may finish after the response is sent. On Vercel the function would otherwise be paused before it completes. */
export function background(work: Promise<unknown>) {
  const safe = work.catch((e) => console.error("[background]", e));
  if (process.env.VERCEL) waitUntil(safe);
}
