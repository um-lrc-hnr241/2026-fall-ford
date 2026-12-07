/* Team Ford: the porcelain mask.
   Six plates, one per host. Hover lifts a plate, click opens that host's page.
   "Take the mask off" pulls the plates apart: behind them there is nothing,
   only the light that ran through the seams (Build 6). Falls back to the flat
   SVG mask if WebGL or the module cannot load. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const stage = document.querySelector(".mask-stage");
const svg = stage && stage.querySelector(".mask-fig");
if (stage && svg) init();

function init() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }

  const PI = Math.PI;
  const people = {
    tiham:    { name: "Tiham",    role: "Recorder",         part: "The brain",          href: "../tiham/" },
    erica:    { name: "Erica",    role: "Designer",         part: "The eyes",           href: "../erica/" },
    elijah:   { name: "Elijah",   role: "Moderator",        part: "The ears",           href: "../elijah/" },
    amogh:    { name: "Amogh",    role: "Devil’s advocate", part: "The imp at the ear", href: "../amogh/" },
    augustus: { name: "Augustus", role: "Checker",          part: "The nose",           href: "../augustus/" },
    grace:    { name: "Grace",    role: "Spokesperson",     part: "The mouth",          href: "../grace/" },
  };

  /* ---------- DOM ---------- */
  const wrap = document.createElement("div");
  wrap.className = "mask3d";
  wrap.innerHTML =
    '<canvas aria-hidden="true"></canvas>' +
    '<p class="mask3d-cap" aria-live="polite"><span class="m3-part">Six plates, one face</span><span class="m3-name">Select a part</span><span class="m3-role">drag to turn the mask</span></p>' +
    '<p class="mask3d-void" aria-hidden="true">Behind the mask, no true self to be found.<span>Only the layers we built between us.</span></p>' +
    '<button type="button" class="mask3d-btn" aria-pressed="false">Take the mask off</button>';
  const canvas = wrap.querySelector("canvas");
  wrap.replaceChild(renderer.domElement, canvas);
  renderer.domElement.setAttribute("aria-hidden", "true");
  svg.after(wrap);
  stage.classList.add("has-3d");
  const cap = wrap.querySelector(".mask3d-cap");
  const btn = wrap.querySelector(".mask3d-btn");

  /* ---------- renderer / scene ---------- */
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 5.2);

  scene.add(new THREE.HemisphereLight(0xdfe6f2, 0x0b1220, 0.55));
  const key = new THREE.DirectionalLight(0xfff6ea, 2.4); key.position.set(-2.5, 2.6, 3.5); scene.add(key);
  const fill = new THREE.DirectionalLight(0x8fa3c0, 0.7); fill.position.set(3, -1, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x9fb7ff, 2.2); rim.position.set(0.5, 1.5, -4); scene.add(rim);

  /* ---------- the face: a deformed sphere front ---------- */
  function gauss(d, s) { return Math.exp(-(d * d) / (2 * s * s)); }
  function face(phi, theta) {
    // unit sphere, front half (phi 0..PI), viewer at +z
    let x = -Math.cos(phi) * Math.sin(theta);
    let y = Math.cos(theta);
    let z = Math.sin(phi) * Math.sin(theta);
    // proportions
    x *= 0.8; y *= 1.08; z *= 0.62;
    // chin taper and jaw
    if (y < 0) { const t = Math.pow(-y / 1.08, 1.6); x *= 1 - 0.42 * t; z *= 1 - 0.12 * t; }
    // brow ridge, eye sockets, cheekbones
    const front = Math.max(z, 0);
    z += 0.06 * gauss(y - 0.2, 0.07) * front * 2.2;
    for (const ex of [-0.3, 0.3]) z -= 0.11 * gauss(Math.hypot(x - ex, (y - 0.1) * 1.3), 0.12) * front * 2;
    for (const cx of [-0.36, 0.36]) z += 0.05 * gauss(Math.hypot(x - cx, y + 0.12), 0.12) * front * 2;
    // lips: a soft, even smile (corners lifted a little, both sides the same)
    z += 0.04 * gauss(y + 0.5 - 1.1 * x * x, 0.05) * gauss(x, 0.16) * front * 2;
    return new THREE.Vector3(x, y, z);
  }

  // alpha map in (u = phi/PI, v = theta/PI): eye holes and a closed-lip slit
  const amap = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 1024;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, 1024, 1024); g.fillStyle = "#000";
    function almond(cx, cy, w, h, tilt) {
      g.save(); g.translate(cx, cy); g.rotate(tilt); g.beginPath();
      g.moveTo(-w, 0); g.quadraticCurveTo(0, -h * 2, w, 0); g.quadraticCurveTo(0, h * 2, -w, 0);
      g.fill(); g.restore();
    }
    almond(1024 * 0.385, 1024 * 0.465, 58, 20, 0.08);
    almond(1024 * 0.615, 1024 * 0.465, 58, 20, -0.08);
    // a gentle smile: a thin crescent, symmetric
    g.beginPath();
    g.moveTo(512 - 66, 1024 * 0.648);
    g.quadraticCurveTo(512, 1024 * 0.668, 512 + 66, 1024 * 0.648);
    g.quadraticCurveTo(512, 1024 * 0.678, 512 - 66, 1024 * 0.648);
    g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  })();

  function plateGeo(pA, pB, tA, tB, inset) {
    const e = inset == null ? 0.006 : inset;
    pA += e * PI; pB -= e * PI; tA += e * PI; tB -= e * PI;
    const nu = Math.max(6, Math.round((pB - pA) / PI * 90)), nv = Math.max(6, Math.round((tB - tA) / PI * 90));
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const phi = pA + (pB - pA) * i / nu, theta = tA + (tB - tA) * j / nv;
      const p = face(phi, theta); pos.push(p.x, p.y, p.z); uv.push(phi / PI, 1 - theta / PI);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }

  const porcelain = new THREE.MeshPhysicalMaterial({
    color: 0xf2f0ec, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.18,
    sheen: 0.3, sheenColor: new THREE.Color(0xdfe6f2), alphaMap: amap, alphaTest: 0.5, side: THREE.FrontSide,
  });
  const inside = new THREE.MeshStandardMaterial({ color: 0x0d1626, roughness: 0.9, alphaMap: amap, alphaTest: 0.5, side: THREE.BackSide });

  const mask = new THREE.Group();
  scene.add(mask);

  // the light inside the seams: one whole shell, slightly smaller
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xcfdcf2, alphaMap: amap, alphaTest: 0.5, transparent: true, opacity: 1 });
  const glow = new THREE.Mesh(plateGeo(0.03 * PI, 0.97 * PI, 0.1 * PI, 0.93 * PI, 0), glowMat);
  glow.scale.setScalar(0.975);
  mask.add(glow);

  /* a sculpted ear: outline wider at the top, a lobe below; raised helix rim,
     antihelix ridge, a hollow bowl (concha) leading in. Local +z faces outward. */
  function makeEar() {
    const NR = 22, NA = 64, pos = [], idx = [];
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
      const r = j / NR, a = (i / NA) * PI * 2;
      const sa = Math.sin(a), ca = Math.cos(a);
      const w = 0.58 * (0.8 + 0.2 * sa) * (sa < -0.5 ? 0.85 : 1);
      const x = r * w * ca, y = r * sa * (sa < 0 ? 0.95 : 1);
      let z = 0.16 * gauss(r - 0.9, 0.07) * (1 - 0.45 * gauss(a - 1.5 * PI, 0.5))      // helix rim (softer at the lobe)
            + 0.08 * gauss(r - 0.62, 0.07) * (sa > -0.35 ? 1 : 0.25)                     // antihelix
            - 0.16 * gauss(Math.hypot(x + 0.06, (y + 0.08) * 0.9), 0.2)                  // concha bowl
            + 0.06 * gauss(Math.hypot(x + 0.36, y + 0.12), 0.07)                         // tragus
            + 0.05 * gauss(Math.hypot(x, y + 0.82), 0.16)                                // fleshy lobe
            - 0.06 * r * r;                                                              // curls back at the edge
      pos.push(x, y, z);
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
      const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }

  const plates = [];
  function plate(id, ranges, extra) {
    const g = new THREE.Group();
    g.userData.id = id;
    const dir = new THREE.Vector3();
    for (const r of ranges) {
      const geo = plateGeo(r[0] * PI, r[1] * PI, r[2] * PI, r[3] * PI);
      const outer = new THREE.Mesh(geo, porcelain.clone());
      const inner = new THREE.Mesh(geo, inside);
      outer.userData.id = id; g.add(outer, inner);
      geo.computeBoundingBox(); const c = new THREE.Vector3(); geo.boundingBox.getCenter(c); dir.add(c);
    }
    if (extra) extra(g);
    dir.normalize();
    g.userData.dir = dir;
    g.userData.lift = 0; g.userData.liftTo = 0;
    g.userData.spin = new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.8);
    mask.add(g); plates.push(g);
    return g;
  }

  plate("tiham", [[0.04, 0.96, 0.10, 0.36]]);
  plate("erica", [[0.20, 0.80, 0.36, 0.53]]);
  plate("elijah", [[0.04, 0.20, 0.36, 0.70], [0.80, 0.96, 0.36, 0.70]], (g) => {
    const earMat = porcelain.clone(); earMat.alphaMap = null; earMat.alphaTest = 0; earMat.side = THREE.DoubleSide;
    const earGeo = makeEar();
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, earMat);
      ear.userData.id = "elijah";
      ear.position.set(s * 0.795, -0.03, -0.06);
      ear.rotation.set(0, s * (PI / 2 - 0.42), s * -0.12);
      ear.scale.set(0.2 * -s, 0.22, 0.2);
      g.add(ear);
    }
  });
  plate("augustus", [[0.43, 0.57, 0.53, 0.62]], (g) => {
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 4, 1), porcelain.clone());
    nose.userData.id = "augustus";
    const tip = face(PI / 2, 0.555 * PI);
    nose.position.set(0, tip.y - 0.02, tip.z + 0.07);
    nose.rotation.set(-0.32, PI / 4, 0);
    nose.scale.set(1, 1, 0.62);
    g.add(nose);
  });
  plate("grace", [[0.20, 0.43, 0.53, 0.62], [0.57, 0.80, 0.53, 0.62], [0.20, 0.80, 0.62, 0.93], [0.04, 0.20, 0.70, 0.93], [0.80, 0.96, 0.70, 0.93]]);
  plate("amogh", [], (g) => {
    // a small porcelain imp perched at the right ear, leaning in to whisper
    const m = porcelain.clone(); m.alphaMap = null; m.alphaTest = 0; m.color = new THREE.Color(0xd9dde6);
    const imp = new THREE.Group();
    const add = (geo, x, y, z, rx, ry, rz, s) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); if (s) o.scale.set(...s); o.userData.id = "amogh"; imp.add(o); return o; };
    add(new THREE.SphereGeometry(0.07, 20, 16), 0, 0.12, 0);
    add(new THREE.ConeGeometry(0.018, 0.07, 8), -0.04, 0.2, 0, 0, 0, 0.45);
    add(new THREE.ConeGeometry(0.018, 0.07, 8), 0.04, 0.2, 0, 0, 0, -0.45);
    add(new THREE.CapsuleGeometry(0.045, 0.08, 6, 12), 0, 0.0, 0);
    add(new THREE.CapsuleGeometry(0.014, 0.08, 4, 8), -0.06, 0.02, 0.02, 0, 0, 1.1);
    add(new THREE.CapsuleGeometry(0.014, 0.08, 4, 8), 0.065, 0.05, 0.02, 0, 0, -0.5);
    add(new THREE.TorusGeometry(0.06, 0.008, 6, 20, PI * 1.2), 0.05, -0.08, -0.02, 0, 0, -0.6);
    imp.position.set(1.03, 0.3, 0.05);
    imp.rotation.set(0, -0.6, 0.25);
    imp.scale.setScalar(1.25);
    g.add(imp);
    g.userData.imp = imp;
  });
  plates.find((p) => p.userData.id === "amogh").userData.dir = new THREE.Vector3(1, 0.3, 0.2).normalize();

  mask.rotation.set(-0.05, -0.35, 0);

  /* ---------- sizing ---------- */
  function resize() {
    const w = wrap.clientWidth, h = Math.round(w * 1.05);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px";
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(wrap); resize();

  /* ---------- interaction ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hoverId = "", dragging = false, moved = 0, lastX = 0, lastY = 0;
  let yaw = -0.35, pitch = -0.05, yawTo = yaw, pitchTo = pitch, idle = 0;
  let off = false, offT = 0;
  const legend = stage.querySelectorAll(".mask-legend a[data-m]");

  function setHover(id, fromLegend) {
    if (id === hoverId) return;
    hoverId = id;
    plates.forEach((p) => (p.userData.liftTo = p.userData.id === id ? 1 : 0));
    legend.forEach((a) => a.classList.toggle("is-on", a.getAttribute("data-m") === id));
    stage.classList.toggle("is-on", !!id);
    renderer.domElement.style.cursor = id && !fromLegend ? "pointer" : dragging ? "grabbing" : "grab";
    const who = people[id];
    cap.querySelector(".m3-part").textContent = who ? who.part : "Six plates, one face";
    cap.querySelector(".m3-name").textContent = who ? who.name : "Select a part";
    cap.querySelector(".m3-role").textContent = who ? who.role : "drag to turn the mask";
  }
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(plates, true).find((h) => h.object.userData.id);
    return hit ? hit.object.userData.id : "";
  }
  const el = renderer.domElement;
  const look = { x: 0, y: 0, on: false };
  window.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { look.x = e.clientX; look.y = e.clientY; look.on = true; } }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { look.on = false; });
  el.style.cursor = "grab"; el.style.touchAction = "pan-y";
  el.addEventListener("pointerdown", (e) => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener("pointerup", () => { dragging = false; });
  el.addEventListener("pointermove", (e) => {
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      yawTo = Math.max(-1.25, Math.min(1.25, yawTo + dx * 0.008));
      pitchTo = Math.max(-0.5, Math.min(0.5, pitchTo + dy * 0.006));
      idle = 0;
    }
    if (!off) setHover(pick(e));
  });
  el.addEventListener("pointerleave", () => setHover(""));
  el.addEventListener("click", (e) => {
    if (moved > 6 || off) return;
    const id = pick(e);
    if (id && people[id]) location.href = people[id].href;
  });
  legend.forEach((a) => {
    const id = a.getAttribute("data-m");
    a.addEventListener("mouseenter", () => !off && setHover(id, true));
    a.addEventListener("focus", () => !off && setHover(id, true));
    a.addEventListener("mouseleave", () => setHover(""));
    a.addEventListener("blur", () => setHover(""));
  });
  btn.addEventListener("click", () => {
    off = !off;
    setHover("");
    btn.setAttribute("aria-pressed", off ? "true" : "false");
    btn.textContent = off ? "Put the mask back on" : "Take the mask off";
    wrap.classList.toggle("is-off", off);
    if (reduce) offT = off ? 1 : 0;
  });

  /* ---------- loop (only while on screen) ---------- */
  let visible = false, raf = 0;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick); }, { rootMargin: "100px" }).observe(wrap);
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  function tick() {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    idle += dt;
    // the mask watches the cursor wherever it is on the page (Augustus's idea); drag still wins
    if (!reduce && !dragging && look.on && idle > 1.2) {
      const r = el.getBoundingClientRect();
      const lx = Math.max(-1, Math.min(1, (look.x - (r.left + r.width / 2)) / (innerWidth * 0.5)));
      const ly = Math.max(-1, Math.min(1, (look.y - (r.top + r.height / 2)) / (innerHeight * 0.5)));
      yawTo = lx * 0.7; pitchTo = -0.05 + ly * 0.38;
    } else if (!reduce && !dragging && idle > 4) yawTo = -0.35 + Math.sin(t * 0.25) * 0.28;
    yaw += (yawTo - yaw) * Math.min(1, dt * 4);
    pitch += (pitchTo - pitch) * Math.min(1, dt * 4);
    mask.rotation.set(pitch + (reduce ? 0 : Math.sin(t * 0.6) * 0.015), yaw, 0);
    offT += ((off ? 1 : 0) - offT) * (reduce ? 1 : Math.min(1, dt * 1.6));
    const ease = offT * offT * (3 - 2 * offT);
    for (const p of plates) {
      const u = p.userData;
      u.lift += (u.liftTo - u.lift) * Math.min(1, dt * 10);
      tmp.copy(u.dir).multiplyScalar(u.lift * 0.09 + ease * 0.6);
      p.position.copy(tmp);
      p.rotation.set(u.spin.x * ease, u.spin.y * ease, u.spin.z * ease);
      p.children.forEach((m) => {
        if (!m.material) return;
        if (m.material.emissive) m.material.emissive.setHex(u.lift > 0.05 ? 0x1b2a44 : 0x000000);
        if (m.userData.at === undefined) m.userData.at = m.material.alphaTest || 0;
        const fade = 1 - ease * 0.62;
        const tr = ease > 0.001;
        if (m.material.transparent !== tr) { m.material.transparent = tr; m.material.depthWrite = !tr; m.material.needsUpdate = true; }
        m.material.opacity = fade;
        m.material.alphaTest = m.userData.at * fade;
      });
      if (u.imp && !reduce) u.imp.position.y = 0.3 + Math.sin(t * 2.2) * 0.012;
    }
    glowMat.opacity = 1 - ease;
    glow.visible = glowMat.opacity > 0.01;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
}
