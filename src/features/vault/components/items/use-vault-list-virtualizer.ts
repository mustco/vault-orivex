"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

export type VirtualVaultItem = {
  index: number;
  start: number;
};

type Viewport = {
  start: number;
  end: number;
};

type UseVaultListVirtualizerOptions = {
  count: number;
  enabled: boolean;
  estimateSize: number;
  gap?: number;
  overscan?: number;
  resetKey: unknown;
  scrollContainer: HTMLElement | null;
  stickyHeader: HTMLElement | null;
};

const EMPTY_VIEWPORT: Viewport = { start: 0, end: 0 };

function lowerBound(values: readonly number[], value: number): number {
  let low = 0;
  let high = values.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (values[middle] < value) low = middle + 1;
    else high = middle;
  }

  return low;
}

/**
 * Keeps the vault's DOM window small while the decrypted collection remains in
 * memory. Measurements make the mobile cards safe to virtualize even when a
 * card grows to show a TOTP code.
 */
export function useVaultListVirtualizer({
  count,
  enabled,
  estimateSize,
  gap = 0,
  overscan = 8,
  resetKey,
  scrollContainer,
  stickyHeader,
}: UseVaultListVirtualizerOptions) {
  const [listElement, setListElement] = useState<HTMLUListElement | null>(null);
  const measurementsRef = useRef(new Map<number, number>());
  const observersRef = useRef(new Map<number, ResizeObserver>());
  const callbacksRef = useRef(new Map<number, (node: HTMLLIElement | null) => void>());
  const viewportRef = useRef<Viewport>(EMPTY_VIEWPORT);
  const pendingScrollAdjustmentRef = useRef(0);
  const [measurementVersion, setMeasurementVersion] = useState(0);
  const [viewport, setViewport] = useState<Viewport>(EMPTY_VIEWPORT);

  const disconnectMeasurement = useCallback((index: number) => {
    observersRef.current.get(index)?.disconnect();
    observersRef.current.delete(index);
  }, []);

  // Refs assigned through .current do not cause a render. Keeping the mounted
  // element in state guarantees the viewport effect runs after a fresh unlock.
  const listRef = useCallback((node: HTMLUListElement | null) => {
    setListElement((current) => current === node ? current : node);
  }, []);

  const firstVisibleIndex = useCallback((offset: number) => {
    let end = 0;
    for (let index = 0; index < count; index += 1) {
      end += measurementsRef.current.get(index) ?? estimateSize;
      if (end >= offset) return index;
    }
    return count;
  }, [count, estimateSize]);

  const recordMeasurement = useCallback((index: number, height: number) => {
    const nextSize = Math.max(1, height + gap);
    const previousSize = measurementsRef.current.get(index) ?? estimateSize;
    if (Math.abs(previousSize - nextSize) < 0.5) return;

    const { start, end } = viewportRef.current;
    const anchorIndex = end > start ? firstVisibleIndex(start) : 0;
    // A size correction above the first visible item would otherwise move its
    // position on screen. Apply the same delta to scrollTop after React has
    // committed the new total list height.
    if (index < anchorIndex) {
      pendingScrollAdjustmentRef.current += nextSize - previousSize;
    }
    measurementsRef.current.set(index, nextSize);
    setMeasurementVersion((version) => version + 1);
  }, [estimateSize, firstVisibleIndex, gap]);

  const observeNode = useCallback((index: number, node: HTMLLIElement | null) => {
    disconnectMeasurement(index);
    if (!node) return;

    const measure = () => recordMeasurement(index, node.getBoundingClientRect().height);
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observersRef.current.set(index, observer);
  }, [disconnectMeasurement, recordMeasurement]);

  const measureElement = useCallback((index: number) => {
    const existing = callbacksRef.current.get(index);
    if (existing) return existing;

    const callback = (node: HTMLLIElement | null) => observeNode(index, node);
    callbacksRef.current.set(index, callback);
    return callback;
  }, [observeNode]);

  useLayoutEffect(() => {
    for (const observer of observersRef.current.values()) observer.disconnect();
    observersRef.current.clear();
    callbacksRef.current.clear();
    measurementsRef.current.clear();
    pendingScrollAdjustmentRef.current = 0;
    viewportRef.current = EMPTY_VIEWPORT;
    setViewport(EMPTY_VIEWPORT);
    setMeasurementVersion((version) => version + 1);
  }, [count, enabled, estimateSize, gap, resetKey]);

  useLayoutEffect(() => {
    const adjustment = pendingScrollAdjustmentRef.current;
    pendingScrollAdjustmentRef.current = 0;
    if (!enabled || adjustment === 0) return;

    // The Vault page normally owns scrolling. The window fallback preserves
    // the anchor in browser configurations that promote scrolling to document.
    if (scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight) {
      scrollContainer.scrollTop += adjustment;
    } else {
      window.scrollBy(0, adjustment);
    }
  }, [enabled, measurementVersion, scrollContainer]);

  useLayoutEffect(() => {
    if (!enabled) {
      setViewport(EMPTY_VIEWPORT);
      return;
    }

    const list = listElement;
    if (!scrollContainer || !list) return;

    let frame = 0;
    let settleFrame = 0;
    const updateViewport = () => {
      const listRect = list.getBoundingClientRect();
      const containerRect = scrollContainer.getBoundingClientRect();
      const visualViewport = window.visualViewport;
      const windowTop = visualViewport?.offsetTop ?? 0;
      const windowBottom = windowTop + (visualViewport?.height ?? window.innerHeight);
      const scrollViewportTop = Math.max(windowTop, containerRect.top);
      const scrollViewportBottom = Math.min(windowBottom, containerRect.bottom);
      const stickyBottom = stickyHeader?.getBoundingClientRect().bottom ?? scrollViewportTop;
      // The actual visible area is the intersection of the document viewport
      // and the Vault scroller, below its sticky toolbar. This remains correct
      // whether the browser scrolls the page or the nested Vault container.
      const viewportTop = Math.max(scrollViewportTop, stickyBottom);
      const viewportBottom = scrollViewportBottom;
      const next: Viewport = {
        start: Math.max(0, viewportTop - listRect.top),
        end: Math.max(0, viewportBottom - listRect.top),
      };
      viewportRef.current = next;

      setViewport((current) =>
        Math.abs(current.start - next.start) < 0.5 &&
        Math.abs(current.end - next.end) < 0.5
          ? current
          : next,
      );
    };
    const scheduleViewportUpdate = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateViewport();
      });
    };
    const onScroll = () => scheduleViewportUpdate();

    // Measure synchronously, then settle across layout frames after the vault
    // has unlocked. A first render can otherwise occur before the mobile
    // dashboard has its final height and leave the safety fallback permanent.
    updateViewport();
    let remainingSettles = 3;
    const settleViewport = () => {
      updateViewport();
      if (remainingSettles > 0) {
        remainingSettles -= 1;
        settleFrame = window.requestAnimationFrame(settleViewport);
      }
    };
    settleFrame = window.requestAnimationFrame(settleViewport);

    // Capture catches both a document scroll and scroll events from the nested
    // Vault scroller, which varies across mobile browsers and DevTools modes.
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onScroll);
    const observer = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(scheduleViewportUpdate);
    observer?.observe(scrollContainer);
    observer?.observe(list);
    if (stickyHeader) observer?.observe(stickyHeader);
    const visualViewport = window.visualViewport;
    visualViewport?.addEventListener("resize", onScroll);
    visualViewport?.addEventListener("scroll", onScroll);

    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      if (settleFrame !== 0) window.cancelAnimationFrame(settleFrame);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      observer?.disconnect();
      visualViewport?.removeEventListener("resize", onScroll);
      visualViewport?.removeEventListener("scroll", onScroll);
    };
  }, [enabled, listElement, resetKey, scrollContainer, stickyHeader]);

  useLayoutEffect(
    () => () => {
      for (const observer of observersRef.current.values()) observer.disconnect();
      observersRef.current.clear();
    },
    [],
  );

  const measurements = useMemo(() => {
    const starts: number[] = [];
    const ends: number[] = [];
    let totalSize = 0;

    for (let index = 0; index < count; index += 1) {
      starts.push(totalSize);
      totalSize += measurementsRef.current.get(index) ?? estimateSize;
      ends.push(totalSize);
    }

    return {
      starts,
      ends,
      totalSize: count > 0 ? Math.max(0, totalSize - gap) : 0,
    };
  }, [count, estimateSize, gap, measurementVersion]);

  const virtualItems = useMemo<VirtualVaultItem[]>(() => {
    if (!enabled || count === 0) return [];

    const firstVisible = lowerBound(measurements.ends, viewport.start);
    const firstPastVisible = lowerBound(measurements.starts, viewport.end);
    const start = Math.max(0, firstVisible - overscan);
    const end = Math.min(count, Math.max(firstVisible + 1, firstPastVisible) + overscan);
    const fallbackEnd = Math.min(count, Math.max(1, overscan * 2));

    return Array.from(
      { length: Math.max(0, (viewport.end > viewport.start ? end : fallbackEnd) - start) },
      (_, offset) => {
        const index = start + offset;
        return { index, start: measurements.starts[index] };
      },
    );
  }, [count, enabled, measurements.ends, measurements.starts, overscan, viewport]);

  return {
    listRef,
    measureElement,
    totalSize: measurements.totalSize,
    virtualItems,
    isReady: viewport.end > viewport.start,
  };
}
