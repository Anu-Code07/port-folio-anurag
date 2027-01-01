/**
 * The phone's version of the orbiting dust: a small 2D canvas inside .hole, so it moves, blends and takes its theme color with
 * the black hole. No three.js. It runs only while its black hole is on screen, spins up with scroll speed, flares when the hero
 * feeds it ("feed" on the .hole element, from motion-impl.ts) and bursts when tapped.
 * With onOpen it starts with the opening: particles write the name, the name collapses into a point, and the black hole opens there.
 */
export function mountDust(canvas: HTMLCanvasElement, hole: HTMLElement, onOpen?: () => void): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) { onOpen?.(); return () => {}; }
  const N = 170, F = 90; // in orbit, and spare ones that fall in when it is fed
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const orbit = Array.from({ length: N }, () => ({ a: rnd(0, 6.283), r: 1.2 + Math.random() ** 2 * 2.9, lift: rnd(-0.07, 0.07), size: rnd(0.7, 1.9), kick: rnd(0.4, 1.8), light: rnd(0.35, 1) }));
  const fall = Array.from({ length: F }, () => ({ a: 0, r: 0, t: 1, speed: 1, size: 1 }));
  let next = 0, W = 0, H = 0, raf = 0, last = 0, rush = 0, kick = 0, flare = 0, lastY = scrollY;
  let clock = 0, shown = onOpen ? 0 : 1, opening = !!onOpen; // shown: how much of the orbit is visible
  const name: { x: number; y: number; fx: number; fy: number; d: number; size: number; hot: boolean }[] = [];
  const HOLD = 1.75, GONE = 2.6; // seconds: when the name lets go, when the last of it is in
  const write = () => {
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), face = document.querySelector(".glitch");
    c.width = Math.ceil(W); c.height = Math.ceil(H);
    if (!x || !face || !W) return;
    const f = getComputedStyle(face), px = Math.min(innerWidth * 0.27, H * 0.5);
    x.font = `${f.fontStyle} 700 ${px}px ${f.fontFamily}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("Anurag", W / 2, H / 2);
    const d = x.getImageData(0, 0, c.width, c.height).data, at: number[] = [];
    for (let v = 0; v < c.height; v += 2) for (let u = 0; u < c.width; u += 2) if (d[(v * c.width + u) * 4 + 3]! > 128) at.push(u, v);
    for (let i = 0; i < 1100 && at.length; i++) {
      const k = Math.floor(Math.random() * (at.length / 2)) * 2, a = rnd(0, 6.283), r = rnd(0.3, 0.75) * W;
      name.push({ x: at[k]! - W / 2, y: at[k + 1]! - H / 2, fx: Math.cos(a) * r, fy: Math.sin(a) * r * 0.55, d: Math.random(), size: rnd(0.8, 2), hot: Math.random() < 0.22 });
    }
  };
  const open = () => { if (!opening) return; opening = false; flare = 1.6; kick = 0.8; rush = 7; onOpen?.(); };

  const size = () => {
    const k = Math.min(devicePixelRatio, 2);
    W = canvas.clientWidth; H = canvas.clientHeight; // layout size: ignores the scroll scaling, so the bitmap never reallocates mid-scroll
    canvas.width = W * k; canvas.height = H * k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  };
  const feed = () => {
    flare = 1; rush = Math.max(rush, 3);
    for (let i = 0; i < 30; i++) { const p = fall[next]!; next = (next + 1) % F; p.a = rnd(0.5, 2.6); p.r = rnd(2, 3.4); p.t = 0; p.speed = rnd(0.9, 1.7); p.size = rnd(1, 2.2); } // from below, where the text was
  };
  const tap = (e: MouseEvent) => {
    if ((e.target as Element).closest("a, button, input")) return;
    const r = hole.getBoundingClientRect();
    if (r.width && Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.15) { kick = 1; flare = 1; rush = 7; }
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    rush += (Math.min(6, Math.abs(scrollY - lastY) / 8) - rush) * Math.min(1, dt * 3); lastY = scrollY;
    kick *= Math.exp(-dt * 1.7); flare *= Math.exp(-dt * 2.6);
    const cx = W / 2, cy = H / 2, R = W * 0.088; // the ring's share of the video frame
    ctx.clearRect(0, 0, W, H);
    if (!document.documentElement.classList.contains("splash")) clock += dt;
    if (!opening) shown += (1 - shown) * Math.min(1, dt * 3);
    if (name.length) {
      if (opening && (clock > GONE - 0.2 || scrollY > 60)) open(); // scrolling skips ahead
      if (clock > GONE || scrollY > 60) name.length = 0;
      for (const p of name) {
        const t = Math.min(1, Math.max(0, (clock - p.d * 0.35) / 0.75)), f = 1 - (1 - t) ** 3; // arrive
        const u = Math.min(1, Math.max(0, (clock - HOLD - p.d * 0.3) / 0.55)), k = 1 - u * u * u, a = u * u * 3.6; // spiral in
        const x = (p.fx + (p.x - p.fx) * f + Math.sin(clock * 5 + p.d * 40) * 0.5) * k, y = (p.fy + (p.y - p.fy) * f) * k;
        ctx.globalAlpha = f * Math.min(1, k * 4); ctx.fillStyle = p.hot ? "#8f6bff" : "#f4f0ff";
        ctx.fillRect(cx + x * Math.cos(a) - y * Math.sin(a), cy + (x * Math.sin(a) + y * Math.cos(a)), p.size, p.size);
      }
      ctx.globalAlpha = 1;
    } else if (opening) open();
    if (flare > 0.02) {
      const g = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 2.4);
      g.addColorStop(0, `rgba(150,110,255,${Math.min(0.9, 0.45 * flare)})`); g.addColorStop(1, "rgba(150,110,255,0)");
      ctx.fillStyle = g; ctx.fillRect(cx - R * 2.5, cy - R * 2.5, R * 5, R * 5);
    }
    ctx.fillStyle = "#e9e2ff";
    for (const p of orbit) {
      p.a += (dt * (1 + rush) * 1.5) / p.r;
      const r = R * (p.r + kick * p.kick), s = Math.sin(p.a), x = cx + Math.cos(p.a) * r, y = cy + s * r * (0.13 + kick * 0.5) + p.lift * R * 2;
      if (s < 0 && Math.abs(x - cx) < R) continue; // behind the black hole
      ctx.globalAlpha = shown * p.light * (0.55 + 0.45 * s) * Math.min(1, (W / 2 - Math.abs(x - cx)) / 30 + 0.05);
      ctx.fillRect(x, y, p.size, p.size);
    }
    for (const p of fall) {
      if (p.t >= 1) continue;
      p.t = Math.min(1, p.t + dt * p.speed);
      const k = 1 - p.t * p.t, a = p.a + p.t * p.t * 5, r = R * (0.5 + p.r * k);
      ctx.globalAlpha = Math.min(1, p.t * 5) * (0.3 + 0.7 * k);
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * (0.35 + 0.65 * k), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e?.isIntersecting) { last = performance.now(); lastY = scrollY; raf = requestAnimationFrame(frame); }
  });
  const ro = new ResizeObserver(size);
  size(); if (opening) write(); ro.observe(canvas); io.observe(hole);
  hole.addEventListener("feed", feed);
  addEventListener("click", tap);
  return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); hole.removeEventListener("feed", feed); removeEventListener("click", tap); };
}
