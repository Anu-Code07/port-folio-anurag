"use client";
import { useEffect } from "react";

/**
 * Loads the motion system (GSAP, ScrollTrigger, Lenis) once the page is idle, so it never competes with first paint.
 * The page is complete and readable without it.
 */
export function Motion() {
  useEffect(() => {
    let stop: (() => void) | void, dead = false;
    const go = () => import("./motion-impl").then((m) => { if (!dead) stop = m.start(); });
    const idle = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 1500 }) : window.setTimeout(go, 300);
    return () => {
      dead = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle as number); else clearTimeout(idle as number);
      stop?.();
    };
  }, []);
  return null;
}
