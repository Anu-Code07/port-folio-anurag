"use client";
import { useEffect, useRef, useState } from "react";

const POSTER = "/hero/blackhole-poster.webp";

/**
 * The black hole beside the headline. Decoration only: it loads once the page is idle, so the headline still paints first,
 * and it pauses off screen. Reduced motion, data saver and browsers that can't play the file get the still frame.
 * One column layouts (phones, tablets) get a smaller file than desktop. On scroll it grows
 * and swallows the hero (motion-impl.ts) while the 3D dust orbits it (scene-gl.ts). Placement, blending and the per-theme colors are in globals.css under .hole.
 */
export function BlackHole({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<"wait" | "still" | "play">("wait");
  const [src, setSrc] = useState<string>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const pick = () => {
      setSrc(matchMedia("(max-width: 1000px)").matches ? "/hero/blackhole-540.webm" : "/hero/blackhole-900.webm");
      setMode(reduce.matches || saveData ? "still" : "play");
    };
    // nothing is fetched until the page is idle and this one is near the screen
    const near = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      near.disconnect(); pick(); reduce.addEventListener("change", pick);
    }, { rootMargin: "500px 0px" });
    const watch = () => { if (ref.current) near.observe(ref.current); };
    const idle = typeof window.requestIdleCallback === "function";
    const id = idle ? window.requestIdleCallback(watch, { timeout: 2000 }) : window.setTimeout(watch, 400);
    return () => {
      if (idle) window.cancelIdleCallback(id); else clearTimeout(id);
      near.disconnect();
      reduce.removeEventListener("change", pick);
    };
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (mode === "still") v.load(); // drops a playing video and shows the poster when motion is turned off
    if (mode !== "play") return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) v.play().catch(() => { /* the still frame stays */ });
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [mode]);

  // Shown only once there is a picture, so it opens in one go instead of popping in halfway through the fade. A video that
  // can't start (low-power mode, no VP9) gives way to the still frame.
  useEffect(() => {
    const v = ref.current;
    if (!v || mode === "wait") return;
    const show = () => setReady(true);
    const still = new Image();
    let late = 0;
    still.onload = () => { if (mode === "still") show(); else late = window.setTimeout(show, 2500); };
    still.src = POSTER;
    if (v.readyState >= 2) show();
    v.addEventListener("loadeddata", show);
    return () => { still.onload = null; clearTimeout(late); v.removeEventListener("loadeddata", show); };
  }, [mode]);

  return (
    <div className={`hole ${className}`} aria-hidden="true">
      <video
        ref={ref} className={ready ? "on" : undefined} width={1600} height={900}
        muted loop playsInline preload={mode === "play" ? "auto" : "none"} tabIndex={-1}
        poster={mode === "wait" ? undefined : POSTER}
        src={mode === "play" ? src : undefined}
      />
    </div>
  );
}
