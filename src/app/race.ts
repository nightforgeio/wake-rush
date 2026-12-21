import * as T from "three";
export const bays = [
  "Palm Bay",
  "Coral Keys",
  "Sunset Strait",
  "Emerald Cove",
  "Frost Fjord",
  "Amber Coast",
  "Lagoon City",
  "Volcano Run",
  "Moonlit Isles",
  "Crown Reef",
];
export const paints = [
  "#ff6300",
  "#00caff",
  "#e94094",
  "#77ff00",
  "#bb59ff",
  "#ffcb21",
];
export type Hud = {
  time: number;
  progress: number;
  coins: number;
  total: number;
  speed: number;
  message: string;
  hits: number;
};
export function race(
  canvas: HTMLCanvasElement,
  level: number,
  paint: number,
  engine: number,
  handling: number,
  ui: (h: Hud) => void,
  finish: (h: Hud, win: boolean) => void,
  sound: (f: number) => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(62, 1, 0.1, 280),
    world = Math.floor((level - 1) / 10),
    sky = [
      0x80ddff, 0x68caff, 0xffaf83, 0xa1fce5, 0xd1ecff, 0xffd572, 0xa1d8ff,
      0xf99481, 0x51468a, 0x9cefff,
    ][world];
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, 44, 163);
  scene.add(new T.HemisphereLight(0xfffaff, 0x9bbbed, 1.95));
  const sun = new T.DirectionalLight(0xfff6d5, 2);
  sun.position.set(-20, 40, 24);
  scene.add(sun);
  const resize = () => {
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 0.8 ? 78 : 60;
    cam.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  };
  resize();
  window.addEventListener("resize", resize);
  const box = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(0.5),
    cone = new T.CylinderGeometry(0.33, 0.5, 1, 9),
    disc = new T.CylinderGeometry(0.5, 0.5, 1, 20),
    mats = new Map<string, T.MeshStandardMaterial>();
  function mesh(
    p: T.Object3D,
    c: number | string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = box,
  ) {
    const k = String(c);
    if (!mats.has(k))
      mats.set(k, new T.MeshStandardMaterial({ color: c, flatShading: true }));
    const m = new T.Mesh(g, mats.get(k));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    p.add(m);
    return m;
  }
  let seed = level * 729;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const length = 600 + level * 6,
    limit = (length / 20) * (1.29 - level * 0.0017),
    width = 10 - level * 0.026;
  const path = (s: number) =>
    (7 + level * 0.046) * Math.sin(s / (36 - level * 0.08) + level) +
    4 * Math.cos(s / 19 + level * 3);
  // Low-poly-free animated water plane with real material response.
  const seaGeo = new T.PlaneGeometry(240, 320, 42, 58);
  seaGeo.rotateX(-Math.PI / 2);
  const seaBase = seaGeo.attributes.position.array.slice();
  const seaMat = new T.MeshPhysicalMaterial({
    color: [0x04add5, 0x09cbc2, 0x2180ae, 0x00a297, 0x4096cc, 0x087dbc, 0x219bdd, 0x375690, 0x343888, 0x00bfd1][world],
    roughness: 0.24, metalness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.18,
  });
  const sea = new T.Mesh(seaGeo, seaMat);
  sea.position.set(0, -0.55, 0);
  scene.add(sea);
  const boat = new T.Group();
  scene.add(boat);
  const color = paints[paint];
  // Purpose-built tapered speedboat hull: one continuous silhouette, not stacked blocks.
  const hullSections = [
    { z: 2.55, w: 0.76, top: 0.43, bottom: -0.12 },
    { z: 1.85, w: 1.02, top: 0.48, bottom: -0.34 },
    { z: 0.65, w: 1.12, top: 0.42, bottom: -0.43 },
    { z: -0.8, w: 0.94, top: 0.36, bottom: -0.34 },
    { z: -2.05, w: 0.53, top: 0.29, bottom: -0.12 },
    { z: -2.8, w: 0.045, top: 0.23, bottom: 0.12 },
  ];
  const hullPoints: [number, number][] = [
    [-1, 0.92], [-0.82, -0.72], [0, -1], [0.82, -0.72], [1, 0.92], [0, 1],
  ];
  const hullVertices: number[] = [];
  for (const section of hullSections) {
    for (const [wx, hy] of hullPoints) {
      hullVertices.push(wx * section.w, hy < 0 ? section.bottom + (hy + 1) * 0.08 : section.top + (hy - 0.92) * 0.06, section.z);
    }
  }
  const hullIndices: number[] = [];
  for (let r = 0; r < hullSections.length - 1; r++) {
    for (let j = 0; j < 6; j++) {
      const a = r * 6 + j, b = r * 6 + (j + 1) % 6;
      const c = (r + 1) * 6 + j, d = (r + 1) * 6 + (j + 1) % 6;
      hullIndices.push(a, c, b, b, c, d);
    }
  }
  const hullGeo = new T.BufferGeometry();
  hullGeo.setAttribute("position", new T.Float32BufferAttribute(hullVertices, 3));
  hullGeo.setIndex(hullIndices);
  hullGeo.computeVertexNormals();
  const hull = new T.Mesh(hullGeo, new T.MeshStandardMaterial({ color: 0x14283e, roughness: 0.3, metalness: 0.42 }));
  boat.add(hull);
  // Coloured deck, raised bow trim, cockpit and padded seat.
  mesh(boat, color, 0, 0.47, 0.12, 1.72, 0.12, 2.55);
  mesh(boat, 0x0a1728, 0, 0.59, 0.82, 1.08, 0.16, 0.9, rock);
  mesh(boat, 0x162b42, 0, 0.72, 0.72, 0.68, 0.28, 0.58);
  mesh(boat, 0x080f1c, 0, 0.83, 0.52, 0.55, 0.1, 0.35);
  mesh(boat, color, 0, 0.39, -1.72, 0.88, 0.08, 1.1);
  for (const side of [-1, 1]) {
    mesh(boat, 0xd8f4ff, side * 0.82, 0.47, -0.15, 0.055, 0.045, 2.5);
    mesh(boat, 0x101d2c, side * 0.78, 0.22, 1.75, 0.12, 0.18, 0.48);
    const lamp = mesh(boat, 0xfff0b0, side * 0.56, 0.48, -2.35, 0.16, 0.07, 0.12);
    lamp.material.emissive.set(0xffe9a6);
    lamp.material.emissiveIntensity = 1.6;
  }
  const windshield = mesh(boat, 0x6bdcff, 0, 0.86, 0.22, 0.92, 0.035, 0.42);
  windshield.material.color.set(0x55c9ed);
  windshield.material.roughness = 0.12;
  windshield.material.metalness = 0.2;
  windshield.material.transparent = true;
  windshield.material.opacity = 0.62;
  windshield.rotation.x = -0.18;
  // Premium cockpit details and a proper outboard motor silhouette.
  const trimMat = new T.MeshStandardMaterial({ color: 0xd9f3ff, metalness: 0.72, roughness: 0.24 });
  const darkMat = new T.MeshStandardMaterial({ color: 0x071321, metalness: 0.28, roughness: 0.48 });
  const accentMat = new T.MeshStandardMaterial({ color, metalness: 0.42, roughness: 0.26 });
  const railGeometries: T.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const railCurve = new T.CatmullRomCurve3([
      new T.Vector3(side * 0.9, 0.52, 1.7),
      new T.Vector3(side * 1.04, 0.54, 0.85),
      new T.Vector3(side * 1.08, 0.5, -0.25),
      new T.Vector3(side * 0.92, 0.47, -1.35),
      new T.Vector3(side * 0.55, 0.39, -2.35),
    ]);
    const railGeo = new T.TubeGeometry(railCurve, 18, 0.035, 6, false);
    railGeometries.push(railGeo);
    boat.add(new T.Mesh(railGeo, trimMat));
    // Sculpted side racing stripe.
    const stripeCurve = new T.CatmullRomCurve3([
      new T.Vector3(side * 0.98, 0.05, 1.65),
      new T.Vector3(side * 1.08, 0.02, 0.65),
      new T.Vector3(side * 0.98, 0.01, -0.55),
      new T.Vector3(side * 0.68, 0.08, -1.95),
      new T.Vector3(side * 0.18, 0.16, -2.68),
    ]);
    const stripeGeo = new T.TubeGeometry(stripeCurve, 20, 0.055, 6, false);
    railGeometries.push(stripeGeo);
    boat.add(new T.Mesh(stripeGeo, accentMat));
  }
  // Deep bucket seat, dashboard and steering wheel.
  mesh(boat, 0x071728, 0, 0.79, 1.03, 0.76, 0.19, 0.56, rock);
  mesh(boat, 0x18344b, 0, 0.95, 1.22, 0.68, 0.32, 0.16, rock);
  mesh(boat, 0x0a1b2d, 0, 0.88, -0.16, 0.82, 0.24, 0.26, rock);
  const wheel = new T.Mesh(new T.TorusGeometry(0.19, 0.035, 8, 20), trimMat);
  wheel.position.set(0, 1.08, -0.22);
  wheel.rotation.x = 0.55;
  boat.add(wheel);
  // Rear-mounted outboard: cowling, lower leg, skeg and animated propeller.
  mesh(boat, 0x101d2c, 0, 0.47, 2.46, 0.72, 0.72, 0.58, rock);
  mesh(boat, color, 0, 0.55, 2.5, 0.63, 0.56, 0.48, rock);
  mesh(boat, 0x0a1422, 0, 0.02, 2.62, 0.22, 0.76, 0.22);
  mesh(boat, 0x8199a8, 0, -0.34, 2.76, 0.1, 0.42, 0.1);
  const propeller = new T.Group();
  propeller.position.set(0, -0.48, 2.82);
  boat.add(propeller);
  for (let blade = 0; blade < 3; blade++) {
    const fin = mesh(propeller, 0xaec5d4, 0, 0.22, 0, 0.13, 0.28, 0.055, rock);
    fin.rotation.z = blade * ((Math.PI * 2) / 3);
  }
  const propHub = mesh(propeller, 0xd7e8f2, 0, 0, 0, 0.13, 0.13, 0.16, disc);
  propHub.rotation.x = Math.PI / 2;
  const wakeNozzle = mesh(boat, 0x263e51, 0, -0.12, 2.86, 0.18, 0.12, 0.34);
  wakeNozzle.rotation.x = 0.18;
  const spray = Array.from({ length: 65 }, () =>
    mesh(boat, 0xffffff, 0, 0, 0, 0.3, 0.2, 0.7, rock),
  );
  const groups: T.Group[] = [];
  function group(s: number) {
    let p = new T.Group();
    p.position.set(path(s), 0, -s);
    scene.add(p);
    groups.push(p);
    return p;
  }
  for (let s = -12; s < length + 180; s += 8) {
    const p = group(s);
    for (let j = 0; j < 13; j++)
      mesh(
        p,
        j % 3 ? 0x71e2ef : 0xffffff,
        rand() * 52 - 26,
        0.01,
        rand() * 8,
        rand() * 1.5 + 0.2,
        0.015,
        0.07 + rand() * 0.19,
        rock,
      );
    for (const side of [-1, 1]) {
      const a = side * width;
      mesh(p, 0xff4716, a, 0.57, 0, 0.88, 1.7, 0.88, cone);
      mesh(p, 0xffffff, a, 0.8, 0, 0.8, 0.35, 0.8, disc);
      mesh(p, 0x183855, a, 0.13, 0, 1.2, 0.29, 1.2, disc);
      if (rand() < 0.6) {
        const x = side * (width + 11 + rand() * 19),
          h = rand() * 19 + 3;
        mesh(p, 0xffdb88, x, -0.4, 0, 22, 3, 18, rock);
        mesh(p, world === 7 ? 0x65363a : 0x83705b, x, 0, 0, 17, h, 14, rock);
        mesh(
          p,
          world === 4 ? 0xffffff : world === 7 ? 0xff5412 : 0x67c731,
          x,
          h * 0.32,
          0,
          16,
          h * 0.54,
          12,
          rock,
        );
        const b = x - side * 7;
        mesh(p, 0x9b5724, b, 3, 0, 0.64, 6, 0.64, cone).rotation.z =
          side * 0.16;
        for (let k = 0; k < 6; k++) {
          const r = (k * Math.PI) / 3;
          let leaf = mesh(
            p,
            world === 4 ? 0xdffaff : k % 2 ? 0x30ab32 : 0x94dc21,
            b - side * 0.5 + Math.sin(r) * 1.35,
            6,
            Math.cos(r) * 1.35,
            1.5,
            0.7,
            4,
            rock,
          );
          leaf.rotation.order = "YXZ";
          leaf.rotation.y = r;
          leaf.rotation.x = 0.24;
        }
        if (world === 6) mesh(p, 0x5584b7, x + side * 7, 0, 0, 8, h * 3, 8);
      }
    }
    if (rand() < 0.42)
      mesh(
        p,
        0xffffff,
        rand() * 120 - 60,
        21 + rand() * 12,
        0,
        24,
        5,
        10,
        rock,
      );
  }
  const items: { s: number; x: number; type: string; obj: T.Object3D }[] = [];
  let total = 0;
  for (let s = 30; s < length - 10; s += 15) {
    const p = group(s),
      lane = Math.floor(rand() * 3) - 1,
      boost = s % 120 === 0;
    const o = boost
      ? mesh(p, 0x00ffff, lane * 5, 0.06, 0, 4, 0.15, 4)
      : mesh(p, 0xffb700, lane * 5, 1.55, 0, 1.8, 0.38, 1.8, disc);
    if (!boost) {
      total++;
      o.rotation.x = Math.PI / 2;
      mesh(o, 0xffed4d, 0, 0.52, 0, 0.7, 0.1, 0.7, disc);
    } else
      for (let i = -1; i <= 1; i += 2)
        mesh(
          p,
          0xffffff,
          lane * 5 + i * 0.7,
          0.16,
          0,
          0.4,
          0.05,
          2.4,
        ).rotation.y = i * 0.65;
    items.push({
      s,
      x: path(s) + lane * 5,
      type: boost ? "boost" : "coin",
      obj: o,
    });
    if (s > 45 && rand() < 0.38 + level * 0.004) {
      const a = (((lane + 2 + Math.floor(rand() * 2)) % 3) - 1) * 5;
      const crate = mesh(p, 0xdd2524, a, 1, 0, 2.8, 2.3, 2.8);
      for (const k of [-1, 1])
        mesh(crate, 0xffffff, 0, 0, 0.51, 0.1, 1, 0.02).rotation.z = k * 0.8;
      items.push({ s, x: path(s) + a, type: "hit", obj: crate });
    }
  }
  const end = group(length);
  for (const k of [-1, 1]) mesh(end, 0xff5010, width * k, 4, 0, 0.6, 8, 0.6);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 2; j++)
      mesh(
        end,
        (i + j) % 2 ? 0xffffff : 0x12152a,
        ((i - 11.5) * width) / 12,
        6 + j * 0.85,
        0,
        width / 12,
        0.86,
        0.6,
      );
  let x = path(0),
    s = 0,
    t = -2,
    speed = 0,
    coins = 0,
    hits = 0,
    boost = 0,
    slow = 0,
    prev = performance.now(),
    frame = 0,
    paused = false,
    dir = 0,
    steer = 0;
  function hit() {
    if (slow <= 0) {
      hits++;
      sound(90);
      slow = 1.15;
      boost = 0;
      speed = 5;
    }
  }
  function tick(now: number) {
    const dt = Math.min(0.06, (now - prev) / 1000);
    prev = now;
    frame = requestAnimationFrame(tick);
    if (paused) return;
    t += dt;
    if (t >= 0) {
      slow -= dt;
      boost -= dt;
      steer += (dir - steer) * Math.min(1, dt * (11 + handling));
      x += steer * dt * (15.8 + handling * 0.85);
      speed +=
        ((slow > 0 ? 9 : boost > 0 ? 33 : 20 + engine * 0.55) - speed) * dt * 4;
      s += speed * dt;
      const off = x - path(s);
      if (Math.abs(off) > width - 0.8) {
        x = path(s) + Math.sign(off) * (width - 0.85);
        hit();
      }
    }
    for (const p of groups)
      p.visible = -p.position.z > s - 17 && -p.position.z < s + 165;
    for (const item of items) {
      if (!item.obj.visible || item.s < s - 3 || item.s > s + 90) continue;
      if (item.type === "coin") item.obj.rotation.z = t * 3;
      if (
        Math.abs(s - item.s) < 1.75 &&
        Math.abs(x - item.x) < (item.type === "coin" ? 2 : 2.4)
      ) {
        item.obj.visible = false;
        if (item.type === "hit") hit();
        else if (item.type === "coin") {
          coins++;
          sound(900);
        } else {
          boost = 2;
          slow = 0;
          sound(520);
        }
      }
    }
    boat.position.set(x, 0.07 * Math.sin(t * 8), -s);
    boat.rotation.set(0.03 + speed * 0.002, -steer * 0.3, -steer * 0.19);
    propeller.rotation.z += dt * (5 + speed * 1.4);
    sea.position.z = -s;
    const waterPositions = seaGeo.attributes.position as T.BufferAttribute;
    for (let i = 0; i < waterPositions.count; i++) {
      const bx = seaBase[i * 3], by = seaBase[i * 3 + 1];
      waterPositions.array[i * 3 + 2] = Math.sin(bx * 0.075 + t * 1.8) * 0.045 + Math.cos(by * 0.055 - t * 1.35) * 0.035;
    }
    waterPositions.needsUpdate = true;
    seaGeo.computeVertexNormals();
    spray.forEach((m, i) => {
      const k = ((t + 4) * 2 + i * 0.031) % 1;
      m.position.set(
        (i % 2 ? 1 : -1) * (0.77 + k * (i % 5) * 0.3),
        0.09 + Math.sin(k * Math.PI) * (i % 4) * 0.16,
        2 + k * 6,
      );
      m.visible = speed > 1;
    });
    cam.position.set(x * 0.85 + path(s) * 0.15, 5.5, -s + 9);
    cam.lookAt(x * 0.66 + path(s + 12) * 0.34, 1, -s - 8);
    renderer.render(scene, cam);
    const h = {
      time: Math.max(0, Math.ceil(limit - Math.max(0, t))),
      progress: Math.min(100, (s / length) * 100),
      speed: Math.round(speed * 3.6),
      coins,
      total,
      hits,
      message:
        t < 0
          ? String(Math.ceil(-t))
          : slow > 0
            ? "Impact!"
            : boost > 0
              ? "Boost!"
              : t < 1
                ? "Go!"
                : "",
    };
    ui(h);
    if (s >= length || t >= limit) {
      cancelAnimationFrame(frame);
      finish(h, s >= length);
    }
  }
  frame = requestAnimationFrame(tick);
  return {
    turn: (d: number) => {
      dir = d;
    },
    pause: (b: boolean) => {
      paused = b;
      dir = 0;
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      mats.forEach((m) => m.dispose());
      [box, rock, disc, cone, hullGeo, seaGeo, ...railGeometries].forEach((g) => g.dispose());
      seaMat.dispose();
      trimMat.dispose();
      darkMat.dispose();
      accentMat.dispose();
      renderer.dispose();
    },
  };
}
