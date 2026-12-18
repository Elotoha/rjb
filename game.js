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
    name: "Les quais",
    item: "le badge",
    color: 0x385566,
    box: 0x344c56,
    goal: [-8, -10],
    exit: [8, -13],
    walls: [
      [-6, 8, 7, 3],
      [5, 7, 5, 4],
      [-1, 1, 7, 3],
      [8, -2, 4, 5],
      [-8, -4, 5, 3],
      [0, -8, 8, 3],
    ],
    routes: [
      [-8, 4, 9, 4],
      [-5, -6, 5, -6],
    ],
  },
  {
    name: "Le dépôt",
    item: "la clé USB",
    color: 0x4c4751,
    box: 0x684439,
    goal: [9, 0],
    exit: [-9, -13],
    walls: [
      [-5, 9, 6, 3],
      [6, 9, 7, 3],
      [-1, 4, 4, 4],
      [-8, 1, 4, 7],
      [5, 0, 3, 8],
      [-1, -4, 5, 3],
      [7, -9, 6, 3],
      [-6, -9, 7, 3],
    ],
    routes: [
      [-10, 6, 2, 6],
      [9, 6, 9, -6],
      [-8, -6, 8, -6],
    ],
  },
  {
    name: "Station Nord",
    item: "les archives",
    color: 0x304853,
    box: 0x3f554d,
    goal: [-9, -12],
    exit: [10, 10],
    walls: [
      [-7, 8, 6, 3],
      [4, 9, 3, 7],
      [-2, 3, 6, 3],
      [9, 3, 4, 4],
      [-9, -1, 3, 8],
      [2, -3, 8, 3],
      [-4, -8, 4, 5],
      [8, -10, 5, 3],
    ],
    routes: [
      [-10, 5, 2, 5],
      [6, 7, 6, -1],
      [-6, -1, -6, -5],
      [-1, -12, 4, -12],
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
  const cloth = guard ? 0x5d5547 : 0x364853,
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
  scene.fog = new T.FogExp2(mission.color, 0.047);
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
    ...mission.walls,
    [-12.5, 0, 1, 32],
    [12.5, 0, 1, 32],
    [0, -15.5, 24, 1],
    [0, 15.5, 24, 1],
  ];
  for (const [x, z, w, d] of obstacles) {
    const outer = w > 15 || d > 15;
    const h = outer ? 4.7 : 2.9;
    box(x, h / 2, z, w, h, d, outer ? 0x414951 : mission.box);
    box(x, h, z, w + 0.14, 0.12, d + 0.14, 0x222d32);
    if (outer) continue;
    glow(stage, x, 0.012, z, w * 2.2, d * 2.2, 0, 0.97, true);
    for (const s of [-1, 1]) {
      for (let a = 0.16; a < w; a += 0.39)
        box(
          x - w / 2 + a,
          h / 2,
          z + (s * d) / 2,
          0.095,
          h - 0.18,
          0.1,
          0x293239,
        );
      for (let a = 0.16; a < d; a += 0.39)
        box(
          x + (s * w) / 2,
          h / 2,
          z - d / 2 + a,
          0.1,
          h - 0.18,
          0.095,
          0x293239,
        );
      box(x, 0.12, z + (s * d) / 2, w, 0.17, 0.15, 0x191f24);
      box(x + s * (w / 2 - 0.16), h / 2, z + d / 2, 0.146, h, 0.16, 0x7d847f);
      box(x + s * (w / 2 - 0.16), 2.52, z + d / 2, 0.154, 0.22, 0.17, 0xf4af4a);
    }
    if (z > 0 || d > 4) {
      const lampX = x + (x < 0 ? 1 : -1) * (w / 2 - 0.65);
      box(lampX, 3.28, z + d / 2, 0.095, 0.85, 0.095, 0x171f20);
      box(lampX, 3.72, z + d / 2, 0.91, 0.24, 0.28, 0x111618);
      const light = x < 0 ? 0xffbe6e : 0x9cdfff;
      const strip = new T.Mesh(cube, new T.MeshBasicMaterial({ color: light }));
      strip.position.set(lampX, 3.72, z + d / 2 + 0.15);
      strip.scale.set(0.77, 0.12, 0.04);
      stage.add(strip);
      glow(stage, lampX, 3.72, z + d / 2 + 0.19, 3.6, 2.1, light, 0.8);
      glow(stage, lampX, 0.028, z + d / 2 + 1.6, 3, 7, light, 0.24, true);
    }
    box(x - w / 2 + 0.63, 1.94, z + d / 2, 0.51, 0.31, 0.16, 0xdac6a0);
  }
  for (const s of [-1, 1]) {
    for (let j = -14; j <= 14; j += 2)
      box(s * 3, 0.009, j, 0.1, 0.012, 1.3, 0xa48a58);
    for (let j = -12; j <= 12; j += 8) {
      box(s * 11.88, 2.4, j, 0.3, 4.8, 0.22, 0x232e36);
      box(s * 11.65, 4.25, j, 0.72, 0.2, 1.2, 0xffdf9f);
      glow(stage, s * 11.24, 4.14, j, 4, 3, 0xffaa52, 0.88);
      glow(stage, s * 10, 0.02, j, 6, 9, 0xffad5a, 0.42, true);
    }
    for (let j = -26; j < 27; j += 6) {
      const h = 7 + Math.random() * 15;
      box(j, h / 2, s * 25, 5.9, h, 7, 0x151f26);
      box(s * 20, h / 2, j, 6, h, 5.9, 0x172129);
      for (let y = 6; y < h; y += 2)
        for (let k = -2; k < 3; k++) {
          if (Math.random() < 0.5)
            box(j + k, y, s * 21.48, 0.66, 0.8, 0.1, 0xd6ac77);
          if (Math.random() < 0.5)
            box(s * 16.98, y, j + k, 0.1, 0.7, 0.6, 0x91b5c8);
        }
    }
  }
  for (let i = -11; i < 12; i += 2) {
    box(i, 4.9, -15, 0.08, 1, 0.08, 0x151c21);
    box(i, 4.9, 15, 0.08, 1, 0.08, 0x151c21);
  }
  for (let i = 0; i < 3; i++)
    box(0, 4.8 + i * 0.25, -15, 24, 0.03, 0.03, 0x11151c);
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
  unlocked = Number(localStorage.veille) || 0;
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
function target() {
  if (marker) {
    stage.remove(marker);
    marker.traverse((m) => m.material?.dispose());
  }
  marker = group(stage);
  const [x, z] = taken ? mission.exit : mission.goal,
    c = taken ? 0x76ffbb : 0xffcb61;
  marker.position.set(x, 0, z);
  glow(marker, 0, 0.03, 0, 3.8, 3.8, c, 0.86, true);
  glow(marker, 0, 1.3, 0, 2, 4, c, 0.6);
  const beacon = new T.Mesh(cube, new T.MeshBasicMaterial({ color: c }));
  beacon.scale.set(0.36, 0.36, 0.36);
  beacon.rotation.z = pi / 4;
  marker.add(beacon);
}
function load(n) {
  index = n;
  mission = missions[n];
  build();
  marker = null;
  taken = false;
  target();
  yaw = 0;
  pitch = 0.29;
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
      "Récupère " +
        mission.item +
        " en jaune, puis rejoins la sortie verte.<br>Évite les faisceaux. Accroupi, tu es moins visible.",
      "INFILTRER　›",
    ],
    pause: [
      "PAUSE",
      "Stick gauche pour avancer, stick droit pour regarder.<br>Les conteneurs bloquent la vue des gardes.",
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
        : "Objet récupéré. Prochaine zone · " + missions[index + 1]?.name,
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
        attr.setXYZ(j, x, 0.045, z);
        attr.setXYZ(j + 1, px, 0.045, pz);
        attr.setXYZ(j + 2, x + dx * r, 0.045, z + dz * r);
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
  pitch = clamp(pitch + look.y * dt, 0.09, 0.69);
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
  const dist = pos.distanceTo(marker.position);
  $("objective").textContent =
    (taken ? "Rejoins la sortie" : "Récupère " + mission.item) +
    " · " +
    Math.ceil(dist) +
    " m";
  if (dist < 1.18) {
    if (!taken) {
      taken = true;
      target();
      tone(790, 0.45);
    } else {
      tone(990, 0.7);
      unlocked = Math.max(unlocked, Math.min(2, index + 1));
      try {
        localStorage.veille = unlocked;
      } catch {}
      panel("win");
    }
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
  const intro = mode === "intro",
    dx = -sin(yaw),
    dz = cos(yaw);
  const distance = ray(pos.x, pos.z, dx, dz, 4.1, 0.15);
  const head = low ? 1.08 : 1.56;
  camera.position.set(
    pos.x + dx * distance,
    head + distance * Math.tan(pitch),
    pos.z + dz * distance,
  );
  camera.rotation.order = "YXZ";
  camera.rotation.set(-pitch, -yaw, 0);
  player.root.visible = distance > 1;
  if (intro) {
    camera.position.set(-2.2, 1.65, 14.8);
    camera.lookAt(-0.52, 1.54, 10);
    player.root.visible = true;
  }
  marker.children[2].position.y = 1.6 + 0.15 * sin(seconds * 3);
  marker.children[2].rotation.y = seconds * 2;
}
const rain = new Float32Array(530 * 6);
for (let i = 0; i < rain.length; i += 6) {
  rain[i] = Math.random() * 24 - 12;
  rain[i + 1] = Math.random() * 10;
  rain[i + 2] = Math.random() * 30 - 15;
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
