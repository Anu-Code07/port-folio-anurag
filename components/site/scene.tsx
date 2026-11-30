"use client";
import { useEffect, useRef } from "react";

/**
 * Mounts the 3D layer after hydration, on desktop only. Phones, touch devices, reduced motion and no WebGL get the plain page:
 * three.js is never downloaded there, so scrolling stays native-smooth.
 */
export function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce), (max-width: 760px), (pointer: coarse)").matches) return void document.documentElement.classList.add("released");
    const probe = document.createElement("canvas");
    const skip = () => document.documentElement.classList.add("released"); // nothing to wait for
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return skip();
    let stop: (() => void) | undefined, dead = false;
    const failsafe = setTimeout(skip, 3200); // the intro never holds the page longer than this
    import("./scene-gl").then(({ mountScene }) => {
      if (dead || !ref.current) return;
      try { stop = mountScene(ref.current); } catch { skip(); /* the page is complete without it */ }
    }, skip);
    return () => { dead = true; clearTimeout(failsafe); stop?.(); };
  }, []);
  return <canvas ref={ref} className="scene" aria-hidden="true" />;
}
