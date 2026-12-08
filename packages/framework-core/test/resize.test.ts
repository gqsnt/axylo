import { observeContainerSize, type ContainerSize } from "@axylo/framework-core";
import { afterEach, expect, test, vi } from "vitest";

function setupObserver() {
  const element = {} as HTMLElement;
  const observe = vi.fn();
  const disconnect = vi.fn();
  const onResize = vi.fn<(size: ContainerSize) => void>();
  let notify: (entries: { contentRect: ContainerSize }[]) => void;

  vi.stubGlobal("ResizeObserver", class {
    readonly observe = observe;
    readonly disconnect = disconnect;

    constructor(callback: typeof notify) {
      notify = callback;
    }
  });

  const cleanup = observeContainerSize(element, onResize);
  return {
    element,
    observe,
    disconnect,
    onResize,
    cleanup,
    resize(width: number, height: number) {
      notify([{ contentRect: { width, height } }]);
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

test("returns a no-op cleanup when ResizeObserver is unavailable", () => {
  vi.stubGlobal("ResizeObserver", undefined);
  const onResize = vi.fn();
  const cleanup = observeContainerSize({} as HTMLElement, onResize);

  cleanup();
  cleanup();

  expect(onResize).not.toHaveBeenCalled();
});

test("observes the container and reports positive sizes in integer pixels", () => {
  const { element, observe, onResize, resize } = setupObserver();

  expect(observe.mock.calls).toEqual([[element]]);
  expect(onResize).not.toHaveBeenCalled();
  resize(100.2, 60.7);
  resize(100.2, 61.5);
  resize(100.6, 61.5);

  expect(onResize.mock.calls).toEqual([
    [{ width: 100, height: 61 }],
    [{ width: 100, height: 62 }],
    [{ width: 101, height: 62 }],
  ]);
});

test("deduplicates identical rounded sizes", () => {
  const { onResize, resize } = setupObserver();

  resize(100.1, 60.1);
  resize(100.1, 60.1);
  resize(100.4, 59.9);

  expect(onResize.mock.calls).toEqual([[{ width: 100, height: 60 }]]);
});

test("ignores non-positive dimensions without forgetting the last reported size", () => {
  const { onResize, resize } = setupObserver();

  resize(100, 60);
  resize(0, 60);
  resize(100, 0);
  resize(-2, 60);
  resize(100, -2);
  resize(0.4, 60);
  resize(100, 60);

  expect(onResize.mock.calls).toEqual([[{ width: 100, height: 60 }]]);
});

test("disconnects once and suppresses notifications after cleanup", () => {
  const { cleanup, disconnect, onResize, resize } = setupObserver();

  resize(100, 60);
  cleanup();
  cleanup();
  resize(200, 80);

  expect(disconnect).toHaveBeenCalledTimes(1);
  expect(onResize.mock.calls).toEqual([[{ width: 100, height: 60 }]]);
});
