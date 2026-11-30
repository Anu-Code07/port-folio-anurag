"use client";
import { useEffect, useRef } from "react";

/**
 * Mounts the 3D layer after hydration, on desktop only. Phones, touch devices, reduced motion and no WebGL get the plain page:
 * three.js is never downloaded there, so scrolling stays native-smooth.
 */
export function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce), (max-width: 760px), (pointer: coarse)").matches) return;
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
    let stop: (() => void) | undefined, dead = false;
    const idle = (f: () => void) => (window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 2000 }) : window.setTimeout(f, 400));
    idle(() => import("./scene-gl").then(({ mountScene }) => {
      if (dead || !ref.current) return;
      try { stop = mountScene(ref.current); } catch { /* the page is complete without it */ }
    }));
    return () => { dead = true; stop?.(); };
  }, []);
  return <canvas ref={ref} className="scene" aria-hidden="true" />;
}
