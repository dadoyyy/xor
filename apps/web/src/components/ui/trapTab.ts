/** Keeps Tab inside a floating panel. Returns true when it handled the key. */
export function trapTab(e: React.KeyboardEvent): boolean {
  if (e.key !== "Tab") return false;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)")].filter((x) => x.tabIndex >= 0 && x.offsetParent);
  const edge = e.shiftKey ? items[0] : items.at(-1);
  e.stopPropagation(); // the pop-up behind has its own Tab loop
  if (document.activeElement !== edge) return true;
  e.preventDefault();
  (e.shiftKey ? items.at(-1) : items[0])?.focus();
  return true;
}
