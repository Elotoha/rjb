import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const $ = (id) => document.getElementById(id);
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  V = T.Vector3;
const clamp = T.MathUtils.clamp;
const renderer = new T.WebGLRenderer({
  canvas: $("world"),
  antialias: true,
  alpha: false,
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(64, 2, 0.05, 95);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1350 / innerWidth, 780 / innerHeight),
  );
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
onresize = resize;
resize();
const moon = new T.DirectionalLight(0xbde5ff, 2.1);
moon.position.set(6, 10, -8);
scene.add(moon, new T.HemisphereLight(0xb8deff, 0x646e81, 1.35));
const missions = [
  {
    name: "Villa des Pins",
    color: 0x385566,
    box: 0x826957,
    entry: 0,
    side: -9,
    cross: [-6, 0, 6],
    exit: [0, 13],
    hedges: [
      [-5, 6, 6, 1],
      [5, 6, 6, 1],
      [-4, 10, 4, 1],
      [6, 10, 4, 1],
    ],
    routes: [
      [-8, 4, 8, 4],
      [-6, -8, 6, -8],
    ],
  },
  {
    name: "Domaine du Lac",
    color: 0x474353,
    box: 0x847779,
    entry: 6,
    side: 9,
    cross: [-6, 6],
    exit: [-8, 13],
    hedges: [
      [-6, 5, 5, 1],
      [1, 5, 5, 1],
      [-3, 9, 7, 1],
      [8.6, 9, 2, 1],
    ],
    routes: [
      [-9, 7, 9, 7],
      [-6, -2, 6, -2],
      [-6, -8, -6, -2],
    ],
  },
  {
    name: "Résidence des Brumes",
    color: 0x304853,
    box: 0x496064,
    entry: -6,
    side: 9,
    cross: [0],
    exit: [8, 13],
    hedges: [
      [-2, 5, 4, 1],
      [6, 5, 6, 1],
      [-8.5, 9, 2, 1],
      [0, 9, 8, 1],
    ],
    routes: [
      [-8, 3, 8, 3],
      [-9, 7, 9, 7],
      [0, -8, 0, -2],
      [-6, -8, 6, -8],
    ],
  },
];
const cube = new T.BoxGeometry(),
  materials = new Map();
function material(color) {
  if (!materials.has(color))
    materials.set(color, new T.MeshLambertMaterial({ color }));
  return materials.get(color);
}
function part(parent, x, y, z, w, h, d, c, geo = cube) {
  const m = new T.Mesh(geo, material(c));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function texture(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const halo = texture(128, (c, n) => {
  const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "white");
  grad.addColorStop(0.28, "#ffffff77");
  grad.addColorStop(1, "#ffffff00");
  c.fillStyle = grad;
  c.fillRect(0, 0, n, n);
});
const plane = new T.PlaneGeometry();
function glow(parent, x, y, z, w, h, color, opacity, flat = false) {
  const properties = {
    map: halo,
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: color ? T.AdditiveBlending : T.NormalBlending,
  };
  const m = flat
    ? new T.Mesh(plane, new T.MeshBasicMaterial(properties))
    : new T.Sprite(new T.SpriteMaterial(properties));
  if (flat) m.rotation.x = -pi / 2;
  m.position.set(x, y, z);
  m.scale.set(w, h, 1);
  parent.add(m);
  return m;
}
const asphalt = texture(512, (ctx, n) => {
  ctx.fillStyle = "#283138";
  ctx.fillRect(0, 0, n, n);
  for (let i = 0; i < 38000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? "#b9dbe521" : "#0003";
    ctx.fillRect(
      Math.random() * n,
      Math.random() * n,
      Math.random() * 5 + 1,
      1.2,
    );
  }
  ctx.strokeStyle = "#10171c";
  ctx.strokeRect(0, 0, n, n);
});
asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping;
asphalt.repeat.set(8, 10);
const floor = new T.Mesh(
  plane,
  new T.MeshPhongMaterial({ map: asphalt, specular: 0x465968, shininess: 22 }),
);
floor.rotation.x = -pi / 2;
floor.scale.set(24, 30, 1);
scene.add(floor);
const dome = new T.SphereGeometry(0.5, 12, 9);
const padded = new T.CapsuleGeometry(0.5, 0.52, 4, 10).scale(1, 1 / 1.52, 1);
function agent(parent, guard = false) {
  const root = group(parent),
    body = group(root);
  const cloth = guard ? 0x5d5547 : 0x96432f,
    dark = 0x202c36;
  part(body, 0, 1.17, 0, 0.51, 0.68, 0.32, cloth, padded);
  part(body, 0, 1.32, 0, 0.56, 0.42, 0.39, dark, padded);
  part(body, 0, 1.69, 0, 0.365, 0.43, 0.38, dark, dome);
  part(body, 0, 1.79, 0, 0.405, 0.29, 0.43, cloth, dome);
  part(body, 0, 1.68, -0.168, 0.3, 0.085, 0.075, 0x53646b);
  part(body, 0, 1.22, 0.212, 0.406, 0.5, 0.195, cloth, padded);
  for (let i = 0; i < 3; i++)
    part(body, 0, 1.205 + i * 0.065, 0.308, 0.32, 0.022, 0.025, dark);
  part(body, -0.14, 1.55, 0.18, 0.018, 0.34, 0.018, dark);
  part(body, 0, 1.12, 0.315, 0.33, 0.15, 0.06, dark);
  part(body, 0, 1.415, 0.286, 0.18, 0.04, 0.025, guard ? 0xff4924 : 0x6bfadb);
  part(body, 0, 0.924, 0, 0.57, 0.1, 0.4, 0x0c1317);
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = group(body, s * 0.143, 0.86, 0),
      arm = group(body, s * 0.33, 1.44, 0);
    part(body, s * 0.176, 1.31, 0.235, 0.056, 0.444, 0.032, dark);
    part(body, s * 0.22, 0.92, 0.16, 0.13, 0.18, 0.11, cloth);
    part(leg, 0, -0.24, 0, 0.224, 0.46, 0.29, cloth, padded);
    part(leg, 0, -0.59, 0, 0.18, 0.38, 0.2, dark, padded);
    part(leg, 0, -0.79, -0.04, 0.21, 0.15, 0.33, 0x101419, padded);
    part(leg, 0, -0.445, -0.1, 0.19, 0.175, 0.1, dark);
    part(arm, 0, -0.16, 0, 0.17, 0.39, 0.244, cloth, padded);
    part(arm, 0, -0.48, -0.06, 0.146, 0.34, 0.17, dark, padded).rotation.x =
      0.36;
    limbs.push({ arm, leg, s });
  }
  glow(root, 0, 0.025, 0, 1.65, 1.24, 0, 0.95, true);
  function pose(step, motion, low) {
    body.scale.y = low ? 0.71 : 1;
    body.rotation.x = low ? -0.2 : 0;
    body.position.y = 0.042 * Math.abs(sin(step)) * motion;
    for (const { arm, leg, s } of limbs) {
      leg.rotation.x = s * sin(step) * motion * 0.59;
      arm.rotation.x = 0.22 - leg.rotation.x * 0.74;
    }
  }
  if (guard) glow(body, 0, 1.7, -0.23, 0.56, 0.4, 0xff6034, 1);
  return { root, pose };
}
const player = agent(scene);
let stage, guards, marker, mission, index, obstacles;
function build() {
  if (stage) {
    stage.traverse((o) => {
      if (
        o.geometry &&
        o.geometry !== cube &&
        o.geometry !== plane &&
        o.geometry !== dome &&
        o.geometry !== padded &&
        !o.isSprite
      )
        o.geometry.dispose();
      if (o.material && !materials.has(o.material.color.getHex()))
        o.material.dispose();
    });
    scene.remove(stage);
  }
  stage = group(scene);
  scene.background = new T.Color(mission.color);
  scene.fog = new T.FogExp2(mission.color, 0.032);
  const pieces = [];
  const sodium = new T.PointLight(0xff9f50, 19, 10);
  sodium.position.set(-2.87, 3.54, 6);
  stage.add(sodium);
  const cyan = new T.PointLight(0x9fe0ff, 15, 9);
  cyan.position.set(3.2, 4, 10);
  stage.add(cyan);
  function box(x, y, z, w, h, d, col) {
    const g = cube.clone().scale(w, h, d).translate(x, y, z);
    const c = new T.Color(col),
      colors = [];
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(c.r, c.g, c.b);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    pieces.push(g);
  }
  obstacles = [
    [-12.5, 0, 1, 32],
    [12.5, 0, 1, 32],
    [0, -15.5, 24, 1],
    [0, 15.5, 24, 1],
  ];
  for (const [x, z, w, d] of obstacles) {
    box(x, 1.3, z, w, 2.6, d, 0x263336);
    box(x, 2.6, z, w + 0.14, 0.12, d + 0.14, 0x141d23);
  }
  const lamp = (x, y, z, w, h, color) => {
    const pane = new T.Mesh(cube, new T.MeshBasicMaterial({ color }));
    pane.position.set(x, y, z);
    pane.scale.set(w, h, 0.04);
    stage.add(pane);
  };
  const windowAt = (x, y, z, lit) => {
    box(x, y, z, 2.64, 1.78, 0.13, 0x171b23);
    lamp(x, y, z + 0.08, 2.43, 1.56, lit ? 0xffc382 : 0x38536a);
    box(x, y, z + 0.13, 0.09, 1.58, 0.08, 0x1d2123);
    box(x, y + 0.34, z + 0.13, 2.45, 0.07, 0.08, 0x1d2123);
    box(x, y - 0.9, z + 0.08, 2.8, 0.12, 0.32, 0x83796b);
    if (lit) glow(stage, x, y, z + 0.22, 5.5, 4, 0xffac59, 0.46);
  };
  const panel = (x, z, w, d, color) => {
    obstacles.push([x, z, w, d]);
    box(x, 1.63, z, w, 3.26, d, color);
    box(x, 0.13, z, w + 0.05, 0.26, d + 0.05, 0x382f2b);
    box(x, 3.12, z, w + 0.05, 0.17, d + 0.05, 0x53453a);
  };
  // Six pièces reliées par des passages centrés sur une grille de six mètres.
  function wall(x, z, vertical, open, outer) {
    const c = outer ? mission.box : 0x897d6d;
    if (!open) {
      panel(x, z, vertical ? 0.28 : 6, vertical ? 6 : 0.28, c);
      return;
    }
    for (const s of [-1, 1]) {
      panel(
        x + (vertical ? 0 : s * 2),
        z + (vertical ? s * 2 : 0),
        vertical ? 0.28 : 2,
        vertical ? 2 : 0.28,
        c,
      );
      box(
        x + (vertical ? 0 : s),
        1.25,
        z + (vertical ? s : 0),
        vertical ? 0.39 : 0.12,
        2.5,
        vertical ? 0.12 : 0.39,
        0x362b26,
      );
    }
    box(x, 2.87, z, vertical ? 0.3 : 2, 0.77, vertical ? 2 : 0.3, c);
    box(x, 2.49, z, vertical ? 0.4 : 2.1, 0.12, vertical ? 2.1 : 0.4, 0x362b26);
  }
  const entry = mission.entry;
  for (const x of [-6, 0, 6]) {
    wall(x, 1, false, x === entry, true);
    wall(x, -11, false, false, true);
    wall(x, -5, false, mission.cross.includes(x), false);
    if (x !== entry) windowAt(x, 1.62, 1.19, true);
    for (const z of [-8, -2]) {
      box(x, 0.018, z, 6, 0.035, 6, 0x664c39);
      for (let j = 0; j < 12; j++)
        box(x, 0.039, z - 3 + j * 0.5, 6, 0.004, 0.018, 0x352c27);
      box(x, 0.05, z, 3.9, 0.015, 3.2, index === 1 ? 0x384a51 : 0x663739);
      box(x, 0.061, z, 3.58, 0.01, 2.92, 0x473b35);
      box(x, 3.17, z, 0.92, 0.1, 0.92, 0xf5c181);
      glow(stage, x, 3.07, z, 3, 2, 0xffca82, 0.62);
      glow(stage, x, 0.08, z, 6, 6, 0xffb76b, 0.35, true);
      // Mobilier placé à l’écart des circulations.
      const u = x + (z === -8 ? -1.98 : 1.98),
        v = z - 1.97;
      obstacles.push([u, v, 1.48, 1.37]);
      if (x === 0) {
        box(u, 1.24, v, 1.42, 2.48, 1.24, 0x402c21);
        for (let k = 0; k < 5; k++)
          for (let j = 0; j < 7; j++)
            box(
              u - 0.55 + j * 0.178,
              0.27 + k * 0.45,
              v + 0.63,
              0.145,
              0.29 + 0.08 * Math.random(),
              0.11,
              [0x704734, 0x667376, 0x937957][(k + j) % 3],
            );
      } else {
        box(u, 0.42, v, 1.46, 0.75, 1.3, 0x533c2a);
        box(u, 0.86, v, 1.54, 0.13, 1.38, 0x92745c);
        box(u, 1.16, v, 0.08, 0.54, 0.08, 0x252326);
        box(u, 1.48, v, 0.5, 0.4, 0.5, 0xf5c183);
        glow(stage, u, 1.48, v + 0.27, 2, 2, 0xffb66a, 0.7);
      }
      if (z === -8) {
        box(x, 1.7, -10.81, 2.2, 1.48, 0.08, 0x30271c);
        box(x, 1.7, -10.74, 2, 1.26, 0.08, 0x496371);
        box(x, 1.37, -10.68, 2, 0.56, 0.05, 0x203438);
      }
    }
  }
  for (const z of [-2, -8]) {
    for (const x of [-9, -3, 3, 9])
      wall(
        x,
        z,
        true,
        Math.abs(x) === 3 || (z === -8 && x === mission.side),
        Math.abs(x) === 9,
      );
  }
  box(0, 3.34, -5, 18.86, 0.24, 12.95, 0x242427);
  const upperX = index === 1 ? -3 : index === 2 ? 3 : 0,
    upperW = index === 0 ? 17 : 11.5;
  box(upperX, 4.96, -5.5, upperW, 3.16, 11, mission.box);
  box(upperX, 6.6, -5.5, upperW + 0.9, 0.3, 11.86, 0x1a232b);
  for (let x = upperX - upperW / 2 + 2; x < upperX + upperW / 2 - 1; x += 4)
    windowAt(x, 4.95, 0.07, x < upperX + 1);
  box(entry, 2.89, 1.7, 3.45, 0.14, 1.55, 0x192129);
  lamp(entry, 2.68, 1.48, 0.68, 0.15, 0xffdc98);
  glow(stage, entry, 2.63, 1.57, 3, 2, 0xffba70, 0.92);
  for (let i = 0; i < 12; i++)
    box(entry, 0.012, 1.7 + i * 1.14, 2.36, 0.025, 1.09, 0x606465);
  for (const s of [-1, 1]) {
    const edge = entry + s * 1.24;
    box(
      (s * 12 + edge) / 2,
      0.003,
      8,
      Math.abs(s * 12 - edge),
      0.008,
      13.7,
      0x203e32,
    );
    for (let i = 0; i < 3; i++) {
      const z = 4 + i * 4.55,
        x = s * 10.88;
      obstacles.push([x, z, 0.56, 0.56]);
      box(x, 1.5, z, 0.55, 3, 0.55, 0x40312b);
      for (let j = 0; j < 3; j++)
        part(
          stage,
          x,
          3.15 + j * 1.02,
          z,
          3.4 - j * 0.77,
          3.4,
          3.4 - j * 0.77,
          0x173629,
          dome,
        );
    }
    for (const z of [2.4, 7.5, 12.5]) {
      const x = entry + s * 1.42;
      box(x, 0.31, z, 0.14, 0.62, 0.14, 0x202626);
      lamp(x, 0.65, z, 0.16, 0.17, 0xffda9b);
      glow(stage, x, 0.65, z + 0.07, 1.2, 1.2, 0xffba71, 0.75);
      glow(stage, x, 0.04, z, 2.9, 3.2, 0xffb770, 0.38, true);
    }
  }
  for (const [x, z, w, d] of mission.hedges) {
    obstacles.push([x, z, w, d]);
    box(x, 0.92, z, w, 1.84, d, 0x1c3929);
    for (let k = 0; k < w * 10; k++)
      box(
        x + (Math.random() - 0.5) * w,
        1.73 + Math.random() * 0.14,
        z,
        0.27,
        0.25,
        d + 0.025,
        [0x214834, 0x2d5237, 0x254532][k % 3],
      );
  }
  for (const [x, z] of [
    [-5, -8],
    [4, -2],
    [entry, 2],
  ]) {
    const light = new T.PointLight(0xffb976, 12, 6);
    light.position.set(x, 2.6, z);
    stage.add(light);
  }
  mission.walls = obstacles;
  stage.add(
    new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshLambertMaterial({ vertexColors: true }),
    ),
  );
  pieces.forEach((p) => p.dispose());
  guards = mission.routes.map(([x, z, b, d]) => {
    const g = agent(stage, true);
    g.root.position.set(x, 0, z);
    const beam = new T.Mesh(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial({
        color: 0xffae5c,
        transparent: true,
        opacity: 0.22,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.geometry.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(24 * 9), 3),
    );
    beam.frustumCulled = false;
    stage.add(beam);
    return { ...g, beam, x, z, b, d, t: 0, dir: 1 };
  });
}
// Distance au premier mur par intersection avec les rectangles du plan.
function ray(x, z, dx, dz, max, pad = 0) {
  const ix = 1 / (dx || 1e-8),
    iz = 1 / (dz || 1e-8);
  for (const [a, b, w, d] of obstacles) {
    const u = (a - x) * ix,
      v = (b - z) * iz,
      du = (w / 2 + pad) * Math.abs(ix),
      dv = (d / 2 + pad) * Math.abs(iz);
    const near = Math.max(0, u - du, v - dv);
    if (near <= Math.min(u + du, v + dv)) max = Math.min(max, near);
  }
  return max;
}
const pos = player.root.position;
let yaw,
  pitch,
  low,
  taken,
  risk,
  step,
  mode,
  seconds = 0,
  unlocked = 0;
try {
  unlocked = Number(localStorage.villas) || 0;
} catch {}
const move = { x: 0, y: 0 },
  look = { x: 0, y: 0 },
  keys = {};
function stick(id, control) {
  const el = $(id),
    knob = el.querySelector("i");
  let pointer = null;
  function drag(e) {
    if (pointer !== e.pointerId) return;
    const rect = el.getBoundingClientRect(),
      r = rect.width * 0.31;
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2;
    const len = Math.max(r, Math.hypot(x, y));
    control.x = x / len;
    control.y = y / len;
    knob.style.transform =
      "translate(" + control.x * r + "px," + control.y * r + "px)";
  }
  el.onpointerdown = (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    drag(e);
  };
  el.onpointermove = drag;
  el.reset = () => {
    pointer = null;
    control.x = control.y = 0;
    knob.style.transform = "";
  };
  el.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) el.reset();
  };
}
stick("move", move);
stick("look", look);
function crouch(value) {
  low = value;
  $("sneak").classList.toggle("on", low);
  $("sneak").textContent = low ? "SE LEVER" : "S’ACCROUPIR";
}
$("sneak").onclick = () => crouch(!low);
onkeydown = (e) => {
  keys[e.code] = 1;
  if (e.repeat) return;
  if (e.code === "KeyE") act();
  if (e.code === "Escape") window.pauseMission();
  if (e.code === "KeyC" && window.playing) crouch(!low);
};
onkeyup = (e) => (keys[e.code] = 0);
let audio;
function tone(freq, length = 0.15) {
  if (!audio) return;
  const osc = audio.createOscillator(),
    amp = audio.createGain();
  osc.frequency.value = freq;
  osc.connect(amp);
  amp.connect(audio.destination);
  amp.gain.setValueAtTime(0.055, audio.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + length);
  osc.start();
  osc.stop(audio.currentTime + length);
}
let vip, room, nextRoom, previousRoom, travel, nearby;
const rooms = [-8, -2].flatMap((z) => [-6, 0, 6].map((x) => new V(x, 0, z)));
function chooseNext() {
  const options = rooms.filter(
    (r) =>
      r.distanceTo(room) === 6 &&
      (r.z === room.z || mission.cross.includes(room.x)),
  );
  const fresh = options.filter((r) => r !== previousRoom);
  const pool = fresh.length ? fresh : options;
  nextRoom = pool[Math.floor(Math.random() * pool.length)];
  travel = 0;
}
function target() {
  marker = group(stage);
  vip = agent(stage);
  room = rooms[Math.floor(Math.random() * rooms.length)];
  previousRoom = null;
  nearby = null;
  chooseNext();
  vip.root.position.copy(room);
  marker.position.copy(room);
  glow(marker, 0, 2.25, 0, 0.98, 0.98, 0xffbb27, 0.9);
  const beacon = new T.Mesh(cube, new T.MeshBasicMaterial({ color: 0xffce52 }));
  beacon.scale.set(0.23, 0.23, 0.23);
  beacon.rotation.z = pi / 4;
  marker.add(beacon);
}
function advance(dt) {
  if (taken) return;
  travel = Math.min(1, travel + dt * (0.18 + index * 0.024));
  vip.root.position.lerpVectors(room, nextRoom, travel);
  vip.root.rotation.y = Math.atan2(room.x - nextRoom.x, room.z - nextRoom.z);
  vip.pose(travel * pi * 6, 0.68, false);
  marker.position.copy(vip.root.position);
  if (travel === 1) {
    previousRoom = room;
    room = nextRoom;
    chooseNext();
  }
}
function interactable() {
  let selected = null,
    best = 2.25;
  for (const npc of [...guards, vip]) {
    if (!npc.root.visible) continue;
    const dx = npc.root.position.x - pos.x,
      dz = npc.root.position.z - pos.z,
      r = Math.hypot(dx, dz);
    if (
      r < best &&
      ray(pos.x, pos.z, dx, dz, 1) >= 1 &&
      (r < 0.85 || dx * sin(yaw) - dz * cos(yaw) > r * 0.55)
    ) {
      best = r;
      selected = npc;
    }
  }
  return selected;
}
function act() {
  if (!window.playing) return;
  const npc = interactable();
  if (!npc) return;
  npc.root.visible = false;
  if (npc === vip) {
    taken = true;
    marker.position.set(mission.exit[0], 0, mission.exit[1]);
    marker.children[1].material.color.setHex(0x65ffac);
    marker.children[0].material.color.setHex(0x65ffac);
    glow(marker, 0, 0.035, 0, 4, 4, 0x65ffac, 0.9, true);
    tone(720, 0.32);
  } else {
    npc.beam.visible = false;
    tone(115, 0.2);
  }
}
$("action").onpointerdown = act;
function load(n) {
  index = n;
  mission = missions[n];
  build();
  marker = null;
  taken = false;
  target();
  yaw = 0;
  pitch = 0.035;
  step = risk = 0;
  crouch(false);
  pos.set(0, 0, 11.44);
  player.root.rotation.y = 0;
  player.pose(0, 0, false);
  $("zone").textContent = "0" + (n + 1) + " / " + mission.name.toUpperCase();
  $("fill").style.width = "0%";
  $("alert").textContent = "";
  patrol(0);
}
function panel(state) {
  mode = state;
  window.playing = state === "play";
  $("menu").hidden = window.playing;
  $("hud").hidden = !window.playing;
  $("move").reset();
  $("look").reset();
  for (const key in keys) keys[key] = 0;
  if (window.playing) return;
  const last = index === 2;
  const content = {
    intro: [
      "VEILLE",
      "Agent, infiltre la maison. La cible mobile porte un losange jaune.<br>Approche-toi et touche Éliminer. Rejoins ensuite la sortie verte.",
      "INFILTRER　›",
    ],
    pause: [
      "PAUSE",
      "Stick gauche pour avancer, stick droit pour regarder.<br>Évite les gardes ou élimine-les à proximité. Les haies te cachent.",
      "REPRENDRE",
    ],
    caught: [
      "REPÉRÉ",
      "Tu es resté trop longtemps à découvert.<br>À couvert, la jauge rouge redescend.",
      "RÉESSAYER",
    ],
    win: [
      last ? "EXFILTRÉ" : "RÉUSSI",
      last
        ? "Les trois secteurs sont sécurisés. Mission accomplie."
        : "Cible éliminée. Prochaine zone · " + missions[index + 1]?.name,
      "CONTINUER　›",
    ],
  }[state];
  $("tag").textContent = "INFILTRATION   /   0" + (index + 1) + " — 03";
  $("title").textContent = content[0];
  $("name").textContent = mission.name;
  $("desc").innerHTML = content[1];
  $("go").textContent = state === "win" && last ? "REJOUER" : content[2];
  $("retry").hidden = state !== "pause" && !(state === "intro" && index > 0);
  $("retry").textContent =
    state === "intro" ? "DEPUIS LE DÉBUT" : "RECOMMENCER";
}
$("go").onclick = () => {
  try {
    audio ??= new AudioContext();
    audio.resume();
  } catch {}
  tone(420);
  if (mode === "caught") load(index);
  if (mode === "win") load((index + 1) % 3);
  panel("play");
};
$("retry").onclick = () => {
  load(mode === "intro" ? 0 : index);
  panel("play");
};
window.pauseMission = () => {
  if (window.playing) panel("pause");
};
$("pause").onclick = window.pauseMission;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) window.pauseMission();
});
function patrol(dt) {
  let seen = false;
  for (const g of guards) {
    if (!g.root.visible) continue;
    const a = g.b - g.x,
      b = g.d - g.z,
      len = Math.hypot(a, b);
    g.t += (dt * g.dir * (1.45 + index * 0.17)) / len;
    if (g.t >= 1 || g.t < 0) {
      g.t = clamp(g.t, 0, 1);
      g.dir *= -1;
    }
    const x = g.x + a * g.t,
      z = g.z + b * g.t;
    g.root.position.set(x, 0, z);
    g.angle = Math.atan2(a * g.dir, -b * g.dir);
    g.root.rotation.y = -g.angle;
    g.pose(g.t * len * 3.1, 0.83, false);
    const attr = g.beam.geometry.attributes.position;
    let px, pz;
    for (let i = 0; i <= 24; i++) {
      const angle = g.angle + (i / 12 - 1) * 0.52,
        dx = sin(angle),
        dz = -cos(angle);
      const r = ray(x, z, dx, dz, 7.6);
      if (i) {
        const j = (i - 1) * 3;
        attr.setXYZ(j, x, 0.085, z);
        attr.setXYZ(j + 1, px, 0.085, pz);
        attr.setXYZ(j + 2, x + dx * r, 0.085, z + dz * r);
      }
      px = x + dx * r;
      pz = z + dz * r;
    }
    attr.needsUpdate = true;
    const dx = pos.x - x,
      dz = pos.z - z,
      r = Math.hypot(dx, dz);
    const inSight =
      r < (low ? 4.7 : 7.6) &&
      dx * sin(g.angle) - dz * cos(g.angle) > r * cos(0.52);
    const found = (inSight || r < 1.12) && ray(x, z, dx, dz, 1) >= 1;
    g.beam.material.color.setHex(found ? 0xff3220 : 0xffae5c);
    seen ||= found;
  }
  return seen;
}
function tick(dt) {
  const key = (k) => keys[k] || 0;
  yaw += (look.x + key("ArrowRight") - key("ArrowLeft")) * dt * 2.35;
  pitch = clamp(pitch + look.y * dt, -0.76, 0.9);
  const x = move.x + key("KeyD") - key("KeyA") - key("KeyQ"),
    f = -move.y + key("KeyW") + key("KeyZ") - key("KeyS");
  const len = Math.hypot(x, f),
    speed = ((low ? 1.95 : 3.85) * dt) / Math.max(1, len);
  const dx = (cos(yaw) * x + sin(yaw) * f) * speed,
    dz = (sin(yaw) * x - cos(yaw) * f) * speed;
  if (dx)
    pos.x +=
      Math.sign(dx) *
      Math.max(
        0,
        ray(pos.x, pos.z, Math.sign(dx), 0, Math.abs(dx), 0.41) - 0.00001,
      );
  if (dz)
    pos.z +=
      Math.sign(dz) *
      Math.max(
        0,
        ray(pos.x, pos.z, 0, Math.sign(dz), Math.abs(dz), 0.41) - 0.00001,
      );
  step += speed * len * 2.8;
  player.root.rotation.y = -yaw;
  player.pose(step, Math.min(1, len), low);
  const seen = patrol(dt);
  if (seen && !risk) tone(171, 0.36);
  risk = clamp(risk + dt * (seen ? (low ? 0.73 : 1.04) : -0.66), 0, 1);
  $("fill").style.width = 100 * risk + "%";
  $("alert").textContent = seen ? "À COUVERT !" : "";
  if (risk >= 1) {
    tone(85, 0.8);
    panel("caught");
    return;
  }
  advance(dt);
  nearby = interactable();
  $("action").textContent =
    nearby === vip
      ? "ÉLIMINER · CIBLE"
      : nearby
        ? "ÉLIMINER · GARDE"
        : "ÉLIMINER";
  $("action").classList.toggle("ready", !!nearby);
  const dist = pos.distanceTo(marker.position);
  $("objective").textContent =
    (taken ? "Extraction" : "Cible mobile") + " · " + Math.ceil(dist) + " m";
  if (taken && dist < 1.38) {
    tone(990, 0.7);
    unlocked = Math.max(unlocked, Math.min(2, index + 1));
    try {
      localStorage.villas = unlocked;
    } catch {}
    panel("win");
  }
  radar();
}
function radar() {
  const c = $("map").getContext("2d");
  c.setTransform(10, 0, 0, 10, 120, 150);
  c.clearRect(-12, -15, 24, 30);
  c.fillStyle = "#54707b";
  for (const [x, z, w, d] of mission.walls)
    c.fillRect(x - w / 2, z - d / 2, w, d);
  function arrow(x, z, a, color) {
    c.save();
    c.translate(x, z);
    c.rotate(a);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -1.3);
    c.lineTo(0.9, 0.95);
    c.lineTo(0, 0.5);
    c.lineTo(-0.9, 0.95);
    c.fill();
    c.restore();
  }
  for (const g of guards) {
    if (!g.root.visible) continue;
    const { x, z } = g.root.position;
    const attr = g.beam.geometry.attributes.position;
    c.fillStyle = "#ff805642";
    c.beginPath();
    c.moveTo(x, z);
    for (let i = 1; i < 72; i += 3) c.lineTo(attr.getX(i), attr.getZ(i));
    c.fill();
    arrow(x, z, g.angle, "#ff815e");
  }
  c.fillStyle = taken ? "#64ffa4" : "#ffce52";
  c.fillRect(marker.position.x - 1, marker.position.z - 1, 2, 2);
  arrow(pos.x, pos.z, yaw, "#ecffff");
}
function view() {
  camera.position.set(
    pos.x,
    (low ? 1.02 : 1.62) + sin(step * 2) * 0.012,
    pos.z,
  );
  camera.rotation.order = "YXZ";
  camera.rotation.set(-pitch, -yaw, 0);
  player.root.visible = false;
  if (mode === "intro") {
    camera.position.set(-2.2, 1.63, 14.4);
    camera.lookAt(-4.3, 2.3, 1);
  }
  marker.children[1].position.y =
    (taken ? 1.35 : 2.22) + 0.09 * sin(seconds * 3);
  marker.children[1].rotation.y = seconds * 2;
}
const rain = new Float32Array(530 * 6);
for (let i = 0; i < rain.length; i += 6) {
  rain[i] = Math.random() * 24 - 12;
  rain[i + 1] = Math.random() * 10;
  rain[i + 2] = Math.random() * 13.5 + 1.5;
  rain[i + 3] = rain[i] + 0.024;
  rain[i + 4] = rain[i + 1] - 0.23;
  rain[i + 5] = rain[i + 2];
}
const drops = new T.BufferGeometry();
drops.setAttribute("position", new T.BufferAttribute(rain, 3));
scene.add(
  new T.LineSegments(
    drops,
    new T.LineBasicMaterial({
      color: 0xbadbee,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  ),
);
function rainfall(dt) {
  for (let i = 1; i < rain.length; i += 6) {
    rain[i] = (rain[i] - dt * 8 + 10) % 10;
    rain[i + 3] = rain[i] - 0.23;
  }
  drops.attributes.position.needsUpdate = true;
}
load(clamp(unlocked | 0, 0, 2));
panel("intro");
let previous = performance.now();
function frame(now) {
  const dt = clamp((now - previous) / 1000, 0, 0.05);
  previous = now;
  seconds += dt;
  if (window.playing) tick(dt);
  rainfall(dt);
  view();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
