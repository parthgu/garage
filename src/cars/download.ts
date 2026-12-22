import type { ModelSource } from "./types";

/**
 * Downloading the model files, apart from what is then made of them (see scene/loadModel):
 * each file is asked for once however many times it is wanted, and reports how far it is.
 */

const inFlight = new Map<string, Promise<ArrayBuffer>>();
/** files that have been downloaded in full: the browser has them in its cache */
const done = new Set<string>();
const received = new Map<string, number>();

/** Called whenever another piece of a model has arrived. */
export const downloadListeners = new Set<() => void>();

/** How much of a model has been downloaded, 0..1. */
export function downloaded(source: ModelSource) {
  return done.has(source.url) ? 1 : Math.min(1, (received.get(source.url) ?? 0) / source.bytes);
}

async function read({ url }: ModelSource, priority: RequestPriority) {
  const response = await fetch(url, { priority });
  if (!response.ok || !response.body) throw new Error(`Could not load ${url} (${response.status}). See docs/MODEL.md.`);
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let bytes = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    chunks.push(value);
    bytes += value.byteLength;
    received.set(url, bytes);
    for (const listener of downloadListeners) listener();
  }
  done.add(url);
  return new Blob(chunks).arrayBuffer();
}

/** A model file's bytes. They are not held on to: asking again reads them from the browser's cache. */
export function download(source: ModelSource, priority: RequestPriority = "auto") {
  let file = inFlight.get(source.url);
  if (!file) {
    file = read(source, priority).finally(() => inFlight.delete(source.url));
    inFlight.set(source.url, file);
  }
  return file;
}

/**
 * Fetch models into the browser's cache, one after the other, for later. Stops at the next file
 * when `signal` says so (a car that is wanted now goes first).
 */
export async function downloadAhead(sources: ModelSource[], signal: AbortSignal) {
  // a visitor who asked the browser to go easy on data only downloads the cars they scroll to
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  for (const source of sources) {
    if (signal.aborted) return;
    if (done.has(source.url)) continue;
    // (it is asked for again, and the failure reported, if its row comes near)
    await download(source, "low").catch(() => {});
  }
}
