export interface ContainerSize {
  readonly width: number;
  readonly height: number;
}

export function observeContainerSize(
  element: HTMLElement,
  onResize: (size: ContainerSize) => void,
): () => void {
  if (typeof ResizeObserver === "undefined") return () => {};

  let active = true;
  let lastWidth = 0;
  let lastHeight = 0;
  const observer = new ResizeObserver((entries) => {
    for (const { contentRect } of entries) {
      if (!active) return;
      const width = Math.round(contentRect.width);
      const height = Math.round(contentRect.height);
      if (width <= 0 || height <= 0 || (width === lastWidth && height === lastHeight)) continue;

      lastWidth = width;
      lastHeight = height;
      onResize({ width, height });
    }
  });
  observer.observe(element);

  return () => {
    if (!active) return;
    active = false;
    observer.disconnect();
  };
}
