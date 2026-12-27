/**
 * When the browser last got each screen. Next keeps visited screens so tabs open
 * at once; this says when a kept screen is old enough to refresh behind the scenes.
 */
const got = new Map<string, number>();
export const OLD_MS = 15_000;

/** A screen was fetched, unless we already hold a copy of it. */
export function noteCopy(path: string) {
  if (!got.has(path)) got.set(path, Date.now());
}

export function isOldCopy(path: string) {
  const at = got.get(path);
  return at !== undefined && Date.now() - at > OLD_MS;
}

/** A refresh fetches the open screen and the tabs again, so every copy is as new as now. */
export function noteRefresh() {
  got.forEach((_, path) => got.set(path, Date.now()));
}

/** Something was saved without a refresh, like a studied card. Each screen updates when next opened. */
export function noteChange() {
  got.forEach((_, path) => got.set(path, 0));
}
