"use client";

import { useRef, type TouchEvent } from "react";

// A deliberate swipe sideways, made on the manuscript itself. It has to be
// long, quick and mostly sideways so that scrolling, moving the cursor or
// dragging a selection handle never counts, and it is ignored when it starts at
// the very edge of the screen, where phones keep their own "back" gesture.
const MIN_DISTANCE = 90; // px, either way
const MAX_DURATION = 700; // ms
const SIDEWAYS_RATIO = 2; // at least twice as far across as up or down
const EDGE_GUARD = 28; // px from either side of the screen

export type SwipeDirection = "left" | "right";

function textIsSelected(): boolean {
  const selection = window.getSelection();
  return !!selection && !selection.isCollapsed;
}

export function useChapterSwipe({
  enabled,
  onSwipe,
}: {
  enabled: boolean;
  onSwipe: (direction: SwipeDirection) => void;
}) {
  const start = useRef<{ x: number; y: number; at: number } | null>(null);

  function onTouchStart(e: TouchEvent) {
    const touch = e.touches[0];
    const ok =
      enabled &&
      e.touches.length === 1 &&
      !!touch &&
      touch.clientX > EDGE_GUARD &&
      touch.clientX < window.innerWidth - EDGE_GUARD &&
      !textIsSelected();
    start.current = ok ? { x: touch.clientX, y: touch.clientY, at: Date.now() } : null;
  }

  function onTouchEnd(e: TouchEvent) {
    const from = start.current;
    start.current = null;
    const touch = e.changedTouches[0];
    if (!from || !touch || !enabled || textIsSelected()) return;
    const dx = touch.clientX - from.x;
    const dy = touch.clientY - from.y;
    if (Math.abs(dx) < MIN_DISTANCE) return; // not far enough sideways
    if (Date.now() - from.at > MAX_DURATION) return; // a slow drag, not a swipe
    if (Math.abs(dx) < Math.abs(dy) * SIDEWAYS_RATIO) return; // mostly up or down: a scroll
    onSwipe(dx < 0 ? "left" : "right");
  }

  function onTouchCancel() {
    start.current = null;
  }

  return { onTouchStart, onTouchEnd, onTouchCancel };
}
