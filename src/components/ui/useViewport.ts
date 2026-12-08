"use client";

import { useSyncExternalStore } from "react";

let cached = { w: 1440, h: 900 };
const subscribe = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
const snapshot = () => {
  if (cached.w !== window.innerWidth || cached.h !== window.innerHeight) cached = { w: window.innerWidth, h: window.innerHeight };
  return cached;
};
const serverSnapshot = () => cached;

/** Window size, for the few pieces of DOM that are positioned relative to the car. */
export function useViewport() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
