"use client";
import { useEffect, useRef, useState } from "react";

/**
 * The 3D pile beside package.json (desktop only; phones keep the plain JSON).
 * Lines carry data-dep; hovering one lights its box, hovering a box lights its line.
 */
export function StackScene({ names }: { names: { name: string; dev: boolean }[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ install: () => void } | null>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce), (max-width: 1000px), (pointer: coarse)").matches) return;
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
    let stop: (() => void) | undefined, dead = false;
    const lines = [...document.querySelectorAll<HTMLElement>("[data-dep]")];
    const onHot = (name: string | null) => lines.forEach((l) => l.classList.toggle("hot", l.dataset.dep === name));
    // load three.js and the physics only once the section is near
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      import("./stack-gl").then(({ mountStack }) => {
        if (dead || !ref.current) return;
        try {
          const s = mountStack(ref.current, names, onHot);
          api.current = s; stop = s.stop; setLive(true);
          const enter = (e: Event) => s.highlight((e.currentTarget as HTMLElement).dataset.dep ?? null);
          const leave = () => s.highlight(null);
          lines.forEach((l) => { l.addEventListener("pointerenter", enter); l.addEventListener("pointerleave", leave); });
          const base = stop;
          stop = () => { lines.forEach((l) => { l.removeEventListener("pointerenter", enter); l.removeEventListener("pointerleave", leave); }); base(); };
        } catch { /* the JSON stands on its own */ }
      });
    }, { rootMargin: "600px 0px" });
    if (ref.current) io.observe(ref.current);
    return () => { dead = true; io.disconnect(); stop?.(); };
  }, [names]);
  return (
    <div className={`pile${live ? " live" : ""}`}>
      <canvas ref={ref} aria-hidden="true" />
      {live && <button type="button" className="reinstall" onClick={() => api.current?.install()}><span>$</span> npm install</button>}
      {live && <p className="pile-note mono" aria-hidden="true">push the boxes around · hover a line</p>}
    </div>
  );
}
