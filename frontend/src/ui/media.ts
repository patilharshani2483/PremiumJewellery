import { useSyncExternalStore } from "react";

/** Whether a media query holds now, and again whenever the window is resized or a phone is turned. */
export function useMedia(query: string) {
  return useSyncExternalStore((tell) => { const m = matchMedia(query); m.addEventListener("change", tell); return () => m.removeEventListener("change", tell); }, () => matchMedia(query).matches);
}
