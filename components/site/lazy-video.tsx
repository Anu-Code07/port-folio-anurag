"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A looping demo video that costs nothing until it is near the screen: no poster, no bytes, space reserved by
 * width/height so nothing shifts. Near the screen it loads and plays; off screen it pauses. Reduced motion: poster only.
 */
export function LazyVideo({ src, poster, alt, width, height }: { src: string; poster: string; alt: string; width: number; height: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (!e) return;
      if (e.isIntersecting) { setNear(true); if (!still) v.play().catch(() => {}); }
      else v.pause();
    }, { rootMargin: "400px 0px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  // The first play() above runs before React has set src, and setting src cancels it. Start again once src is there.
  useEffect(() => {
    if (near && !matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.play().catch(() => {});
  }, [near]);
  return (
    <video
      ref={ref} width={width} height={height} muted loop playsInline preload="none"
      poster={near ? poster : undefined} src={near ? src : undefined} aria-label={alt}
      style={{ width: "100%", height: "auto", aspectRatio: `${width} / ${height}`, display: "block" }}
    />
  );
}
