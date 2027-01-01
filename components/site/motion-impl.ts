import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * One motion system for the page, loaded after first paint (see motion.tsx). Load: the intro rises and the hero's git graph draws its lanes.
 * Scroll (the signature): the branch rail draws down the work, each commit lands as it reaches the reading line
 * (node fills, hash types in), screenshots unroll, and career branches draw their merge into main.
 * Everything is scrubbed or reversible, so scrolling back un-writes the history. Reduced motion: shown, not moved.
 */
export function start(): (() => void) | void {
  const root = document.documentElement;
  const main = document.querySelector("main");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const commits = [...document.querySelectorAll<HTMLElement>("[data-commit]")];

  if (reduce) {
    main?.classList.add("ready");
    commits.forEach((c) => c.classList.add("landed"));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ duration: 1.25, smoothWheel: true, anchors: { offset: -80 } });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const mm = gsap.matchMedia(); // desktop-only effects; reverted with the rest
  const ctx = gsap.context(() => {
    // Load: let the rise transitions run, then draw the hero graph top to bottom.
    requestAnimationFrame(() => main?.classList.add("ready"));
    gsap.fromTo("[data-lane]", { "--draw": 0 }, { "--draw": 1, duration: 0.5, ease: "power2.out", stagger: 0.12, delay: 0.45 });
    gsap.from(".graph .dot", { scale: 0, duration: 0.6, ease: "back.out(2.4)", stagger: 0.12, delay: 0.55 });

    // Leaving the hero, the black hole grows toward the middle and swallows the page; scrolling back lets it go.
    // Transform and opacity only.
    gsap.set(".hero .hole", { xPercent: -50, yPercent: -50, x: 0, y: 0 });
    const scrub = { trigger: ".hero", start: "top top", end: "bottom 12%", scrub: 0.5, invalidateOnRefresh: true };
    // page position of an element; offsets ignore transforms, so this is safe mid-scroll
    const page = (el: HTMLElement) => { let x = 0, y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };

    // One column: the black hole holds its place on screen and each line drains into it as scrolling brings it there.
    mm.add("(max-width: 1000px)", () => {
      const hole = document.querySelector<HTMLElement>(".hero .hole"), hero = document.querySelector<HTMLElement>(".hero");
      if (!hole || !hero) return;
      hole.classList.add("held");
      const eye = () => parseFloat(getComputedStyle(hole).top) || 160; // its center on screen
      const meets = (el: HTMLElement) => page(el).y + el.offsetHeight / 2 - eye(); // the scroll position where the two centers meet
      const items = gsap.utils.toArray<HTMLElement>(".hero .prompt, .hero h1 > span, .hero .lede, .hero .ctas .btn, .hero .graph");
      items.forEach((el, i) => {
        gsap.timeline({ scrollTrigger: {
          trigger: el, start: () => Math.max(0, meets(el) - el.offsetHeight / 2 - 105), end: () => meets(el), scrub: true, invalidateOnRefresh: true,
          onLeave: () => hole.dispatchEvent(new Event("feed")),
        } })
          .to(el, { x: () => innerWidth / 2 - page(el).x - el.offsetWidth / 2, scale: 0.02, rotate: i % 2 ? 34 : -26, ease: "power2.in", duration: 1 }, 0)
          .to(el, { opacity: 0, ease: "power2.in", duration: 0.2 }, 0.8);
      });
      const done = () => meets(items[items.length - 1]!);
      // every line makes it bigger; after the last one it collapses
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 0, end: () => done() + 190, scrub: true, invalidateOnRefresh: true, toggleClass: "pulled" } })
        .to(hole, { scale: 1.4, ease: "none", duration: 0.8 })
        .to(hole, { scale: 0, rotate: 50, ease: "power3.in", duration: 0.2 });
      ScrollTrigger.create({ trigger: hero, start: () => done() + 200, end: "max", onToggle: (t) => hole.classList.toggle("gone", t.isActive) }); // gone: also stops the video and the dust
      return () => hole.classList.remove("held", "gone");
    });
    // Phones and tablets: screenshots tip up into place, then get pulled away at the top of the screen.
    mm.add("(max-width: 1000px), (pointer: coarse)", () => {
      gsap.utils.toArray<HTMLElement>(".commit .media").forEach((m) => {
        const body = m.firstElementChild as HTMLElement | null, phones = m.querySelectorAll<HTMLElement>(".phone");
        if (phones.length) gsap.fromTo(phones, { xPercent: (i) => (1 - i) * 95, rotate: (i) => (i - 1) * -9 }, {
          xPercent: 0, rotate: 0, ease: "power2.out", stagger: 0.04, scrollTrigger: { trigger: m, start: "top 92%", end: "top 50%", scrub: 0.4 },
        });
        else if (body) gsap.fromTo(body, { transformPerspective: 900, rotationX: 38, scale: 0.84, transformOrigin: "50% 100%" }, {
          rotationX: 0, scale: 1, ease: "power2.out", scrollTrigger: { trigger: m, start: "top 98%", end: "top 48%", scrub: 0.4 },
        });
        gsap.to(m, { scale: 0.12, rotate: 16, opacity: 0, transformOrigin: "50% 60%", ease: "power2.in", scrollTrigger: { trigger: m, start: "top 26%", end: "center 12%", scrub: true } });
      });
    });
    mm.add("(min-width: 1001px) and (pointer: fine)", () => {
      const hole = document.querySelector<HTMLElement>(".hero .hole"), head = document.querySelector<HTMLElement>(".hero-head");
      if (!hole || !head) return;
      const hero = head.parentElement!;
      // it travels down with the scroll, so it holds its place on screen while the page moves past it
      const dx = () => innerWidth * 0.52 - page(head).x - hole.offsetLeft, dy = () => (hero.offsetHeight - innerHeight * 0.12) * 0.92;
      const tl = gsap.timeline({ scrollTrigger: { ...scrub, toggleClass: "pulled" } })
        .to(hole, { y: dy, ease: "none", duration: 1 }, 0)
        .to(hole, { x: dx, scale: 1.7, ease: "power1.in", duration: 1 }, 0)
        .to(hole, { opacity: 0, ease: "power1.in", duration: 0.3 }, 0.7);
      gsap.utils.toArray<HTMLElement>(".hero .graph, .hero h1, .hero .prompt, .hero .lede, .hero .ctas").forEach((el, i) => {
        const at = 0.02 + i * 0.03, t = at + 0.62; // t: when it arrives, so it lands where the black hole is at that moment
        const x = () => page(head).x + hole.offsetLeft + dx() * t * t - page(el).x - el.offsetWidth / 2;
        const y = () => page(head).y + hole.offsetTop + dy() * t - page(el).y - el.offsetHeight / 2;
        tl.to(el, { x, y, scale: 0.03, rotate: i % 2 ? 28 : -20, ease: "power2.in", duration: 0.62 }, at)
          .to(el, { opacity: 0, ease: "power2.in", duration: 0.14 }, t - 0.14);
      });
    });

    // The rail draws as the work scrolls by.
    gsap.to("[data-rail]", { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".commits", start: "top 55%", end: "bottom 55%", scrub: 0.6 } });

    // Each commit lands at the reading line; its hash types in.
    commits.forEach((c) => {
      const h = c.querySelector<HTMLElement>(".meta .h");
      const full = h?.textContent ?? "";
      const type = () => {
        if (!h) return;
        const o = { n: 0 };
        gsap.to(o, { n: full.length, duration: 0.6, ease: "none", onUpdate: () => { h.textContent = full.slice(0, Math.round(o.n)) || " "; } });
      };
      ScrollTrigger.create({
        trigger: c, start: "top 62%",
        onEnter: () => { c.classList.add("landed"); type(); },
        onLeaveBack: () => c.classList.remove("landed"),
      });
    });

    // Screenshots unroll into view, phones one after another; media drifts slightly against the text.
    gsap.utils.toArray<HTMLElement>(".media").forEach((m) => {
      const frames = m.querySelectorAll(".frame.reveal");
      gsap.fromTo(frames, { clipPath: "inset(0% 0% 100% 0% round 22px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 22px)", duration: 1.6, ease: "expo.out", stagger: 0.16,
        scrollTrigger: { trigger: m, start: "top 82%", toggleActions: "play none none reverse" },
      });
    });

    // Projects: the name rises letter by letter out of a mask, the copy follows, the chips pop.
    commits.forEach((c) => {
      const h = c.querySelector<HTMLElement>("h3");
      if (h && !h.dataset.split) {
        const name = h.textContent ?? "";
        h.dataset.split = "1";
        h.setAttribute("aria-label", name);
        h.replaceChildren(...[...name].map((ch) => {
          const o = document.createElement("span"), i = document.createElement("span");
          o.className = "ch"; o.setAttribute("aria-hidden", "true"); i.textContent = ch === " " ? "\u00a0" : ch; /* a bare space collapses inside an inline-block */ o.append(i);
          return o;
        }));
      }
      const tl = gsap.timeline({ scrollTrigger: { trigger: c, start: "top 68%", toggleActions: "play none none reverse" } });
      tl.from(c.querySelectorAll("h3 .ch > span"), { yPercent: 110, rotate: 6, duration: 1.1, ease: "expo.out", stagger: 0.035 })
        .from(c.querySelectorAll(".line, .notes > div, .stackline, .links"), { y: 26, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, 0.15)
        .from(c.querySelectorAll(".facts li"), { y: 10, scale: 0.86, opacity: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.05 }, 0.35);
    });

    // Desktop only: phones fan out from a stack, media drifts against the text and tilts toward the cursor.
    // Phones keep plain reveals so scrolling stays smooth.
    mm.add("(min-width: 1001px) and (pointer: fine)", () => {
      const offs: (() => void)[] = [];
      gsap.utils.toArray<HTMLElement>(".commit .media").forEach((m) => {
        const phones = m.querySelectorAll<HTMLElement>(".phone");
        if (phones.length) {
          gsap.fromTo(phones, { xPercent: (i) => (1 - i) * 95, rotate: (i) => (i - 1) * -7, scale: 0.92 }, {
            xPercent: 0, rotate: 0, scale: 1, duration: 1.5, ease: "expo.out", stagger: 0.07,
            scrollTrigger: { trigger: m, start: "top 75%", toggleActions: "play none none reverse" },
          });
        }
        const body = m.firstElementChild as HTMLElement | null;
        if (!body) return;
        gsap.set(body, { transformPerspective: 1400 });
        gsap.fromTo(body, { y: 46 }, { y: -46, ease: "none", scrollTrigger: { trigger: m.closest(".commit"), start: "top bottom", end: "bottom top", scrub: 0.8 } });
        // scrolled past, the media is pulled up into the main line, like everything that gets too close
        gsap.to(m, { scale: 0.3, rotate: 14, xPercent: 12, opacity: 0, transformOrigin: "60% 0%", ease: "power2.in", scrollTrigger: { trigger: m.closest(".commit"), start: "bottom 48%", end: "bottom 4%", scrub: 0.5 } });
        const rx = gsap.quickTo(body, "rotationX", { duration: 0.7, ease: "power3.out" });
        const ry = gsap.quickTo(body, "rotationY", { duration: 0.7, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = body.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          ry((x - 0.5) * 9); rx((0.5 - y) * 7);
          m.style.setProperty("--gx", `${x * 100}%`); m.style.setProperty("--gy", `${y * 100}%`);
        };
        const leave = () => { rx(0); ry(0); };
        body.addEventListener("pointermove", move);
        body.addEventListener("pointerleave", leave);
        offs.push(() => { body.removeEventListener("pointermove", move); body.removeEventListener("pointerleave", leave); });
      });
      return () => offs.forEach((f) => f());
    });

    // Section headings spiral out word by word (every device: it is one transform per word).
    document.querySelectorAll<HTMLElement>(".opener h2, .contact h2").forEach((h) => {
      if (!h.dataset.split) {
        h.dataset.split = "1";
        const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
        const texts: Text[] = [];
        while (walk.nextNode()) texts.push(walk.currentNode as Text);
        texts.forEach((t) => {
          const frag = document.createDocumentFragment();
          (t.textContent ?? "").split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(w); return; }
            const o = document.createElement("span"), i = document.createElement("span");
            o.className = "wd"; i.textContent = w; o.append(i); frag.append(o);
          });
          t.replaceWith(frag);
        });
      }
      gsap.from(h.querySelectorAll(".wd > span"), {
        // each word spirals out of one point, as if the black hole let it go
        scale: 0, rotate: 75, yPercent: 60, x: (_, w: HTMLElement) => h.offsetWidth * 0.5 - w.offsetLeft - w.offsetWidth / 2, opacity: 0, duration: 1.3, ease: "expo.out", stagger: 0.05,
        scrollTrigger: { trigger: h, start: "top 85%", toggleActions: "play none none reverse" },
      });
    });

    // Desktop only: a cursor ring, magnetic buttons and headings that lean with scroll speed.
    mm.add("(min-width: 1001px) and (pointer: fine)", () => {
      const ring = document.createElement("div");
      ring.className = "cursor"; ring.setAttribute("aria-hidden", "true"); ring.innerHTML = "<span>view</span>";
      document.body.append(ring);
      const cx = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3.out" });
      const cy = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3.out" });
      const onMove = (e: PointerEvent) => {
        cx(e.clientX); cy(e.clientY);
        const t = e.target as Element;
        ring.classList.toggle("on-media", !!t.closest?.(".commit .media"));
        ring.classList.toggle("on-link", !t.closest?.(".commit .media") && !!t.closest?.("a, button, input"));
        ring.classList.add("live");
      };
      const onOut = () => ring.classList.remove("live");
      addEventListener("pointermove", onMove);
      document.documentElement.addEventListener("pointerleave", onOut);

      const mags = gsap.utils.toArray<HTMLElement>(".btn, .nav .hello, .links a, .copy");
      const magOffs = mags.map((el) => {
        const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "elastic.out(1, 0.4)" });
        const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "elastic.out(1, 0.4)" });
        const mv = (e: PointerEvent) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.35); };
        const lv = () => { x(0); y(0); };
        el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv);
        return () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", lv); };
      });

      const lean = gsap.utils.toArray<HTMLElement>(".commit h3, .opener h2");
      const skew = gsap.quickTo(lean, "skewY", { duration: 0.6, ease: "power3.out" });
      let settle = 0; // onUpdate stops firing when scrolling stops, so ease back to upright ourselves
      const st = ScrollTrigger.create({ onUpdate: (s) => { skew(gsap.utils.clamp(-5, 5, s.getVelocity() / -450)); clearTimeout(settle); settle = window.setTimeout(() => skew(0), 90); } });

      return () => {
        removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onOut);
        ring.remove(); magOffs.forEach((f) => f()); st.kill(); clearTimeout(settle);
      };
    });

    // Career branches draw their merge into main.
    gsap.utils.toArray<SVGPathElement>("[data-draw]").forEach((p) => {
      gsap.fromTo(p, { strokeDasharray: 1, strokeDashoffset: 1 }, {
        strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: p.closest("[data-merge]"), start: "top 85%", end: "top 45%", scrub: 0.5 },
      });
    });

    // Section openers and the rest of the content rise once.
    gsap.utils.toArray<HTMLElement>(".opener, .term-grid > div:first-child, .branch > div, .pkg, .contact > *").forEach((el) => {
      gsap.from(el, { y: 34, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
  });

  return () => { mm.revert(); ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); root.classList.remove("lenis", "lenis-smooth"); };
}
