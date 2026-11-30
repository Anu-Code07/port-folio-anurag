import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as CANNON from "cannon-es";

/**
 * `npm install`, physically: every dependency in the package.json is a shipping box with its name printed on it.
 * When the section comes into view they drop and pile up; the cursor shoves them around; hovering a JSON line
 * lights its box and makes it hop, and hovering a box lights its line. Leaving the section and coming back,
 * or pressing the button, installs again. Colours follow the theme.
 */
export function mountStack(canvas: HTMLCanvasElement, names: { name: string; dev: boolean }[], onHot: (name: string | null) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMappingExposure = 0.78;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 7.6, 10.8);
  camera.lookAt(0, 0.7, 0);

  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(3, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
  sun.shadow.radius = 6;
  scene.add(sun);
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.35 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  /* physics: a floor, four invisible walls, the boxes, and a kinematic sphere that follows the cursor */
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) });
  world.allowSleep = true;
  const matBox = new CANNON.Material("box");
  world.addContactMaterial(new CANNON.ContactMaterial(matBox, matBox, { friction: 0.35, restitution: 0.18 }));
  world.defaultContactMaterial.friction = 0.4;
  world.defaultContactMaterial.restitution = 0.15;
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);
  const HX = 2.7, HZ = 2;
  ([[HX, 0], [-HX, 0], [0, HZ], [0, -HZ]] as const).forEach(([x, z]) => {
    const w = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(x ? 0.1 : HX, 6, z ? 0.1 : HZ)) });
    w.position.set(x, 6, z); world.addBody(w);
  });
  const pusher = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.55) });
  pusher.position.set(0, -10, 0);
  world.addBody(pusher);

  /* theme */
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const rgb = (v: string) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = css(v) || "#888"; probe.fillRect(0, 0, 1, 1); const [r, g, b] = probe.getImageData(0, 0, 1, 1).data; return `rgb(${r},${g},${b})`; };
  const mono = () => getComputedStyle(document.querySelector(".pkg pre") ?? document.body).fontFamily;

  /* a box per package: printed top and front, plain sides */
  type Box = { name: string; dev: boolean; body: CANNON.Body; mesh: THREE.Mesh; mats: THREE.MeshStandardMaterial[]; glow: number; size: THREE.Vector3 };
  const label = (text: string, dev: boolean, top: boolean) => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = dev ? rgb("--raise") : rgb("--copper"); g.fillRect(0, 0, 512, 512);
    // a little cardboard grain
    g.globalAlpha = 0.06; g.fillStyle = dev ? rgb("--ink") : rgb("--deep");
    for (let i = 0; i < 60; i++) g.fillRect(0, Math.random() * 512, 512, 1 + Math.random() * 2);
    g.globalAlpha = 1;
    if (top) { g.fillStyle = rgb("--live"); g.fillRect(0, 214, 512, 84); }
    const ink = dev ? rgb("--ink") : rgb("--deep");
    g.fillStyle = top ? rgb("--deep") : ink;
    const size = Math.min(78, 900 / Math.max(6, text.length));
    g.font = `600 ${size}px ${mono()}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, 256, top ? 256 : 236);
    if (!top) {
      g.font = `500 30px ${mono()}`; g.fillStyle = ink; g.globalAlpha = 0.6;
      g.fillText(dev ? "devDependency" : "dependency", 256, 330);
      g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 6; g.globalAlpha = 0.35;
      g.strokeRect(28, 28, 456, 456); g.globalAlpha = 1;
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const boxes: Box[] = names.map(({ name, dev }, i) => {
    const s = dev ? 0.72 + ((i * 37) % 10) / 40 : 0.95 + ((i * 53) % 10) / 30;
    const size = new THREE.Vector3(s * (1.25 + ((i * 7) % 3) * 0.15), s * 0.8, s);
    const mats = Array.from({ length: 6 }, () => new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, envMapIntensity: 0.9 }));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), mats);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    const body = new CANNON.Body({ mass: size.x * size.y * size.z * 2, material: matBox, shape: new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2)), angularDamping: 0.25, linearDamping: 0.05 });
    body.sleepSpeedLimit = 0.15;
    world.addBody(body);
    return { name, dev, body, mesh, mats, glow: 0, size };
  });
  function paint() {
    boxes.forEach((b) => {
      b.mats.forEach((m) => { m.map?.dispose(); m.map = null; });
      const plain = new THREE.Color(rgb(b.dev ? "--raise" : "--copper")).convertSRGBToLinear();
      b.mats.forEach((m) => { m.color.copy(plain); m.emissive.set(rgb("--live")).convertSRGBToLinear(); m.needsUpdate = true; });
      const top = label(b.name, b.dev, true), front = label(b.name, b.dev, false);
      [b.mats[2]!, b.mats[4]!, b.mats[5]!].forEach((m, k) => { m.map = k === 0 ? top : front; m.color.set(0xffffff); });
      b.mats[0]!.map = front; b.mats[1]!.map = front; b.mats[0]!.color.set(0xffffff); b.mats[1]!.color.set(0xffffff);
    });
    floorMat.opacity = css("color-scheme") === "light" || document.documentElement.dataset.theme === "blanc" ? 0.18 : 0.42;
  }

  /* install: drop everything from above, a beat apart */
  let timers: number[] = [];
  function install() {
    timers.forEach(clearTimeout); timers = [];
    boxes.forEach((b, i) => {
      b.body.sleep(); b.body.position.set(0, -50 - i * 3, 0); b.mesh.visible = false;
      timers.push(window.setTimeout(() => {
        b.body.position.set((Math.random() - 0.5) * 2.8, 7 + i * 0.6, (Math.random() - 0.5) * 1.4);
        b.body.quaternion.setFromEuler(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        b.body.velocity.set((Math.random() - 0.5) * 2, -2, 0);
        b.body.angularVelocity.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
        b.body.wakeUp(); b.mesh.visible = true;
      }, 140 + i * 110));
    });
  }
  const hop = (b: Box) => { b.body.wakeUp(); b.body.applyImpulse(new CANNON.Vec3((Math.random() - 0.5) * 1.5, 7 * b.body.mass, 0)); b.body.angularVelocity.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); };

  /* input */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.5), hit = new THREE.Vector3();
  let over = false, hot: Box | null = null, lineHot: string | null = null;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    over = true;
  };
  const onLeave = () => { over = false; pusher.position.set(0, -10, 0); pusher.velocity.setZero(); setHot(null); };
  const onClick = () => { if (hot) hop(hot); };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("click", onClick);
  function setHot(b: Box | null) {
    if (b === hot) return;
    hot = b; canvas.style.cursor = b ? "pointer" : "";
    onHot(b?.name ?? null);
  }
  // the JSON side drives this through these two
  const highlight = (name: string | null) => {
    lineHot = name;
    const b = boxes.find((x) => x.name === name);
    if (b) hop(b);
  };

  /* lifecycle: run only while on screen; install when it comes into view */
  let on = false, installed = false, raf = 0, last = performance.now();
  const size = () => { const r = canvas.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  const io = new IntersectionObserver(([e]) => {
    if (!e) return;
    if (e.intersectionRatio > 0.35 && !installed) { installed = true; install(); }
    if (!e.isIntersecting) installed = false; // coming back installs again
    const was = on; on = e.isIntersecting;
    if (on && !was) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }, { threshold: [0, 0.35] });
  io.observe(canvas);
  const onTheme = () => requestAnimationFrame(paint);
  addEventListener("themechange", onTheme);

  const q = new THREE.Vector3();
  function frame(now: number) {
    if (!on) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (over) {
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        q.set(THREE.MathUtils.clamp(hit.x, -HX + 0.6, HX - 0.6), 0.5, THREE.MathUtils.clamp(hit.z, -HZ + 0.6, HZ - 0.6));
        pusher.velocity.set((q.x - pusher.position.x) / Math.max(dt, 1e-3), 0, (q.z - pusher.position.z) / Math.max(dt, 1e-3));
        pusher.position.set(q.x, q.y, q.z);
      }
      const h = ray.intersectObjects(boxes.map((b) => b.mesh))[0];
      setHot(h ? boxes.find((b) => b.mesh === h.object) ?? null : null);
    }
    world.fixedStep(1 / 60, 3);
    boxes.forEach((b) => {
      b.mesh.position.copy(b.body.position as unknown as THREE.Vector3);
      b.mesh.quaternion.copy(b.body.quaternion as unknown as THREE.Quaternion);
      const lit = b === hot || b.name === lineHot;
      b.glow += ((lit ? 1 : 0) - b.glow) * Math.min(1, dt * 8);
      b.mats.forEach((m) => { m.emissiveIntensity = b.glow * 0.45; });
    });
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  paint();
  return {
    install, highlight,
    stop() {
      cancelAnimationFrame(raf); timers.forEach(clearTimeout); io.disconnect(); ro.disconnect();
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("click", onClick);
      removeEventListener("themechange", onTheme);
      boxes.forEach((b) => { b.mesh.geometry.dispose(); b.mats.forEach((m) => { m.map?.dispose(); m.dispose(); }); });
      floor.geometry.dispose(); floorMat.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
