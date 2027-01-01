import * as THREE from "three";

/**
 * The site's 3D layer, one fixed canvas behind every section.
 * Load: several thousand particles assemble the wordmark in the free space under the buttons, then spiral into the black hole
 * beside the headline (.hole, a video) and keep orbiting it as dust. The name and the black hole never share the same spot.
 * Scroll: the camera travels down a commit graph. Main is written in the accent down to the camera's height, project
 * commits light as their section crosses the middle of the screen, career branches curve out and merge back in.
 * Scrolling back un-writes it. Hovering the nav wordmark re-forms the name. Colors and the wordmark's face follow the theme.
 */
export function mountScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const small = innerWidth < 1100; // tablets in landscape and small laptops get a lighter cloud
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 8, 26);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);

  // world units: the page maps onto y from TOP down to BOT
  const TOP = 0, BOT = -60, SPAN = TOP - BOT;
  const X = small ? 3.8 : 4.6, Z = -3.5; // main sits right of the text column and behind the page plane

  /* colors, read from the theme tokens through a 1px canvas so oklch resolves */
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const tok = (name: string) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888";
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return new THREE.Color(r! / 255, g! / 255, b! / 255);
  };
  const C = { ground: new THREE.Color(), line: new THREE.Color(), ink: new THREE.Color(), ink3: new THREE.Color(), live: new THREE.Color(), copper: new THREE.Color() };
  let light = false;

  /* main: a gently wound path; a dim full-length tube and a bright one drawn to the camera */
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) { const y = TOP + 1 - (i / 120) * (SPAN + 4); pts.push(new THREE.Vector3(X + Math.sin(y * 0.22) * 0.35, y, Z + Math.cos(y * 0.22) * 0.35)); }
  const main = new THREE.CatmullRomCurve3(pts);
  const at = (y: number) => main.getPointAt(Math.min(1, Math.max(0, (TOP + 1 - y) / (SPAN + 4))));
  // the graph never crosses a black hole: it comes out from under the first one and runs into the top of the last one.
  // xy: where the fade starts and ends (canvas pixels from the bottom), z: how much of it applies
  const cut = { value: new THREE.Vector3(0, 1, 0) };
  const basic = (opacity = 1) => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, opacity });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uCut = cut;
      sh.fragmentShader = "uniform vec3 uCut;\n" + sh.fragmentShader.replace("#include <opaque_fragment>",
        "diffuseColor.a *= 1. - uCut.z * (1. - clamp((gl_FragCoord.y - uCut.x) / (uCut.y - uCut.x), 0., 1.));\n#include <opaque_fragment>");
    };
    return m;
  };
  const dimMain = new THREE.Mesh(new THREE.TubeGeometry(main, 600, 0.016, 6, false), basic(0.9));
  const litMain = new THREE.Mesh(new THREE.TubeGeometry(main, 1200, 0.028, 8, false), basic());
  scene.add(dimMain, litMain);
  const litCount = litMain.geometry.index!.count;

  const sphere = new THREE.SphereGeometry(1, 24, 16);
  type Node = { y: number; m: THREE.Mesh; halo: THREE.Mesh; mat: THREE.MeshBasicMaterial; on: number };
  const node = (p: THREE.Vector3, r: number): Node => {
    const mat = basic();
    const m = new THREE.Mesh(sphere, mat); m.scale.setScalar(r); m.position.copy(p);
    const glow = basic(0); glow.depthWrite = false;
    const halo = new THREE.Mesh(sphere, glow);
    halo.position.copy(p); halo.scale.setScalar(r * 2.6);
    scene.add(m, halo);
    return { y: p.y, m, halo, mat, on: 0 };
  };
  const head = node(at(TOP - 0.2), 0.13);
  let commits: Node[] = [];
  let branches: { y: number; tube: THREE.Mesh; mat: THREE.MeshBasicMaterial; knot: Node }[] = [];

  /* dust + wordmark: one Points cloud; each particle has a home in the name and a home in the dust */
  const N = small ? 6000 : 11000;
  const nameP = new Float32Array(N * 3), dustP = new Float32Array(N * 3), seed = new Float32Array(N), hot = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const depth = Math.random();
    dustP.set([(Math.random() - 0.5) * 26, TOP + 6 - Math.random() * (SPAN + 14), -10 + depth * 13], i * 3);
    seed[i] = Math.random(); hot[i] = Math.random() < 0.07 ? 1 : 0;
  }
  nameP.set(dustP);
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute("position", new THREE.BufferAttribute(nameP, 3));
  pgeo.setAttribute("aDust", new THREE.BufferAttribute(dustP, 3));
  pgeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  pgeo.setAttribute("aHot", new THREE.BufferAttribute(hot, 1));
  pgeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, BOT / 2, 0), 200);
  const pmat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uForm: { value: 0 }, uHole: { value: new THREE.Vector3() }, uR: { value: 0 }, uPull: { value: 0 }, uSpin: { value: 0 }, uKick: { value: 0 }, uM: { value: new THREE.Vector3(0, 999, 0) }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uPx: { value: renderer.getPixelRatio() }, uAlpha: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aDust; attribute float aSeed; attribute float aHot;
      uniform float uT, uForm, uPx, uR, uPull, uSpin, uKick; uniform vec3 uM, uHole;
      varying float vHot; varying float vA;
      void main() {
        // staggered: some particles leave or arrive before others
        float f = clamp((uForm - aSeed * .35) / .65, 0., 1.);
        f = f * f * (3. - 2. * f);
        vec3 drift = vec3(sin(uT * .21 + aSeed * 31.), cos(uT * .17 + aSeed * 17.), sin(uT * .13 + aSeed * 7.)) * .35 * (1. - f);
        vec3 q = mix(aDust + drift, position, f);
        q.z += sin(uT * .9 + aSeed * 40.) * .04 * f;
        // half of them fall into orbit: they spiral in from wide, inner ones first and faster, on the disc's own flat plane
        float o = fract(aSeed * 57.31), rr = fract(aSeed * 91.7);
        float g = clamp((uPull - rr * .4) / .6, 0., 1.) * step(o, .5);
        g = g * g * (3. - 2. * g);
        float rad = uR * (1.25 + rr * rr * 2.6), a = aSeed * 628.3 + uSpin * .9 / (.6 + rr * 1.6) - (1. - g) * 3.5;
        rad *= 1. + (1. - g) * 2. + uKick * (.4 + fract(aSeed * 33.1) * 1.8);
        q = mix(q, uHole + vec3(cos(a) * rad, sin(a) * rad * .1 + (fract(aSeed * 13.7) - .5) * uR * .12, sin(a) * rad * .8), g);
        // the cursor bends particles around its line of sight: outward, and sideways into a swirl
        vec2 d = q.xy - uM.xy; float r = length(d);
        float push = smoothstep(1.5, 0., r) * step(abs(q.z - uM.z), 6.);
        vec2 n = normalize(d + 1e-4); q.xy += (n * .6 + vec2(-n.y, n.x) * .8) * push; q.z += push * 1.2;
        vHot = max(aHot, push);
        vA = mix(mix(.45, .9, f), .6, g);
        vec4 mv = modelViewMatrix * vec4(q, 1.);
        gl_PointSize = (1.6 + f * .9 + aHot * 1.3 + push * 2.) * uPx * (10. / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uA, uB; uniform float uAlpha; varying float vHot; varying float vA;
      void main() {
        float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(mix(uA, uB, vHot), (1. - d * 2.) * vA * uAlpha);
      }`,
  });
  const cloud = new THREE.Points(pgeo, pmat);
  cloud.frustumCulled = false;
  scene.add(cloud);

  /* the wordmark: sample the nav wordmark's own face into particle homes */
  const sampler = document.createElement("canvas"), W = 1400, H = 420;
  sampler.width = W; sampler.height = H;
  const sctx = sampler.getContext("2d", { willReadFrequently: true })!;
  const nameAt = new THREE.Vector3(); let nameW = 6; // where the name forms and how wide, in world units; set by layout()
  async function sampleName() {
    const ref = document.querySelector<HTMLElement>(".glitch") ?? document.body;
    const cs = getComputedStyle(ref);
    const font = `${cs.fontStyle} ${cs.fontWeight} 300px ${cs.fontFamily}`;
    try { await document.fonts.load(font, "Anurag"); } catch {}
    sctx.clearRect(0, 0, W, H);
    sctx.fillStyle = "#fff"; sctx.font = font; sctx.textAlign = "center"; sctx.textBaseline = "middle";
    sctx.fillText("Anurag", W / 2, H / 2);
    const data = sctx.getImageData(0, 0, W, H).data, cand: number[] = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3]! > 128) cand.push(x, y);
    if (!cand.length) return;
    const scale = nameW / sctx.measureText("Anurag").width;
    for (let i = 0; i < N; i++) {
      const k = (Math.floor(Math.random() * (cand.length / 2)) * 2);
      nameP.set([nameAt.x + (cand[k]! - W / 2) * scale, nameAt.y - (cand[k + 1]! - H / 2) * scale, (Math.random() - 0.5) * 0.3], i * 3);
    }
    pgeo.attributes.position!.needsUpdate = true;
  }

  /* map the page onto the graph: commits and merges sit at their section's height */
  let docH = 1, vh = 1;
  const worldY = (pageY: number) => TOP - (pageY / docH) * SPAN;
  function layout() {
    docH = Math.max(document.documentElement.scrollHeight, 1); vh = innerHeight;
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const drop = (n: Node) => { scene.remove(n.m, n.halo); n.mat.dispose(); (n.halo.material as THREE.Material).dispose(); };
    commits.forEach(drop);
    branches.forEach((b) => { scene.remove(b.tube); b.tube.geometry.dispose(); b.mat.dispose(); drop(b.knot); });
    const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
    commits = [...document.querySelectorAll("[data-commit]")].map((el) => node(at(worldY(top(el) + 140)), 0.11));
    branches = [...document.querySelectorAll("[data-merge]")].map((el, i) => {
      const yEnd = worldY(top(el) + 60), end = at(yEnd), start = at(yEnd + 2.6);
      // branches swing right and back, never across the text column
      const out = new THREE.Vector3(i % 2 ? 2.4 : 1.2, 0, i % 2 ? -1.2 : -3.2);
      const curve = new THREE.CatmullRomCurve3([start, start.clone().addScaledVector(out, 0.55).setY(start.y - 0.4), end.clone().add(out).setY((start.y + end.y) / 2), end.clone().addScaledVector(out, 0.35).setY(end.y + 0.45), end]);
      const mat = basic(0.7);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, 0.013, 6, false), mat);
      scene.add(tube);
      return { y: end.y, tube, mat, knot: node(curve.getPointAt(0.5), 0.07) };
    });
    // pin the name to its place in the hero: screen position at the top of the page -> the z = 0 plane
    const y0 = cameraY(0), rest = camera.clone();
    rest.position.set(0, y0 + 1.2, 12.5); rest.lookAt(0, y0, 0); rest.updateMatrixWorld();
    const unit = (2 * 12.5 * Math.tan(THREE.MathUtils.degToRad(20))) / h; // world units per pixel
    const ctas = document.querySelector(".hero .ctas")?.getBoundingClientRect();
    const namePx = Math.min(560, w * 0.38);
    nameW = namePx * unit;
    toWorld(rest, (ctas?.left ?? 40) + namePx / 2, ctas ? ctas.bottom + scrollY + namePx * 0.22 : h * 0.8, nameAt);
    paint();
    sampleName();
  }
  /* a screen point, seen through a camera, on the z = 0 plane */
  const toWorld = (cam: THREE.PerspectiveCamera, px: number, py: number, out: THREE.Vector3) => {
    out.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(cam).sub(cam.position);
    return out.multiplyScalar(-cam.position.z / out.z).add(cam.position);
  };
  const cameraY = (sy: number) => worldY(sy + vh * 0.5);

  function paint() {
    C.ground = tok("--ground"); C.line = tok("--line"); C.ink = tok("--ink"); C.ink3 = tok("--ink-3"); C.live = tok("--live"); C.copper = tok("--copper");
    light = C.ground.r + C.ground.g + C.ground.b > 1.5;
    (scene.fog as THREE.Fog).color.copy(C.ground);
    (dimMain.material as THREE.MeshBasicMaterial).color.copy(C.line);
    (litMain.material as THREE.MeshBasicMaterial).color.copy(C.live);
    [head, ...commits, ...branches.map((b) => b.knot)].forEach((n) => (n.halo.material as THREE.MeshBasicMaterial).color.copy(C.live));
    pmat.uniforms.uA!.value.copy(light ? C.ink3 : C.ink);
    pmat.uniforms.uB!.value.copy(C.live);
    pmat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    pmat.uniforms.uAlpha!.value = light ? 0.7 : 1;
    pmat.needsUpdate = true;
  }

  /* input: pointer only (scroll is read in the frame, never listened to) */
  const mouse = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let pointerIn = false;
  const onMove = (e: PointerEvent) => { if (e.pointerType === "touch") return; mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); pointerIn = true; };
  const onLeave = () => { pointerIn = false; };
  // the wordmark re-forms while the nav name is hovered or focused
  // the name forms on load, then feeds the black hole; away from the hero everything loosens into dust, and back at the top
  // it falls into orbit again. Hovering the nav name forms it once more.
  const INTRO = (window as Window & { __splashed?: boolean }).__splashed ? 0 : 2.1; // the splash has already written the name
  let formUntil = 0;
  const reform = () => { formUntil = Math.max(formUntil, clock + 2.2); };
  const brand = document.querySelector(".brand");
  addEventListener("pointermove", onMove);
  document.documentElement.addEventListener("pointerleave", onLeave);
  brand?.addEventListener("pointerenter", reform);
  brand?.addEventListener("focus", reform);
  const onTheme = () => requestAnimationFrame(() => { paint(); sampleName(); });
  addEventListener("themechange", onTheme);
  const ro = new ResizeObserver(() => layout());
  ro.observe(document.body);

  /* frame */
  let clock = 0, last = performance.now(), camY = cameraY(scrollY), yaw = 0, raf = 0, form = 0, pull = 0, lastY = scrollY, rush = 0;
  const holes = [...document.querySelectorAll<HTMLElement>(".hole")];
  let hole = holes[0], kick = 0;
  // clicking a black hole throws its dust out; it falls back in
  const onDown = (e: PointerEvent) => {
    if (!hole || pull < 0.3 || (e.target as Element).closest("a, button, input, .graph")) return;
    const r = hole.getBoundingClientRect();
    if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.13) { kick = 1; rush = 6; }
  };
  addEventListener("pointerdown", onDown);
  const tmp = new THREE.Color();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    const targetY = cameraY(scrollY);
    camY += (targetY - camY) * Math.min(1, dt * 6);
    yaw += ((pointerIn ? mouse.x * 0.14 : Math.sin(clock * 0.15) * 0.05) - yaw) * Math.min(1, dt * 2);
    const R = 12.5;
    camera.position.set(Math.sin(yaw) * R, camY + 1.2 + (pointerIn ? mouse.y * 0.5 : 0), Math.cos(yaw) * R);
    camera.lookAt(0, camY, 0);

    // assemble the name after a beat, then let the black hole take it; only near the top of the page
    const atTop = scrollY < vh * 0.9;
    const want = clock > 0.1 && ((atTop && clock < INTRO) || clock < formUntil) ? 1 : 0;
    form += (want - form) * Math.min(1, dt * (want ? 2.6 : 1.1));
    const end = !atTop && scrollY + vh > docH - vh * 1.1; // the second one, beside the contact heading
    if (pull < 0.05 || atTop) hole = end ? holes[1] : holes[0];
    const fall = (atTop || (end && hole === holes[1])) && clock > INTRO && !want && hole ? 1 : 0;
    pull += (fall - pull) * Math.min(1, dt * (fall ? 0.9 : 2.4));
    pmat.uniforms.uPull!.value = pull;
    // the orbit follows the black hole wherever scrolling takes it, and spins up with scroll speed
    rush += (Math.min(6, Math.abs(scrollY - lastY) / 12) - rush) * Math.min(1, dt * 4); lastY = scrollY;
    pmat.uniforms.uSpin!.value += dt * (1 + rush);
    kick *= Math.exp(-dt * 1.6);
    pmat.uniforms.uKick!.value = kick;
    if (hole && pull > 0.004) {
      const r = hole.getBoundingClientRect();
      camera.updateMatrixWorld();
      toWorld(camera, r.left + r.width / 2, r.top + r.height / 2, pmat.uniforms.uHole!.value);
      pmat.uniforms.uR!.value = r.width * 0.088 * (2 * R * Math.tan(THREE.MathUtils.degToRad(20))) / vh; // the ring's share of the video frame
    }
    const near = scrollY < vh ? holes[0] : scrollY + vh > docH - vh * 1.5 ? holes[1] : undefined;
    cut.value.z = 0;
    if (near) {
      const r = near.getBoundingClientRect(), px = renderer.getPixelRatio(), y = vh - r.top - r.height / 2, d = near === holes[0] ? -1 : 1;
      cut.value.set((y + d * r.width * 0.095) * px, (y + d * r.width * 0.15) * px, parseFloat(near.style.opacity || "1"));
    }
    pmat.uniforms.uForm!.value = form;
    pmat.uniforms.uT!.value = clock;
    if (pointerIn) { ray.setFromCamera(mouse, camera); ray.ray.intersectPlane(plane, hit); (pmat.uniforms.uM!.value as THREE.Vector3).lerp(hit, 0.25); (pmat.uniforms.uM!.value as THREE.Vector3).z = 0; }

    // main is written down to the reading line
    const reach = Math.min(1, Math.max(0, (TOP + 1 - camY) / (SPAN + 4)));
    litMain.geometry.setDrawRange(0, Math.floor((litCount * reach) / 6) * 6);

    const light_ = (n: Node, on: boolean, base: THREE.Color) => {
      n.on += ((on ? 1 : 0) - n.on) * Math.min(1, dt * 5);
      n.mat.color.copy(tmp.copy(base).lerp(C.live, n.on));
      (n.halo.material as THREE.MeshBasicMaterial).opacity = n.on * (0.16 + Math.sin(clock * 2.4 + n.y) * 0.05);
    };
    light_(head, true, C.live);
    commits.forEach((c) => light_(c, c.y > camY - 0.1, C.ink3));
    branches.forEach((b) => { const on = b.y > camY - 0.1; light_(b.knot, on, C.ink3); b.mat.color.copy(tmp.copy(C.line).lerp(C.copper, b.knot.on)); });

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };

  layout();
  raf = requestAnimationFrame(frame);
  canvas.classList.add("on");

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener("pointermove", onMove);
    removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    brand?.removeEventListener("pointerenter", reform);
    brand?.removeEventListener("focus", reform);
    removeEventListener("themechange", onTheme);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    renderer.dispose();
  };
}
