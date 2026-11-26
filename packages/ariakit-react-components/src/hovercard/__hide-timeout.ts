const hideTimeoutCleanups = new WeakMap<HTMLElement, () => void>();

export function registerHovercardHideTimeout(
  element: HTMLElement,
  cancel: () => void,
) {
  hideTimeoutCleanups.set(element, cancel);
  return () => hideTimeoutCleanups.delete(element);
}

export function cancelHovercardHide(element: HTMLElement | null) {
  if (!element) return;
  hideTimeoutCleanups.get(element)?.();
}
