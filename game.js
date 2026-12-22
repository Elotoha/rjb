import { bakeLights } from "./lighting.js";
import { instanceStatic } from "./instances.js";
import { visibility, collectCells, wall as screenWall } from "./visibility.js";
const culling = visibility();
let outdoorCells = [];
import { darkness } from "./darkness.js";
import { towers, towerZ, shell } from "./towers.js";
import { vision, torchColor } from "./awareness.js";
import { hamlets, building, litStreet } from "./village.js";
import {
  streetDetails,
  masonry,
  shutterPaint,
  bunkerDetails,
} from "./scenery.js";
import { streets } from "./streets.js";
const fans = vision();
let updateStreet,
  expanded = false;
import { tracker } from "./tracker.js";
import { artwork } from "./inventory-art.js";
import {
  inReach,
  interact,
  sectors,
  addVillage,
  addKnives,
  restoreCases,
  knife,
  scanner,
  knifeTarget,
  centers,
  lowSpace,
  sizeOf,
  tinyDuration,
  transitionTime,
  lockedTransfer,
  stairPitch,
  landingZ,
  locked,
  species,
  kg,
  masses,
  magMass,
  slots,
  capacity,
  reserve,
  maxKg,
  atAnnex,
  world,
  join,
  step as simulate,
  ray as trace,
  sightStart,
  guns,
  context,
  exits,
  gates,
  rooms,
  walls,
  annex,
  plaza,
  cache,
} from "./sim.js";
import { surface, shaft, atmosphere, garden } from "./atmosphere.js";
import { sound } from "./sound/audio.js";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

let measuredFrames = 0,
  measuredTime = 0,
  lastFrameRate = "";
const $ = (id) => document.getElementById(id);
const prefs = {
  sensitivity: 100,
  precision: 85,
  difficulty: 1,
  graphics: -1,
  cones: 1,
  mapCones: 1,
  haptic: true,
  eco: false,
  sprint: true,
  invert: false,
};
try {
  Object.assign(prefs, JSON.parse(localStorage.veillePrefs || "{}"));
} catch {}
$("prefs").onclick = () => {
  for (const [id, v] of Object.entries(prefs))
    $(id)[typeof v === "boolean" ? "checked" : "value"] = v;
  const reading = $("reading");
  reading.textContent =
    mode === "pause" && lastFrameRate
      ? lastFrameRate
      : "Auto vise 60 i/s · Économie batterie vise 30 i/s";
  $("options").hidden = false;
};
$("savePrefs").onclick = () => {
  for (const [id, v] of Object.entries(prefs))
    prefs[id] = typeof v === "boolean" ? $(id).checked : Number($(id).value);
  try {
    localStorage.veillePrefs = JSON.stringify(prefs);
  } catch {}
  $("options").hidden = true;
  if (mode === "intro" && prefs.difficulty !== state.difficulty) load(index);
  if (mode === "pause") panel("pause");
};
let pingAt = 0,
  pingMs = 0;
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
  camera = new T.PerspectiveCamera(64, 2, 0.008, 95);
let resolution = 1;
function resize(scale = resolution) {
  resolution = scale;
  const ratio = Math.min(
    devicePixelRatio,
    1320 / innerWidth,
    768 / innerHeight,
  );
  renderer.setDrawingBufferSize(
    innerWidth,
    innerHeight,
    Math.min(devicePixelRatio, resolution * ratio),
  );
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
onresize = () => resize();
resize();
const moon = new T.DirectionalLight(0xbde5ff, 2.1);
moon.position.set(6, 10, -8);
scene.add(moon, new T.HemisphereLight(0xb8deff, 0x646e81, 1.35));
const weather = atmosphere(scene, renderer, moon, resize);
const missions = [
  {
    name: "Villa des Pins",
    color: 0x385566,
    box: 0x826957,
    entry: 0,
    side: -9,
    cross: [-6, 0, 6],
    hedges: [
      [-5, 6, 6, 1],
      [5, 6, 6, 1],
      [-4, 10, 4, 1],
      [6, 10, 4, 1],
    ],
  },
  {
    name: "Domaine du Lac",
    color: 0x304366,
    box: 0x847779,
    entry: 6,
    side: 9,
    cross: [-6, 6],
    hedges: [
      [-6, 5, 5, 1],
      [1, 5, 5, 1],
      [-3, 9, 7, 1],
      [8.6, 9, 2, 1],
    ],
  },
  {
    name: "Résidence des Brumes",
    color: 0x57717a,
    box: 0x496064,
    entry: -6,
    side: 9,
    cross: [0],
    hedges: [
      [-2, 5, 4, 1],
      [6, 5, 6, 1],
      [-8.5, 9, 2, 1],
      [0, 9, 8, 1],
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
const blocks = texture(512, masonry);
blocks.wrapS = blocks.wrapT = T.RepeatWrapping;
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
floor.receiveShadow = true;
const dome = new T.SphereGeometry(0.5, 12, 9);
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 20);
const padded = new T.CapsuleGeometry(0.5, 0.52, 4, 10).scale(1, 1 / 1.52, 1);
// Regrouper les surfaces rigides en conservant les articulations animées.
const combinedMaterial = new T.MeshLambertMaterial({ vertexColors: true });
import {
  gloves,
  receiver,
  tailoredSuit,
  fabric,
  fieldKit,
  armouredLimbs,
  scales,
  muzzle,
  panel as bevel,
  near,
} from "./models.js";
import { batchRigid as mergeStatic, rig } from "./detail.js";
const batchRigid = (node) => mergeStatic(node, combinedMaterial);
const fatigues = new T.MeshLambertMaterial({
  vertexColors: true,
  map: texture(256, fabric),
});
const monsterHide = new T.MeshLambertMaterial({
  vertexColors: true,
  map: texture(256, (ctx, n) => fabric(ctx, n, true)),
});
const torchLens = new T.MeshBasicMaterial({ color: torchColor });
// A shared translucent shaft. Fade along its length and soften the silhouette.
const beamShape = new T.CylinderGeometry(0.047, 0.79, 1, 24, 6, true).translate(
  0,
  -0.5,
  0,
);
const beamMist = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  uniforms: { tint: { value: new T.Color(torchColor) } },
  vertexShader: `
    varying float density;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      float facing=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));
      density=uv.y*uv.y*(.025+.15*facing);
      gl_Position=projectionMatrix*v;
    }`,
  fragmentShader: `
    varying float density;
    uniform vec3 tint;
    void main(){
      gl_FragColor=vec4(tint,density);
      #include <colorspace_fragment>
    }`,
});
beamMist.forceSinglePass = true;
function aimLamp(limb, b, p, scale, duck) {
  const { arm, elbow, mist, flare } = limb;
  arm.rotation.x = 1.14;
  arm.rotation.z = 0;
  elbow.rotation.x = 0.16 - 0.14 * duck;
  const x = sin(b.a),
    z = -cos(b.a),
    dx = p.x - b.x,
    dz = p.z - b.z;
  const d = Math.hypot(dx, dz);
  // Shorten the shaft before solid surfaces. The far end fades into the floor fan.
  const length = clamp(
    trace(state, b, x, z, 5.6, 0, false, {
      eye: (b.y || 0) + 1.2 * scale,
      slope: -0.28,
    }) /
      scale -
      0.81,
    0,
    4.7 - duck * 1.5,
  );
  const radius = clamp(length / 4.7, 0.12, 1);
  mist.scale.set(radius, length, radius);
  mist.visible = length > 0.05;
  const alignment = (dx * x + dz * z) / Math.max(0.001, d);
  const clear =
    alignment > 0.88 &&
    length > 0.05 &&
    d < 14 &&
    !p.trip &&
    sightStart(b, p, dx, dz) < 1 &&
    trace(state, b, dx, dz, 1) >= 1;
  const power = clear
    ? clamp((alignment - 0.88) / 0.12, 0, 1) ** 3 * clamp((14 - d) / 6, 0, 1)
    : 0;
  flare.visible = power > 0.005;
  flare.material.opacity = power * 1.18;
  flare.scale.setScalar(1.1 + power * 2.7);
}
function agent(
  batchRigid,
  parent,
  guard = false,
  playerColor = null,
  elite = false,
  loadout = 1,
) {
  const player = playerColor !== null;
  const trim = player ? playerColor : elite ? 0xd28346 : 0xb29969;
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 1.66, 0);
  const cloth = player
      ? 0x243d57
      : guard
        ? elite
          ? 0x494741
          : 0x505c52
        : 0x442d36,
    dark = 0x19232b,
    skin = 0xc08463;
  part(body, 0, 1.18, 0, 0.47, 0.74, 0.305, cloth, padded);
  part(body, 0, 1.385, 0, 0.51, 0.345, 0.33, cloth, padded);
  part(body, 0, 1.53, 0, 0.155, 0.14, 0.16, skin, dome);
  part(head, 0, 0, -0.015, 0.29, 0.357, 0.313, guard ? dark : skin, dome);
  part(
    head,
    0,
    0.095,
    0.006,
    0.31,
    0.234,
    0.326,
    guard ? cloth : 0x33231f,
    dome,
  );
  part(head, 0, -0.025, -0.155, 0.054, 0.084, 0.063, skin, dome);
  part(head, 0, -0.091, -0.15, 0.082, 0.009, 0.013, 0x743c30);
  part(body, 0, 0.917, 0, 0.466, 0.115, 0.359, dark, padded);
  part(body, 0, 0.926, -0.183, 0.095, 0.064, 0.021, 0xb69b69);
  if (player) {
    // Navy field jacket, hood, neck gaiter and the player's coloured harness.
    part(head, 0, 0.048, 0.045, 0.36, 0.418, 0.342, cloth, padded);
    part(head, 0, 0.036, -0.149, 0.312, 0.105, 0.093, 0x16353f, padded);
    part(head, 0, 0.049, -0.194, 0.24, 0.023, 0.013, 0x66afbe);
    part(head, 0, -0.077, -0.13, 0.263, 0.147, 0.152, 0x161e29, padded);
    part(body, 0, 1.486, 0.084, 0.53, 0.19, 0.42, 0x304f6b, padded);
    part(body, 0, 1.24, 0.185, 0.36, 0.46, 0.17, 0x152939, padded);
    for (const z of [-0.169, 0.272]) {
      part(body, 0, 1.27, z, 0.072, 0.51, 0.025, trim).rotation.z = -0.66;
      part(body, 0, 1.31, z, 0.29, 0.034, 0.024, trim);
    }
  } else if (guard) {
    fieldKit(part, body, head, loadout === 3, cloth, trim);
    part(head, 0, 0.11, 0, 0.362, 0.258, 0.374, cloth, padded);
    part(head, 0, 0.107, -0.193, 0.134, 0.078, 0.052, 0x111921);
    for (const s of [-1, 1]) {
      part(head, s * 0.169, 0.006, 0.02, 0.062, 0.157, 0.128, 0x353834, padded);
      part(
        head,
        s * 0.075,
        0.02,
        -0.179,
        0.122,
        0.061,
        0.033,
        0x59402a,
        padded,
      );
      part(head, s * 0.074, 0.029, -0.196, 0.092, 0.008, 0.009, 0xe39c4d);
      part(
        body,
        s * 0.176,
        1.398,
        -0.153,
        0.069,
        0.29,
        0.067,
        cloth,
      ).rotation.z = s * 0.16;
      part(body, s * 0.226, 1.03, 0, 0.095, 0.154, 0.166, cloth, padded);
    }
    for (let i = 0; i < 4; i++)
      part(head, 0, -0.038 - i * 0.018, -0.192, 0.128, 0.009, 0.014, 0x495353);
    part(head, 0, 0.058, -0.079, 0.346, 0.042, 0.32, dark);
    part(head, 0, 0.026, -0.156, 0.26, 0.079, 0.04, 0x39251a);
    part(head, 0, -0.065, -0.124, 0.246, 0.136, 0.134, dark, padded);
    part(body, 0, 1.25, 0, 0.51, 0.472, 0.39, dark, padded);
    part(body, 0, 1.342, -0.192, 0.18, 0.043, 0.018, 0xd39851);
    part(body, 0, 1.22, 0.203, 0.388, 0.47, 0.178, cloth, padded);
    part(body, -0.14, 1.55, 0.18, 0.016, 0.34, 0.018, dark);
    for (let i = -1; i <= 1; i++)
      part(body, i * 0.124, 1.17, -0.201, 0.11, 0.152, 0.08, 0x394037);
    for (let i = 0; i < 3; i++)
      part(body, 0, 1.205 + i * 0.065, 0.29, 0.31, 0.025, 0.025, dark);
    // Webbing, fasteners and the inset rim of the night visor.
    for (const side of [-1, 1]) {
      part(
        head,
        side * 0.12,
        0.052,
        -0.188,
        0.105,
        0.012,
        0.034,
        0x89958d,
      ).rotation.z = side * 0.16;
      part(head, side * 0.183, 0.08, 0, 0.022, 0.038, 0.045, 0x939780);
      part(body, side * 0.143, 1.228, 0.294, 0.034, 0.41, 0.018, 0x222724);
      part(body, side * 0.143, 1.325, 0.309, 0.047, 0.045, 0.013, 0xaca17b);
      for (const row of [1.035, 1.083, 1.131])
        part(body, side * 0.135, row, -0.243, 0.086, 0.016, 0.012, 0x5e6451);
    }
    glow(head, 0.09, 0.04, -0.2, 0.26, 0.21, 0xff6034, 0.91);
  } else {
    tailoredSuit(part, head, body);
    part(body, 0, 1.373, -0.157, 0.19, 0.28, 0.044, 0xf5ebda);
    part(body, 0, 1.32, -0.187, 0.054, 0.28, 0.02, 0xc38946);
    part(body, -0.145, 1.33, -0.177, 0.074, 0.022, 0.025, 0xf8e4ba);
  }
  if (loadout === 3) {
    part(body, 0, 1.26, 0, 0.62, 0.56, 0.52, 0x263230, padded);
    for (const y of [1.12, 1.26, 1.4])
      part(body, 0, y, -0.254, 0.52, 0.11, 0.08, 0x4c554b);
    part(head, 0, 0.11, 0, 0.442, 0.29, 0.45, 0x222b2c, padded);
    part(head, 0, 0.022, -0.2, 0.36, 0.094, 0.069, 0x7d4725);
    for (const sign of [-1, 1])
      part(body, sign * 0.314, 1.46, 0, 0.247, 0.233, 0.38, 0x414838, padded);
  }
  const limbs = [];
  for (const s of [-1, 1]) {
    part(head, 0.15 * s, 0, 0, 0.055, 0.098, 0.064, guard ? dark : skin, dome);
    part(
      head,
      0.065 * s,
      0.014,
      -0.163,
      0.075,
      0.026,
      0.015,
      guard ? 0xac6840 : 0x241815,
      dome,
    );
    if (!guard)
      part(
        body,
        s * 0.092,
        1.35,
        -0.18,
        0.06,
        0.33,
        0.041,
        0x291e28,
      ).rotation.z = -s * 0.32;
    const leg = group(body, s * 0.116, 0.88, 0),
      shin = group(leg, 0, -0.42, 0);
    const arm = group(body, s * 0.285, 1.423, 0),
      elbow = group(arm, 0, -0.294, 0);
    part(leg, 0, -0.213, 0, 0.213, 0.503, 0.261, cloth, padded);
    part(
      shin,
      0,
      -0.17,
      0.003,
      0.164,
      0.434,
      0.193,
      guard ? dark : cloth,
      padded,
    );
    part(shin, 0, -0.391, -0.048, 0.178, 0.141, 0.32, 0x16191b, padded);
    part(shin, 0, -0.436, -0.046, 0.18, 0.043, 0.296, 0x0d1116);
    if (guard) {
      part(shin, 0, -0.023, -0.081, 0.157, 0.15, 0.105, 0x2a3235, padded);
      part(leg, s * 0.09, -0.176, 0, 0.071, 0.185, 0.191, dark);
      part(arm, s * 0.066, -0.112, 0, 0.036, 0.083, 0.117, trim);
      if (player) {
        part(arm, 0, -0.14, 0, 0.177, 0.065, 0.208, trim, padded);
        part(leg, 0, -0.281, 0, 0.222, 0.036, 0.254, 0x101920);
      } else {
        armouredLimbs(part, s, arm, leg, shin, trim);
        part(arm, 0, -0.067, 0, 0.202, 0.191, 0.239, dark, padded);
        part(arm, s * 0.092, -0.069, 0, 0.019, 0.053, 0.136, trim);
        part(leg, s * 0.118, -0.165, 0, 0.055, 0.139, 0.161, cloth);
      }
    }
    part(arm, 0, -0.133, 0, 0.165, 0.391, 0.196, cloth, padded);
    part(elbow, 0, -0.129, 0, 0.14, 0.331, 0.156, cloth, padded);
    part(elbow, 0, -0.265, 0, 0.137, 0.064, 0.142, dark);
    part(elbow, 0, -0.35, 0, 0.131, 0.178, 0.15, guard ? dark : skin, padded);
    if (guard && s > 0) {
      if (loadout >= 2) {
        part(
          elbow,
          0,
          -0.565,
          -0.084,
          0.119,
          0.45,
          0.144,
          loadout === 3 ? 0x344139 : 0x603e27,
        );
        part(elbow, 0, -0.833, -0.101, 0.075, 0.36, 0.072, 0x181b1e, tube);
        if (loadout === 3)
          part(elbow, 0, -0.559, 0.034, 0.177, 0.193, 0.196, 0x485144);
        else part(elbow, 0, -0.782, -0.025, 0.105, 0.17, 0.078, 0x965c31);
      }
      part(elbow, 0, -0.399, -0.076, 0.084, 0.266, 0.093, 0x13181f);
      part(elbow, 0, -0.381, -0.073, 0.089, 0.215, 0.062, 0x52636c);
    }
    let torch, flare, mist;
    if (guard && !player && s > 0) {
      // The pistol points along the forearm's negative Y axis.
      torch = group(
        elbow,
        0,
        loadout >= 2 ? -0.827 : -0.426,
        loadout >= 2 ? 0.053 : 0.008,
      );
      part(torch, 0, 0, -0.04, 0.068, 0.134, 0.042, 0x15191e);
      part(torch, 0, 0, 0, 0.082, 0.165, 0.082, 0x353c3e, tube);
      part(torch, 0, -0.068, 0, 0.103, 0.057, 0.103, 0x867653, tube);
      batchRigid(torch);
      const lens = part(
        torch,
        0,
        -0.099,
        0,
        0.086,
        0.009,
        0.086,
        0xffffff,
        tube,
      );
      lens.material = torchLens;
      torchLens.userData.beacon = true;
      glow(
        torch,
        0,
        -0.115,
        0,
        0.49,
        0.49,
        torchColor,
        0.98,
      ).material.userData.beacon = true;
      flare = glow(torch, 0, -0.13, 0, 1, 1, torchColor, 1);
      // Glare is a lens effect, gated by line of sight in aimLamp.
      flare.material.userData.beacon = true;
      flare.material.depthTest = false;
      flare.renderOrder = 8;
      mist = new T.Mesh(beamShape, beamMist);
      mist.position.y = -0.105;
      mist.castShadow = false;
      torch.add(mist);
      torch.visible = false;
    }
    limbs.push({ arm, leg, elbow, shin, s, torch, flare, mist });
    for (const node of [arm, leg, elbow, shin]) batchRigid(node);
  }
  batchRigid(body);
  batchRigid(head);
  const contact = glow(root, 0, 0.098, 0, 1.38, 1.04, 0, 0.95, true);
  function pose(phase, motion, aim, look = 0) {
    const cycle = sin(phase);
    body.position.y =
      0.033 * motion * cycle * cycle + 0.005 * sin(seconds * 2.7);
    body.rotation.y = cycle * 0.095 * motion;
    body.rotation.z = 0.024 * motion * cos(phase);
    head.rotation.y = look - body.rotation.y;
    head.rotation.x = 0.034 * sin(phase * 2) * motion;
    for (const { arm, leg, shin, elbow, s } of limbs) {
      const swing = s * cycle * motion,
        lift = Math.max(0, s * cos(phase)) * motion;
      leg.rotation.x = 0.48 * swing + 0.31 * lift;
      shin.rotation.x = -0.71 * lift - 0.063;
      arm.rotation.x = 0.12 - 0.39 * swing + aim * (s > 0 ? 1.27 : 0.66);
      elbow.rotation.x = 0.36 + 0.14 * swing + aim * (s > 0 ? -0.19 : 0.54);
      arm.rotation.z = s * (0.084 - 0.196 * aim);
    }
  }
  return { root, body, head, pose, limbs, contact, phase: 0, speed: 0, aim: 0 };
}
function turnToward(current, goal, dt, speed = 3.3) {
  const diff = Math.atan2(sin(goal - current), cos(goal - current));
  return current + clamp(diff, -dt * speed, dt * speed);
}
function prone(n, amount) {
  const angle = (amount * pi) / 2;
  n.body.rotation.x = -angle;
  n.body.position.z = 0.86 * sin(angle);
  n.body.position.y = 0.235 * sin(angle);
  for (const { arm, elbow, leg, shin, s } of n.limbs) {
    arm.rotation.x = 2.65 * amount;
    arm.rotation.z = s * 0.48 * amount;
    elbow.rotation.x = 1.05 * amount;
    leg.rotation.x = 0.1 * amount;
    shin.rotation.x = -0.25 * amount;
  }
}
function walk(npc, dist, dt, poseNow) {
  const previous = npc.phase;
  npc.phase += (dist * pi) / (npc.vip ? 0.78 : 0.87);
  if (
    Math.floor((previous + pi / 2) / pi) !==
    Math.floor((npc.phase + pi / 2) / pi)
  )
    sound.actorStep(npc);
  npc.speed +=
    (Math.min(1, dist / Math.max(0.001, dt * 1.35)) - npc.speed) *
    (1 - Math.exp(-dt * 13));
  if (poseNow) npc.pose(npc.phase, npc.speed, npc.aim);
}
let stage, mission, index, obstacles;
function build() {
  if (stage) {
    stage.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      o.material?.lightMap?.dispose();
      const map = o.material?.map;
      if (map?.isCanvasTexture && map !== halo) map.dispose();
      if (
        o.geometry &&
        o.geometry !== cube &&
        o.geometry !== plane &&
        o.geometry !== dome &&
        o.geometry !== padded &&
        !o.isSprite
      )
        o.geometry.dispose();
      if (
        o.material &&
        o.material !== combinedMaterial &&
        materials.get(o.material.color?.getHex()) !== o.material
      )
        o.material.dispose();
    });
    scene.remove(stage);
  }
  stage = group(scene);
  culling.surface.length = 0;
  scene.background = new T.Color(mission.color);
  weather.configure(index, mission.color);
  const pieces = [];
  const sodium = new T.PointLight(0xff9f50, 19, 10);
  sodium.position.set(-2.87, 3.54, 6);
  stage.add(sodium);
  const cyan = new T.PointLight(0x9fe0ff, 15, 9);
  cyan.position.set(3.2, 4, 10);
  stage.add(cyan);
  function box(x, y, z, w, h, d, col, stone = false) {
    if (y - h / 2 <= 0.001 && h >= 1.8 && Math.max(w, d) > 1.2)
      culling.surface.push(screenWall(x, z, w, d, y + h / 2));
    const g = cube.clone().scale(w, h, d).translate(x, y, z);
    const c = new T.Color(col),
      colors = [];
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(c.r, c.g, c.b);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute(
      "stonework",
      new T.Uint8BufferAttribute(
        new Uint8Array(g.attributes.position.count).fill(stone ? 1 : 0),
        1,
      ),
    );
    pieces.push(g);
  }
  obstacles = [...annex, ...hamlets[index].boundary];
  for (const rect of obstacles) {
    if (plaza.includes(rect)) continue;
    const [x, z, w, d] = rect;
    box(x, 1.3, z, w, 2.6, d, 0x263336, true);
    box(x, 2.6, z, w + 0.14, 0.12, d + 0.14, 0x141d23);
  }
  part(stage, 0, -0.08, -35, 24, 0.15, 10, 0x35464e);
  part(stage, 0, 2.77, -35, 15.4, 0.29, 10.45, 0x223342);
  for (const z of [-18, -23, -28, -33, -37]) {
    glow(stage, 0, 0.03, z, 7, 6, 0xffb365, 0.24, true);
    for (const x of [-10, 10]) glow(stage, x, 1.3, z, 2, 2, 0x66ccff, 0.8);
  }
  placard(stage, 0, 2.12, -29.65, "ANNEXE", "#ffd389");
  const shelter = group(stage, cache.x, 0, cache.z);
  part(shelter, 0, 2.66, -0.32, 3.2, 0.18, 2, 0x243b44);
  part(shelter, 0, 1.05, 0.05, 1.83, 0.88, 0.25, 0x192f35);
  part(shelter, 0, 1.05, -0.09, 1.56, 0.68, 0.06, 0x438883);
  part(shelter, 0, 1.2, -0.15, 0.84, 0.16, 0.13, 0x17232c);
  part(shelter, 0.26, 1, -0.15, 0.18, 0.32, 0.13, 0x17232c);
  batchRigid(shelter);
  placard(shelter, 0, 1.96, -0.24, "PLANQUE • PISTOLET", "#85ffe0");
  glow(shelter, 0, 1.56, -0.3, 2, 1.7, 0x49ffce, 0.72);
  stairEntry(stage, landingZ[0], 1);
  portal(stage, 0, -36, "↓ SOUS-SOL B");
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
    box(x, 1.63, z, w, 3.26, d, color, color === mission.box);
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
  box(upperX, 4.96, -5.5, upperW, 3.16, 11, mission.box, true);
  box(upperX, 6.6, -5.5, upperW + 0.9, 0.3, 11.86, 0x1a232b);
  for (let x = upperX - upperW / 2 + 2; x < upperX + upperW / 2 - 1; x += 4)
    windowAt(x, 4.95, 0.07, x < upperX + 1);
  box(entry, 2.89, 1.7, 3.45, 0.14, 1.55, 0x192129);
  lamp(entry, 2.68, 1.48, 0.68, 0.15, 0xffdc98);
  glow(stage, entry, 2.63, 1.57, 3, 2, 0xffba70, 0.92);
  for (let i = 0; i < 12; i++)
    box(entry, 0.012, 1.7 + i * 1.14, 2.36, 0.025, 1.09, 0x606465);
  for (const s of [-1, 1]) {
    const trees = [];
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
        trees.push(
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
          ),
        );
    }
    instanceStatic(stage, trees);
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
  const warm = new T.Color(0xffb976);
  const staticLights = [
    [-5, -8],
    [4, -2],
    [entry, 2],
  ].map(([x, z]) => ({ x, y: 2.6, z, color: warm }));
  // Guérites surélevées et projecteurs du jardin.
  const posts = [];
  for (const x of towers) {
    const z = towerZ;
    posts.push([x, z]);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        box(x + i * 1.1, 2.7, z + j * 0.8, 0.13, 5.4, 0.13, 0x29353a);
        obstacles.push([x + i * 1.1, z + j * 0.8, 0.13, 0.13]);
      }
    for (const [u, y, v, w, h, d, color] of shell)
      box(x + u, y, z + v, w, h, d, color);
    box(x, 3.54, z + 1.12, 2.3, 0.065, 0.09, 0x869395);
    lamp(x, 5.18, z + 1.2, 1.42, 0.09, 0xbdeeff);
    glow(stage, x, 5.15, z + 1.28, 3.5, 2, 0x8dd4ff, 0.7);
    lamp(x, 5.6, z, 0.13, 0.23, 0xff4433);
    glow(stage, x, 5.6, z + 0.05, 1, 1, 0xff3020, 0.7);
  }
  // Salon en cuir, boiseries, dorures, suspensions et bureau.
  for (const x of [-6, 0, 6])
    for (const z of [-8, -2]) {
      const gold = 0xb48c52,
        leather = 0x3c2d2b;
      const u = x + (z === -8 ? 1.93 : -1.93),
        v = z + 2.01;
      obstacles.push([u, v, 1.68, 1.21]);
      if (z === -8 && x === 0) {
        box(u, 0.79, v, 1.74, 0.11, 1.16, 0x86513b);
        for (const s of [-1, 1])
          box(u + s * 0.71, 0.4, v, 0.14, 0.8, 1, leather);
        box(u, 1.19, v, 0.96, 0.58, 0.06, 0x101921);
        lamp(u, 1.2, v + 0.045, 0.85, 0.48, 0x608faa);
        box(u, 0.88, v + 0.37, 0.64, 0.035, 0.23, 0x2d3034);
      } else {
        box(u, 0.23, v, 1.65, 0.32, 1.12, leather);
        box(u, 0.72, v + 0.43, 1.68, 0.78, 0.28, leather);
        for (const s of [-1, 1]) {
          box(u + s * 0.365, 0.48, v - 0.11, 0.69, 0.22, 0.77, 0x885844);
          box(u + s * 0.78, 0.61, v, 0.15, 0.4, 1.08, 0x573b31);
          box(u + s * 0.57, 0.79, v + 0.14, 0.29, 0.39, 0.2, gold);
        }
      }
      for (const s of [-1, 1]) {
        box(x, 2.96, z + s * 2.83, 5.86, 0.05, 0.06, gold);
        box(x + s * 2.83, 2.96, z, 0.06, 0.05, 5.86, gold);
        box(x, 0.071, z + s * 1.35, 3.52, 0.005, 0.028, gold);
      }
      box(x, 2.97, z, 0.04, 0.48, 0.04, gold);
      box(x, 2.74, z, 1.46, 0.05, 0.06, gold);
      for (let i = -2; i <= 2; i++) {
        const y = 2.59 + 0.04 * Math.abs(i);
        box(x + i * 0.33, y, z, 0.12, 0.22, 0.12, 0xffdfa8);
        lamp(x + i * 0.33, y, z + 0.064, 0.11, 0.21, 0xffe6bc);
      }
    }
  for (const s of [-1, 1]) {
    const x = entry + s * 1.48;
    box(x, 1.44, 2.2, 0.27, 2.9, 0.27, 0xd4c19b);
    obstacles.push([x, 2.2, 0.27, 0.27]);
    for (const y of [0.15, 2.73]) box(x, y, 2.2, 0.43, 0.28, 0.43, 0x97805b);
  }
  garden(stage, mission);
  updateStreet = streets({
    index,
    stage,
    plaza,
    screens: culling.surface,
    box,
    part,
    group,
    glow,
    placard,
    texture,
    batchRigid,
  });
  streetDetails({
    stage,
    part,
    group,
    batchRigid,
    town: hamlets[index],
    plaza,
    entry,
    upperX,
    upperW,
  });
  obstacles.push(...hamlets[index].solids);
  // Corniches en pierre, colonnes et garde-corps du balcon.
  for (const s of [-1, 1]) {
    for (const z of [1.18, 1.34]) {
      box(s * 8.75, 1.65, z, 0.39, 3.3, 0.24, 0xb7aa94);
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.42 + i * 0.57;
      box(s * 8.75, y, 1.48, 0.5, 0.13, 0.14, 0x776b59);
    }
  }
  box(upperX, 3.64, -0.02, upperW + 0.12, 0.11, 0.39, 0xad9d80);
  box(upperX, 6.36, -0.05, upperW + 0.08, 0.14, 0.29, 0xb7aa94);
  box(upperX, 3.61, 0.68, 4.14, 0.18, 1.63, 0x4c4946);
  for (let i = -9; i <= 9; i++)
    box(upperX + i * 0.21, 4.12, 1.44, 0.038, 0.96, 0.04, 0x151d27);
  for (const y of [3.83, 4.55]) box(upperX, y, 1.44, 4, 0.058, 0.068, 0x22262a);
  for (const x of [-6, 0, 6]) {
    if (x === entry) continue;
    for (const sign of [-1, 1]) {
      const u = x + sign * 1.63;
      box(u, 1.64, 1.21, 0.53, 1.96, 0.14, 0x172b32);
      for (let i = 0; i < 12; i++)
        box(u, 0.83 + i * 0.147, 1.3, 0.47, 0.031, 0.067, 0x4a4b41);
    }
  }
  mission.walls = obstacles;
  // Keep the architecture in spatial batches. A single village-sized
  // bounding sphere used to submit every street even from the far north.
  const chunks = new Map(),
    finish = surface(blocks);
  for (const g of pieces) {
    g.computeBoundingBox();
    const center = g.boundingBox.getCenter(new V());
    const key =
      Math.floor((center.x + 12) / 24) + "/" + Math.floor((center.z + 9) / 21);
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push(g);
  }
  for (const list of chunks.values()) {
    const geometry = mergeGeometries(list);
    bakeLights(geometry, staticLights);
    const building = new T.Mesh(geometry, finish);
    building.castShadow = building.receiveShadow = true;
    stage.add(building);
  }
  for (const s of [-1, 1]) {
    shaft(stage, 0xffcb82)(
      new V(entry + s * 0.65, 2.77, 1.9),
      new V(entry + s * 0.86, 0.03, 4.6),
      1.25,
      0.25,
    );
    for (const z of [2.4, 7.5, 12.5]) {
      glow(
        stage,
        entry + s * 1.1,
        0.048,
        z + 0.65,
        0.64,
        2.6,
        0xffb673,
        index === 0 ? 0.34 : 0.12,
        true,
      );
    }
  }
  pieces.forEach((p) => p.dispose());
  outdoorCells = collectCells(stage.children);
}
function ray(x, z, dx, dz, maxD) {
  return trace(state, { x, z, f: self().f }, dx, dz, maxD);
}
const pos = new V();
let yaw,
  pitch,
  low,
  step,
  mode,
  seconds = 0,
  unlocked = 0;
try {
  unlocked = Number(localStorage.villas) || 0;
} catch {}
const move = { x: 0, y: 0 },
  keys = {};
function stick(id, control) {
  const el = $(id),
    knob = el.querySelector("i");
  let pointer = null,
    downAt = 0,
    tapAt = -1000,
    moved = false,
    origin;
  function drag(e) {
    if (pointer !== e.pointerId) return;
    const rect = el.getBoundingClientRect(),
      r = rect.width * 0.31;
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2;
    const len = Math.max(r, Math.hypot(x, y));
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 12)
      moved = true;
    control.x = x / len;
    control.y = y / len;
    knob.style.transform =
      "translate(" + control.x * r + "px," + control.y * r + "px)";
  }
  el.onpointerdown = (e) => {
    if (pointer !== null && el.hasPointerCapture(pointer)) return;
    if (!window.playing || !bag.hidden) return;
    el.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    downAt = e.timeStamp;
    control.run = downAt - tapAt < 330;
    tapAt = -1000;
    moved = false;
    origin = { x: e.clientX, y: e.clientY };

    drag(e);
  };
  el.onpointerup = (e) => {
    if (pointer === e.pointerId && !moved && e.timeStamp - downAt < 230)
      tapAt = e.timeStamp;
    if (pointer === e.pointerId) el.reset();
  };
  el.onpointermove = drag;
  el.reset = () => {
    pointer = null;
    control.run = false;
    control.x = control.y = 0;
    knob.style.transform = "";
  };
  el.onpointercancel = el.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) el.reset();
  };
}
stick("move", move);
const pad = $("look");
let finger,
  damageLabel = "",
  damageTime = 0;
$("hud").onpointerdown = (e) => {
  if (e.clientX < innerWidth * 0.5 || e.target.closest("button")) return;
  if (
    !window.playing ||
    !bag.hidden ||
    (finger && pad.hasPointerCapture(finger.pointerId))
  )
    return;
  pad.setPointerCapture(e.pointerId);
  finger = e;
  pad.classList.add("active");
};
pad.onpointermove = (e) => {
  if (finger?.pointerId !== e.pointerId) return;
  const length = Math.hypot(
    e.clientX - finger.clientX,
    e.clientY - finger.clientY,
  );
  const factor =
    ((prefs.sensitivity / 100) *
      T.MathUtils.lerp(
        (1.97 * prefs.precision) / 100,
        3.16,
        Math.min(1, length / (innerHeight * 0.012)),
      )) /
    innerHeight;
  yaw += (e.clientX - finger.clientX) * factor;
  pitch = clamp(
    pitch +
      (e.clientY - finger.clientY) * factor * (prefs.invert ? -0.68 : 0.68),
    -1.15,
    1.15,
  );
  finger = e;
};
pad.reset = () => {
  finger = null;
  pad.classList.remove("active");
};
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    (e) => {
      if (finger?.pointerId === e.pointerId) pad.reset();
    };
const firing = new Set(),
  fireButtons = [$("fire"), $("fireLeft")];
for (const button of fireButtons) {
  button.onpointerdown = (e) => {
    if (!window.playing || !bag.hidden) return;
    button.setPointerCapture(e.pointerId);
    firing.add(e.pointerId);
    button.classList.add("pressed");
    e.preventDefault();
    act();
  };
  for (const kind of ["pointerup", "pointercancel", "lostpointercapture"])
    button.addEventListener(kind, (e) => {
      firing.delete(e.pointerId);
      if (![...firing].some((id) => button.hasPointerCapture(id)))
        button.classList.remove("pressed");
    });
}
function releaseTriggers() {
  firing.clear();
  for (const button of fireButtons) button.classList.remove("pressed");
}
window.addEventListener("blur", () => {
  $("move").reset();
  pad.reset();
  releaseTriggers();
  for (const k in keys) keys[k] = 0;
  trigger = false;
});
function crouch(value) {
  if (window.playing && low !== value) sound.stance();
  low = value;
  $("sneak").classList.toggle("on", low);
  $("sneak").textContent = low ? "SE LEVER" : "S’ACCROUPIR";
}
$("sneak").onclick = () => crouch(!low);
onkeydown = (e) => {
  if (!window.playing) return;
  if (!bag.hidden) {
    if (e.code === "Escape") closeBag();
    return;
  }
  keys[e.code] = 1;
  if (e.repeat || !window.playing) return;
  if (e.code === "KeyL") dread.lit = !dread.lit;
  if (e.code === "KeyV" && !e.repeat) command("lure");
  if (e.code === "KeyX") command("reduce");
  if (e.code === "KeyF") command("use");
  if (e.code === "KeyR") command("swap");
  if (e.code === "KeyG") command("drop");
  if (e.code === "KeyE") act();
  if (e.code === "ArrowUp" || e.code === "ArrowDown") e.preventDefault();
  if (e.code === "Escape" && !$("mixer").hidden) {
    $("mixer").hidden = true;
    return;
  }
  if (e.code === "Escape") window.pauseMission();
  if (e.code === "KeyC" && window.playing) crouch(!low);
};
onkeyup = (e) => (keys[e.code] = 0);
const underground = new T.Scene();
underground.background = new T.Color(0x04090d);
underground.fog = new T.FogExp2(0x101a22, 0.071);
const torch = new T.PointLight(0xffe6bc, 12, 8);
const ambient = new T.HemisphereLight(0x949eae, 0x293342, 0.64);
underground.add(torch, ambient);
const movers = [];

function placard(parent, x, y, z, label, color, facing = 0) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 100;
  const pen = c.getContext("2d");
  pen.fillStyle = "#061419";
  pen.fillRect(0, 0, 512, 100);
  pen.fillStyle = color;
  pen.textAlign = "center";
  pen.font = "bold 44px sans-serif";
  pen.fillText(label, 256, 66, 470);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const sign = facing
    ? new T.Mesh(
        plane,
        new T.MeshBasicMaterial({
          map,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      )
    : new T.Sprite(new T.SpriteMaterial({ map, sizeAttenuation: true }));
  if (facing < 0) sign.rotation.y = pi;
  sign.scale.set(2.1, 0.41, 1);
  sign.position.set(x, y, z);
  parent.add(sign);
}
function portal(parent, x, z, label) {
  const bright = label.includes("B") ? 0xffab56 : 0x68ffdc;
  part(parent, x, 0.09, z, 1.94, 0.07, 1.92, 0x405261);
  for (const s of [-1, 1]) {
    const m = new T.Mesh(cube, new T.MeshBasicMaterial({ color: bright }));
    m.position.set(x + s * 0.91, 0.15, z);
    m.scale.set(0.05, 0.06, 1.9);
    parent.add(m);
  }
  glow(parent, x, 0.17, z, 3, 3, bright, 0.34, true);
  placard(parent, x, 2.28, z, label, "#b8ffe6");
}
const stairs = new T.Scene();
stairs.background = new T.Color(0x0d1822);
stairs.add(new T.HemisphereLight(0xbde2ff, 0x444444, 1.1));
const stairShell = group(stairs);
for (let i = 0; i < 24; i++) {
  const y = -0.16 * i,
    z = -0.32 * i;
  part(stairShell, 0, y - 0.1, z, 2.52, 0.2, 0.34, 0x455362);
  part(stairShell, 0, y, z - 0.14, 2.52, 0.018, 0.036, 0xe3b87c);
  for (const x of [-1.23, 1.23]) {
    part(stairShell, x, y + 1, z, 0.1, 5, 0.34, 0x26373e);
    part(
      stairShell,
      x * 0.9,
      y + 0.92,
      z,
      0.07,
      0.07,
      0.37,
      0xadc4bc,
    ).rotation.x = -0.464;
    if (i % 4 === 0) {
      part(stairShell, x * 0.9, y + 0.44, z, 0.05, 0.93, 0.05, 0x748589);
      glow(stairs, x * 0.94, y + 0.28, z, 0.7, 0.5, 0x65ffeb, 0.85);
    }
  }
}
// A second camera sees through the threshold with the same perspective.
// Only the visible landing is drawn, at reduced resolution on mobile.
const threshold = new T.WebGLRenderTarget(1, 1);
const sight = new T.PerspectiveCamera(),
  pixels = new T.Vector2();
const endpoints = [];
function aperture(parent, y, z) {
  const mat = new T.ShaderMaterial({
    uniforms: { vista: { value: threshold.texture }, size: { value: pixels } },
    side: T.DoubleSide,
    vertexShader:
      "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform sampler2D vista;
      uniform vec2 size;
      void main(){
       gl_FragColor=texture2D(vista,gl_FragCoord.xy/size);
       #include <colorspace_fragment>
      }`,
  });
  const opening = new T.Mesh(new T.PlaneGeometry(2.36, 2.64), mat);
  opening.position.set(0, y + 1.32, z);
  parent.add(opening);
  return opening;
}
for (const [f, z, y] of [
  [0, 0, 0],
  [1, -7.68, -3.84],
]) {
  endpoints.push({ stair: aperture(stairs, y, z), z, y });
  const lamp = new T.PointLight(0x83ffec, 13, 7);
  lamp.position.set(0, y + 2, z);
  stairs.add(lamp);
}
part(stairShell, 0, 0.93, -3.84, 2.65, 0.18, 8.85, 0x243239).rotation.x =
  -0.464;
batchRigid(stairShell);
function stairEntry(parent, z, side) {
  const end = endpoints[side === 1 ? 0 : 1];
  end.room = aperture(parent, 0, z);
  end.entry = z;
  for (const x of [-1.23, 1.23])
    part(parent, x, 1.32, z, 0.13, 2.64, 0.24, 0x212e36);
  part(parent, 0, 1.32, z - side * 0.16, 2.36, 2.64, 0.06, 0x0b1619);
  part(parent, 0, 2.8, z, 2.6, 0.38, 0.22, 0x122127);
  placard(
    parent,
    0,
    2.76,
    z + side * 0.14,
    side === 1 ? "↓ ESCALIER • A" : "↑ MAISON",
    "#83ffec",
    side,
  );
  glow(parent, 0, 2.54, z + side * 0.12, 2, 0.22, 0x89fffe, 0.7);
}
function landingView(p) {
  const inside = !!p.trip?.stairs;
  const f = inside ? Number(cos(yaw) >= 0) : p.f;
  if (f > 1) return;
  const end = endpoints[f];
  const distance = (camera.position.z - end.entry) * (f ? -1 : 1);
  end.room.visible = distance >= 0;
  if (
    !inside &&
    (distance < 0 || distance > 8 || Math.abs(camera.position.x) > 7)
  ) {
    end.room.visible = false;
    return;
  }
  // The landing behind the player is culled rather than rendering both floors.
  const target = inside ? (f ? underground : scene) : stairs;
  renderer.getDrawingBufferSize(pixels);
  threshold.setSize(Math.ceil(pixels.x * 0.7), Math.ceil(pixels.y * 0.7));
  sight.copy(camera);
  const sign = inside ? 1 : -1;
  sight.position.z += sign * (end.entry - end.z);
  sight.position.y -= sign * end.y;
  for (const e of endpoints) e.stair.visible = e.room.visible = false;
  if (inside) {
    const n = f ? -1 : 1;
    renderer.clippingPlanes = [new T.Plane(new V(0, 0, n), -n * end.entry)];
  }
  renderer.setRenderTarget(threshold);
  renderer.render(target, sight);
  renderer.setRenderTarget(null);
  renderer.clippingPlanes = [];
  if (inside) end.stair.visible = true;
  else end.room.visible = true;
}
const nearby = new Set();
let previousFloor = 0,
  fade = 0,
  progress = 0,
  previousStairs = false;
function cues(p, dt) {
  for (const b of state.bots) {
    const d =
      b.hp && !b.trip && !p.trip && b.f === p.f
        ? Math.hypot(p.x - b.x, p.z - b.z)
        : Infinity;
    if (d > 7.5) nearby.delete(b.id);
    if (
      d <= 6 &&
      !nearby.has(b.id) &&
      window.playing &&
      b.type !== "vip" &&
      sound.ready(b)
    ) {
      nearby.add(b.id);
      if (b.type !== 1 || !b.alert) sound.presence(b);
    }
  }
  const climbing = !!p.trip?.stairs;
  if (p.f !== previousFloor || climbing !== previousStairs) {
    fade = climbing || previousStairs ? 0 : 1;
    progress = p.trip?.progress || 0;
    previousFloor = p.f;
    previousStairs = climbing;
  }
  if (climbing)
    progress += (p.trip.progress - progress) * (1 - Math.exp(-dt * 23));
  const darkness =
    p.trip && !climbing ? Math.min(1, (1.65 - p.trip.left) * 2) : 0;
  $("world").style.opacity = String(1 - Math.max(fade, darkness));
  fade = Math.max(0, fade - dt * 3);
}

const tubes = [];
const localLights = [0, 1, 2].map(() => {
  const l = new T.PointLight(0xffffff, 0, 6.6);
  underground.add(l);
  return l;
});
function bunkerMaterials() {
  const concrete = texture(512, (c, n) => {
    let seed = 543;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = "#808884";
    c.fillRect(0, 0, n, n);
    for (const size of [64, 16, 4, 1]) {
      for (let i = 0; i < n; i += size)
        for (let j = 0; j < n; j += size) {
          c.fillStyle = rand() < 0.5 ? "#000" : "#fff";
          c.globalAlpha = rand() * (size === 1 ? 0.26 : 0.068);
          c.fillRect(i, j, size, size);
        }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 120; i++) {
      const x = rand() * n,
        y = rand() * n;
      const stain = c.createLinearGradient(x, y, x, y + 135);
      stain.addColorStop(0, "#17231742");
      stain.addColorStop(1, "#17231700");
      c.fillStyle = stain;
      c.fillRect(x, y, rand() * 8, 135);
    }
    for (const x of [0, 256]) {
      c.fillStyle = "#253033";
      c.fillRect(x, 0, 3, n);
      c.fillRect(0, x, n, 3);
      c.fillStyle = "#c1caca";
      c.fillRect(x + 3, 0, 1, n);
      c.fillRect(0, x + 3, n, 1);
    }
    for (const x of [19, 237, 275, 493])
      for (const y of [19, 237, 275, 493]) {
        c.fillStyle = "#323c3e";
        c.beginPath();
        c.arc(x, y, 4, 0, pi * 2);
        c.fill();
      }
  });
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping;
  const material = new T.MeshPhongMaterial({
    map: concrete,
    bumpMap: concrete,
    bumpScale: 0.018,
    specular: 0x62787c,
    shininess: 19,
  });
  const pieces = [];
  for (const [x, y, z, w, h, d] of [
    [-2.5, -0.11, -101, 26, 0.22, 191],
    ...rooms.map(([x, z, w, d]) => [x, 1.73, z, w, 3.46, d]),
  ]) {
    const g = new T.BoxGeometry(w, h, d).translate(x, y, z);
    const { position: p, normal, uv } = g.attributes;
    for (let i = 0; i < p.count; i++)
      uv.setXY(
        i,
        (normal.getX(i) ? p.getZ(i) : p.getX(i)) / 2.7,
        (normal.getY(i) ? p.getZ(i) : p.getY(i)) / 2.7,
      );
    pieces.push(g);
  }
  const shell = new T.Mesh(mergeGeometries(pieces), material);
  shell.castShadow = shell.receiveShadow = true;
  underground.add(shell);
  pieces.forEach((g) => g.dispose());
}
function sectorDetails(base) {
  for (const x of [-3, 3]) {
    for (const z of [-27, -35]) {
      for (const side of [-1, 1]) {
        const face = x + side * 0.25;
        part(base, face, 1.66, z, 0.06, 1.38, 3.54, 0x327481);
        for (let i = 0; i < 8; i++) {
          part(
            base,
            face + side * 0.04,
            1.75 + Math.sin(i) * 0.27,
            z + Math.cos(i) * 0.44,
            0.04,
            0.034,
            0.89,
            0xb5e2e5,
          ).rotation.x = i * 0.83;
        }
        for (const y of [0.91, 2.38])
          part(base, face, y, z, 0.22, 0.11, 3.75, 0xa2b4bc);
      }
    }
  }
  for (const x of [-6, 0, 6]) {
    for (const z of [-63.6, -85.6]) {
      part(base, x, 1.48, z, 3.9, 2.94, 0.18, 0x18202b);
      for (let j = 0; j < 15; j++)
        part(
          base,
          x - 1.8 + j * 0.26,
          1.45,
          z + 0.11,
          0.055,
          2.86,
          0.06,
          z === -63.6 ? 0x86909b : 0x59462f,
        );
    }
  }

  for (const side of [-1, 1]) {
    for (const z of [-8, -16]) {
      for (let j = 0; j < 3; j++)
        part(
          base,
          side * (8.4 + j * 0.38),
          2.96,
          z,
          0.26,
          0.26,
          7.8,
          j === 0 ? 0xc46532 : 0x758188,
        );
      for (let i = 0; i < 5; i++)
        part(
          base,
          side * 8.83,
          2.77,
          z + i * 1.5 - 3,
          1.5,
          0.1,
          0.16,
          0x20232b,
        );
    }
    for (const z of [-28, -34, -38]) {
      part(base, side * 9.67, 1, z, 0.52, 1.93, 2.4, 0xd4e8e4);
      part(base, side * 9.36, 1.41, z, 0.13, 0.8, 2.14, 0x184b54);
      glow(underground, side * 9.2, 1.45, z, 1.8, 1, 0x71fffa, 0.8);
      for (let j = 0; j < 7; j++)
        part(
          base,
          side * 9.23,
          1.23,
          z - 0.8 + j * 0.25,
          0.09,
          0.38,
          0.095,
          j % 2 ? 0x77de98 : 0xabe4ff,
        );
    }
    for (const z of [-60, -56, -52, -48]) {
      for (let i = 0; i < 10; i++)
        part(
          base,
          side * 8.12,
          1.56,
          z + i * 0.4 - 1.8,
          0.075,
          3.12,
          0.075,
          0x56595c,
        );
      part(base, side * 9, 0.39, z, 0.91, 0.26, 2, 0x545e52);
      part(base, side * 8.12, 1, z, 0.09, 0.12, 4, 0x737177);
    }
    for (const z of [-79, -73]) {
      part(base, side * 6, 1.5, z, 2, 3, 0.55, 0x353c30);
      for (let j = 0; j < 7; j++)
        part(base, side * 6, 0.3 + j * 0.4, z, 2.1, 0.07, 0.63, 0x68705b);
      glow(underground, side * 6, 2.65, z + 0.36, 1.5, 0.4, 0xff3516, 0.9);
    }
  }
  for (const [i, z] of centers.slice(1).entries()) {
    const color = sectorColors[i];
    const map = texture(256, (ctx) => {
      ctx.fillStyle = "#10191c";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
      ctx.fillRect(0, 0, 256, 20);
      ctx.fillRect(0, 236, 256, 20);
      ctx.textAlign = "center";
      ctx.font = "bold 130px monospace";
      ctx.fillText("−" + (i + 1), 128, 151);
      ctx.font = "bold 31px sans-serif";
      ctx.fillText(sectors[i + 1].toUpperCase(), 128, 211, 236);
    });
    const mat = new T.MeshBasicMaterial({ map });
    for (const side of [-1, 1])
      for (const x of [-9, 9]) {
        const mark = new T.Mesh(plane, mat);
        mark.scale.set(1.48, 1.48, 1);
        mark.position.set(x, 1.76, z + side * 0.22);
        mark.rotation.y = side < 0 ? pi : 0;
        underground.add(mark);
      }
    // Along each partition the plaques face the aisle, clear of the door frame.
    for (const x of [-3, 3])
      for (const side of [-1, 1])
        for (const dz of [-1.25, 1.25]) {
          const mark = new T.Mesh(plane, mat);
          mark.scale.set(1.34, 1.34, 1);
          mark.position.set(x + side * 0.24, 1.8, z + dz);
          mark.rotation.y = (side * pi) / 2;
          underground.add(mark);
        }
  }
  for (const x of [-8, 8]) {
    for (const z of [-94, -102, -106]) {
      for (let j = 0; j < 3; j++)
        part(
          base,
          x + j * 0.24,
          3.01,
          z,
          0.16,
          0.17,
          4.1,
          j === 1 ? 0x9d3e2d : 0x303c43,
        );
      glow(underground, x, 2.85, z, 2, 1.1, 0xff3d24, 0.7);
    }
  }
  for (const z of [-92, -96, -100, -104]) {
    for (let i = 0; i < 8; i++)
      part(base, 0, 0.019, z + i * 0.11, 1.43, 0.026, 0.067, 0x151f26);
  }
  for (const [z, label] of [
    [-107.6, "−5   /   VIVARIUM"],

    [-63, "C   /   DÉTENTION"],
    [-85, "D   /   DIRECTION"],
  ])
    placard(underground, 0, 2.4, z, label, "#ffedbc", 1);
  for (const [x, z, , , end] of exits.slice(8, 10))
    for (const v of [z, end]) {
      part(base, x, 0.025, v, 1.5, 0.04, 1.5, 0x212c31);
      for (let i = 0; i < 8; i++)
        part(base, x, 0.056, v - 0.64 + i * 0.18, 1.3, 0.03, 0.044, 0x647171);
    }
}

const sectorColors = [
  0x39e2cc, 0xffa245, 0x71a4ff, 0xd398ff, 0x9acf53, 0x4abda1, 0x8996a2,
  0xff6532, 0xd1936a,
];
const zoneColor = (z) =>
  sectorColors[
    z < -87
      ? Math.round((-z - 98) / 22) + 4
      : z < -65
        ? 3
        : z < -42
          ? 2
          : z < -23
            ? 1
            : 0
  ];
// Group the static bunker trim by sector and by side of its portal plane.
function sectorBatches(base) {
  const groups = new Map();
  for (const mesh of [...base.children]) {
    const z = mesh.position.z;
    if (mesh.scale.z > 17 || z === -23) continue;
    let sector = 1;
    for (let f = 2; f < centers.length; f++)
      if (Math.abs(centers[f] - z) < Math.abs(centers[sector] - z)) sector = f;
    const key = sector * 2 + Number(z > centers[sector]);
    if (!groups.has(key)) {
      const cell = group(underground);
      cell.userData.sector = sector;
      groups.set(key, cell);
    }
    groups.get(key).add(mesh);
  }
  batchRigid(base);
  for (const cell of groups.values()) batchRigid(cell);
}
function cellar() {
  const base = group(underground);
  bunkerMaterials();
  part(base, -2.5, 3.54, -101, 26, 0.22, 191, 0x232e35);
  for (const [x, z, w, d] of rooms) {
    part(base, x, 0.68, z, w + 0.03, 0.17, d + 0.03, zoneColor(z));
    part(base, x, 0.12, z, w + 0.08, 0.22, d + 0.08, 0x1b262f);
  }
  for (const x of [-6, 0, 6])
    for (const z of [
      -10,
      -18,
      -27,
      -36,
      -48,
      -54,
      -60,
      -70,
      -76,
      -82,
      -91,
      -97,
      -104,
      ...centers.slice(6).flatMap((z) => [z - 6, z, z + 6]),
    ]) {
      const color = zoneColor(z);
      part(base, x, 3.36, z, 2.4, 0.11, 0.44, 0x151c24);
      tubes.push(new V(x, 3.02, z));
      for (const side of [-1, 1]) {
        const tube = new T.Mesh(
          cube,
          new T.MeshBasicMaterial({ color: z < -87 ? 0xff8167 : 0xbfffff }),
        );
        tube.scale.set(2.15, 0.064, 0.065);
        tube.userData.neon = true;
        tube.position.set(x, 3.26, z + side * 0.112);
        underground.add(tube);
      }
      glow(underground, x, 3.22, z, 3, 1, 0x79ecff, 0.7);
      glow(underground, x, 0.024, z, 5, 6, color, 0.23, true);
      for (const s of [-1, 1])
        part(base, x + s * 1.63, 0.022, z, 0.068, 0.025, 7.65, color);
    }
  bunkerDetails({
    part,
    group,
    underground,
    batchRigid,
    centers,
    colors: sectorColors,
  });
  const paint = texture(512, shutterPaint);
  const shutter = mergeGeometries([
    plane.clone().translate(0, 0, 0.125),
    plane.clone().rotateY(pi).translate(0, 0, -0.125),
  ]);
  const steelDoor = new T.MeshPhongMaterial({
    map: paint,
    shininess: 27,
    specular: 0x545e5d,
  });
  for (const [x, z] of gates) {
    const door = group(underground, x, 0, z);
    part(door, 0, 1.87, 0, 4, 2.96, 0.24, 0x263645);
    for (const y of [0.419, 1.19, 2.311, 3.31])
      part(door, 0, y, 0, 4, 0.063, 0.297, 0x566571);
    for (const s of [-1, 1]) {
      part(door, s * 1.911, 1.87, 0, 0.148, 2.96, 0.307, 0x293744);
      part(door, s * 0.064, 1.87, 0, 0.058, 2.96, 0.311, 0x36434b);
    }
    for (const side of [-1, 1]) {
      const bulb = new T.Mesh(
        cube,
        new T.MeshBasicMaterial({ color: 0xff4326 }),
      );
      bulb.scale.set(0.32, 0.08, 0.08);
      bulb.position.set(x + 1.75, 2.44, z + side * 0.21);
      underground.add(bulb);
      glow(
        underground,
        x + 1.75,
        2.44,
        z + side * 0.31,
        1.7,
        1.65,
        0xff3814,
        1.45,
      );
      glow(
        underground,
        x + 1.75,
        0.035,
        z + side * 0.75,
        1.6,
        2.5,
        0xff3519,
        0.5,
        true,
      );
    }
    batchRigid(door);
    door.children[0].castShadow = true;
    const plate = new T.Mesh(shutter, steelDoor);
    plate.position.y = 1.87;
    plate.scale.set(4, 2.96, 1);
    door.add(plate);
    movers.push(door);
    for (const face of [-1, 1])
      placard(
        underground,
        x,
        2.78,
        z + face * 0.34,
        "−" +
          (1 + centers.slice(1).indexOf(z)) +
          "   /   " +
          (z === -98
            ? ["MUE", "NIDS", "VENIN"][(x + 6) / 6]
            : [
                "",
                "PURGE",
                "BLOC",
                "CELLULE",
                "POSTE",
                "NID",
                "ÉCLUSE",
                "ABRI",
                "CŒUR",
                "CRYPTE",
              ][centers.indexOf(z)] +
              " " +
              (2 + x / 6)),
        "#ffde98",
        face,
      );
  }
  for (const [i, x] of [-6, 0, 6].entries()) {
    for (const [z, labels] of [
      [-22.6, ["A1  /  FRET", "A2  /  STOCK", "A3  /  TRANSIT"]],
      [-39.7, ["B1  /  SOINS", "B2  /  ANNEXE", "B3  /  ARSENAL"]],
    ]) {
      placard(
        underground,
        x,
        2.1,
        z,
        labels[i],
        z < -30 ? "#ffcd95" : "#83f3ff",
        1,
      );
      for (const side of [-1, 1]) {
        const u = x + side * 1.52;
        part(base, u, 1.12, z, 0.82, 2.22, 0.33, 0x26343e);
        for (let j = 0; j < 7; j++)
          part(base, u, 1.41 + j * 0.086, z + 0.18, 0.6, 0.038, 0.03, 0x53626b);
        part(base, u, 0.91, z + 0.19, 0.12, 0.19, 0.04, 0xc45c38);
      }
    }
  }
  for (const x of [-8, -4, 4, 8])
    part(base, x, 3.17, -23, 0.21, 0.23, 33, 0x864939);
  // Warning strips, maintenance runs and pressure tanks beside the vivarium.
  for (const x of [-6, 0, 6]) {
    for (const z of [-96.8, -99.2]) {
      for (let j = 0; j < 10; j++)
        part(
          base,
          x - 1.6 + j * 0.35,
          0.026,
          z,
          0.17,
          0.026,
          0.55,
          j % 2 ? 0x181d21 : 0xef9436,
        ).rotation.y = -0.52;
    }
    for (const z of [-94, -102]) {
      part(base, x, 3.14, z, 5.75, 0.28, 0.3, 0x293940);
      part(base, x, 2.99, z, 1.84, 0.045, 0.086, 0xd66a48);
    }
  }
  for (const x of [-7.9, 7.9]) {
    part(base, x, 1.52, -105.4, 1.68, 3.04, 1.68, 0x293d3b, tube);
    for (const h of [0.26, 1.64, 2.84])
      part(base, x, h, -105.4, 1.76, 0.11, 1.76, 0xac643e, tube);
    glow(underground, x, 1.8, -104.53, 1.3, 1.7, 0x9acd80, 0.4);
  }
  sectorDetails(base);
  sectorBatches(base);
  for (const [x, z, a, b, end] of exits.filter((_, i) => i < 8 || i >= 10)) {
    if (!a && b === 1) stairEntry(underground, landingZ[1], -1);
    else if (!a) portal(underground, x, z, "↑ SURFACE");
    else {
      portal(underground, x, z, "ASC. → −" + b + " " + "ABCDEFGHI"[b - 1]);
      if (b !== 2 || a !== 9)
        portal(underground, x, end, "ASC. → −" + a + " " + "ABCDEFGHI"[a - 1]);
    }
  }
}
cellar();
const staticCells = underground.children.filter(
  (n) => n.position.z < -5 && !movers.includes(n),
);
const indoorCells = collectCells(
  underground.children.filter((n) => !movers.includes(n)),
);
import { haunt } from "./haunt.js";
const dread = haunt({
  underground,
  scene,
  stairs,
  part,
  group,
  glow,
  placard,
  batchRigid,
  tube,
  cube,
  camera,
  ambient,
  sectorColors,
  texture,
});
// Tapered cross-sections form a continuous spine, hood and wedge-shaped skull.
function serpent(batchRigid) {
  const root = group(underground),
    body = group(root),
    head = group(body, 0, 2.38, -0.16);
  const jaw = group(head, 0, -0.038, -0.12);
  const charcoal = 0x202426,
    iron = 0x424845,
    ivory = 0xcabda0;
  function shell(parent, rings, color) {
    const vertices = [],
      faces = [],
      count = 10;
    for (const [x, y, z, rx, rz] of rings) {
      const start = vertices.length / 3;
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * pi) / count;
        vertices.push(x + rx * sin(a), y, z + rz * cos(a));
        if (start) {
          const u = start + j,
            v = start + ((j + 1) % count);
          faces.push(u - count, v - count, u, u, v - count, v);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      new T.MeshPhongMaterial({
        color,
        flatShading: true,
        side: T.DoubleSide,
        shininess: 16,
        specular: 0x626959,
      }),
    );
    parent.add(mesh);
  }
  const rings = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28,
      y = 2.48 * u,
      x = 0.21 * sin(u * 7.8) * (1 - u),
      z = 0.16 * sin(u * 6) - 0.09 * u;
    const r = 0.31 - 0.13 * u + 0.045 * cos(10 * u);
    const hood = Math.max(0, 1 - Math.abs(u - 0.825) * 5.5);
    const width = r + 0.39 * hood;
    rings.push([x, y, z, width, r]);
    if (i > 1) {
      part(
        body,
        x,
        y,
        z - r + 0.015,
        width * 1.1,
        0.145,
        0.084,
        i % 3 ? 0x403e36 : 0x353933,
        scute,
      ).rotation.x = 0.13;
      for (const side of [-1, 1]) {
        part(
          body,
          x + side * width * 0.695,
          y,
          z - r * 0.65,
          width * 0.76,
          0.158,
          0.115,
          i % 2 ? charcoal : 0x343d3a,
          scute,
        ).rotation.set(0.08, -side * 0.54, side * 0.44);
        if (hood > 0)
          part(
            body,
            x + side * width * 0.96,
            y,
            z,
            0.092,
            0.29,
            0.135,
            iron,
            thorn,
          ).rotation.z = -side * 0.64;
      }
    }
  }
  shell(body, rings, 0x242b2a);
  shell(
    head,
    [
      [0, -0.035, -0.33, 0.31, 0.43],
      [0, 0.083, -0.28, 0.455, 0.56],
      [0, 0.26, -0.19, 0.385, 0.43],
      [0, 0.34, -0.13, 0.14, 0.21],
      [0, 0.35, -0.13, 0.001, 0.001],
    ],
    charcoal,
  );
  shell(
    jaw,
    [
      [0, -0.145, -0.31, 0.02, 0.02],
      [0, -0.087, -0.31, 0.245, 0.35],
      [0, 0.012, -0.31, 0.289, 0.38],
    ],
    0x313635,
  );
  part(jaw, 0, 0.002, -0.31, 0.4, 0.042, 0.56, 0x4b1f26);
  for (const side of [-1, 1]) {
    part(head, side * 0.27, 0.19, -0.559, 0.27, 0.11, 0.26, iron).rotation.z =
      side * 0.37;
    part(
      head,
      side * 0.228,
      0.106,
      -0.698,
      0.093,
      0.041,
      0.046,
      0xba7c34,
    ).rotation.z = side * 0.26;
    part(head, side * 0.228, 0.106, -0.725, 0.013, 0.047, 0.009, 0x080908);
    part(head, side * 0.108, 0.088, -0.819, 0.048, 0.036, 0.027, 0x080908);
    part(
      head,
      side * 0.18,
      -0.147,
      -0.649,
      0.073,
      0.324,
      0.08,
      ivory,
      thorn,
    ).rotation.x = pi - 0.22;
    for (let i = 0; i < 5; i++)
      part(
        jaw,
        side * (0.14 + i * 0.018),
        0.055,
        -0.594 + i * 0.077,
        0.034,
        0.105,
        0.04,
        ivory,
        thorn,
      );
    for (let i = 0; i < 3; i++)
      part(
        head,
        side * (0.376 - i * 0.036),
        0.283,
        -0.23 + i * 0.15,
        0.105,
        0.33,
        0.15,
        iron,
        thorn,
      ).rotation.set(0.65, 0, -side * 0.43);
  }
  batchRigid(body);
  scales(part, head, jaw);
  batchRigid(head);
  batchRigid(jaw);
  glow(root, 0, 0.04, 0, 1.5, 1.3, 0, 0.94, true);
  return {
    root,
    body,
    animate(t, b) {
      const attack = b.chasing
        ? Math.max(0, 1 - Math.hypot(b.x - self().x, b.z - self().z) / 4)
        : 0;
      head.position.z = -0.12 - 0.2 * attack + 0.04 * sin(t * 2);
      head.rotation.y = 0.085 * sin(t * 2.7);
      head.rotation.x = -0.19 - 0.28 * attack;
      jaw.rotation.x = 0.22 + 0.09 * sin(t * 3) + attack * 0.57;
    },
  };
}
const scute = new T.CylinderGeometry(0.27, 0.5, 1, 5);
const thorn = new T.ConeGeometry(0.5, 1, 6);
function monster(type, batchRigid, trained) {
  if (type === 3) return serpent(batchRigid);
  const root = group(underground),
    body = group(root),
    legs = [];
  const skin = [0x39303e, 0x523c30, 0x343338][type];
  const fur = type === 1 ? 0x2d211b : 0x1d1b25;
  const ivory = 0xcabda6;
  const jaw = group(body),
    tail = group(body);
  function tuft(parent, x, y, z, width, height, lean, tilt, color = fur) {
    part(
      parent,
      x,
      y,
      z,
      width,
      height,
      width * 0.8,
      color,
      thorn,
    ).rotation.set(lean, 0, tilt);
  }
  const head = (y, z, r) => {
    part(body, 0, y, z, r, 0.89 * r, r, skin, dome);
    for (const s of [-1, 1]) {
      part(
        body,
        s * r * 0.208,
        y + r * 0.069,
        z - r * 0.479,
        0.009,
        0.021,
        0.009,
        0x150a07,
      );
      for (let j = 0; j < 4; j++)
        tuft(
          body,
          s * r * (0.32 + 0.045 * j),
          y + r * (0.26 - 0.056 * j),
          z + r * 0.18,
          r * 0.11,
          r * 0.42,
          0.63,
          -s * 0.44,
          j % 2 ? skin : fur,
        );
      tuft(
        body,
        s * r * 0.31,
        y + r * 0.48,
        z,
        r * 0.38,
        r * 0.74,
        0.17,
        -s * 0.29,
      );
      tuft(
        body,
        s * r * 0.31,
        y + r * 0.49,
        z - r * 0.09,
        r * 0.19,
        r * 0.5,
        0.08,
        -s * 0.29,
        0x774944,
      );
      part(
        body,
        s * r * 0.215,
        y + r * 0.17,
        z - r * 0.41,
        r * 0.45,
        r * 0.16,
        r * 0.22,
        fur,
        scute,
      ).rotation.z = s * 0.32;
      part(
        body,
        s * r * 0.208,
        y + r * 0.069,
        z - r * 0.457,
        0.049,
        0.022,
        0.03,
        0xffb860,
        dome,
      );
      glow(
        body,
        s * r * 0.208,
        y + r * 0.069,
        z - r * 0.48,
        0.105,
        0.07,
        0xff5322,
        0.82,
      );
      for (let j = 0; j < 3; j++)
        tuft(
          body,
          s * (0.42 + 0.04 * j) * r,
          y + (0.1 - 0.17 * j) * r,
          z,
          r * 0.24,
          r * 0.54,
          2.38,
          -s * 0.5,
          skin,
        );
    }
    const length = r * (type === 0 ? 0.37 : 0.79);
    muzzle(part, body, jaw, y, z, r, length, type === 0);
    jaw.position.set(0, y - r * 0.22, z - r * 0.34);
    part(
      body,
      0,
      y - r * 0.118,
      z - r * 0.59,
      r * 0.53,
      r * 0.32,
      length,
      skin,
      padded,
    );
    part(
      body,
      0,
      y - r * 0.088,
      z - r * 0.585 - length * 0.44,
      r * 0.38,
      r * 0.18,
      r * 0.19,
      0x15141a,
      scute,
    );
    part(
      jaw,
      0,
      -r * 0.11,
      -length * 0.38,
      r * 0.46,
      r * 0.16,
      length,
      fur,
      padded,
    );
    part(
      jaw,
      0,
      -r * 0.044,
      -length * 0.43,
      r * 0.31,
      0.023,
      length * 0.79,
      0x802d39,
    );
    for (const side of [-1, 1]) {
      tuft(
        body,
        side * r * 0.159,
        y - r * 0.32,
        z - r * 0.56 - length * 0.33,
        r * 0.084,
        r * 0.29,
        pi + 0.13,
        side * 0.08,
        ivory,
      );
      for (let j = 0; j < 3; j++)
        tuft(
          jaw,
          side * r * 0.176,
          0,
          -length * (0.35 + 0.19 * j),
          r * 0.054,
          r * 0.14,
          -0.25,
          0,
          ivory,
        );
    }
    batchRigid(jaw);
  };
  if (type === 0) {
    head(1.47, 0, 0.255);
    part(body, 0, 1.34, 0.04, 0.22, 0.33, 0.2, fur, padded);
    for (const s of [-1, 1]) {
      const wing = group(body, 0, 1.44, 0);
      const points = [
        [0, 0, 0],
        [0.34, 0.29, -0.06],
        [0.81, 0.15, 0.06],
        [0.6, 0.06, 0.09],
        [0.56, -0.1, 0.16],
        [0.39, -0.035, 0.13],
        [0.31, -0.2, 0.19],
        [0.18, -0.116, 0.13],
        [0.06, -0.22, 0.14],
      ];
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          points.flatMap(([x, y, z]) => [x * s, y, z]),
          3,
        ),
      );
      geo.setIndex([
        0, 1, 8, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6, 1, 6, 7, 1, 7, 8,
      ]);
      geo.computeVertexNormals();
      wing.add(
        new T.Mesh(
          geo,
          new T.MeshPhongMaterial({
            color: 0x512d40,
            flatShading: true,
            side: T.DoubleSide,
          }),
        ),
      );
      for (const i of [0, 2, 4, 6, 8]) {
        const end = new V(points[i][0] * s, ...points[i].slice(1)),
          start = new V(0.34 * s, 0.29, -0.06);
        const bone = part(
          wing,
          0,
          0,
          0,
          0.019,
          0.019,
          start.distanceTo(end),
          0x241e29,
        );
        bone.position.copy(start).lerp(end, 0.5);
        bone.lookAt(end);
      }
      const vein = near(part);
      for (const i of [3, 5, 7]) {
        const end = new V(points[i][0] * s, ...points[i].slice(1)),
          start = new V(0.34 * s, 0.29, -0.06).lerp(
            new V(points[i - 1][0] * s, ...points[i - 1].slice(1)),
            0.43,
          );
        const rib = vein(
          wing,
          0,
          0,
          0,
          0.009,
          0.009,
          start.distanceTo(end),
          0x915262,
        );
        rib.position.copy(start).lerp(end, 0.5);
        rib.quaternion.setFromUnitVectors(
          new V(0, 0, 1),
          end.sub(start).normalize(),
        );
      }
      tuft(wing, 0.34 * s, 0.35, -0.06, 0.044, 0.16, -0.4, -s * 0.42, ivory);
      batchRigid(wing);
      legs.push(wing);
    }
  } else {
    const wolf = type === 2;
    part(
      body,
      0,
      wolf ? 1.26 : 0.61,
      0,
      wolf ? 0.85 : 0.5,
      wolf ? 1.32 : 0.55,
      wolf ? 0.62 : 1.04,
      skin,
      padded,
    );
    head(wolf ? 1.98 : 0.88, wolf ? -0.22 : -0.45, wolf ? 0.61 : 0.43);
    if (wolf) {
      part(body, 0, 1.56, 0.035, 1.04, 0.7, 0.69, fur, padded);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          tuft(
            body,
            side * (0.22 + 0.053 * j),
            1.81 - j * 0.046,
            0.06,
            0.178,
            0.58,
            0.46,
            -side * (0.26 + j * 0.12),
            j % 2 ? skin : fur,
          );
          tuft(
            body,
            side * (0.09 + 0.048 * j),
            1.51 - j * 0.035,
            -0.291,
            0.145,
            0.38,
            pi + 0.29,
            side * 0.36,
            0x544849,
          );
        }
        part(
          body,
          side * 0.2,
          1.335,
          -0.325,
          0.311,
          0.176,
          0.092,
          0x554747,
          padded,
        ).rotation.z = side * 0.29;
      }
    } else {
      part(body, 0, 0.725, -0.23, 0.57, 0.53, 0.58, fur, padded);
      if (trained) {
        part(body, 0, 0.73, -0.12, 0.6, 0.54, 0.42, 0x353934, padded);
        for (const side of [-1, 1]) {
          part(body, side * 0.294, 0.8, -0.12, 0.035, 0.15, 0.29, 0xbc9454);
          part(body, side * 0.313, 0.8, -0.12, 0.016, 0.047, 0.22, 0x322d29);
        }
        part(
          body,
          0,
          0.918,
          -0.409,
          0.52,
          0.085,
          0.34,
          0x9b7138,
          padded,
        ).rotation.x = 0.57;
      }
      part(
        body,
        0,
        0.73,
        -0.46,
        0.508,
        0.128,
        0.455,
        0x1a2327,
        tube,
      ).rotation.x = 0.64;
      for (let j = 0; j < 7; j++)
        tuft(
          body,
          0,
          0.894 - j * 0.018,
          -0.22 + j * 0.093,
          0.11,
          0.21,
          0.78,
          0,
        );
      tail.position.set(0, 0.691, 0.416);
      part(tail, 0, 0.11, 0.207, 0.093, 0.535, 0.096, fur, padded).rotation.x =
        1.09;
      tuft(tail, 0, 0.284, 0.53, 0.087, 0.33, 0.92, 0.17, skin);
      batchRigid(tail);
    }
    for (const s of [-1, 1])
      for (const f of [-1, 1]) {
        const arm = wolf && f > 0;
        const leg = group(
          body,
          s * (arm ? 0.45 : 0.19),
          arm ? 1.57 : wolf ? 0.86 : 0.56,
          wolf ? 0 : f * 0.32,
        );
        const length = arm ? 1.05 : wolf ? 0.86 : 0.56;
        part(
          leg,
          0,
          -length * 0.5,
          0,
          wolf ? 0.25 : 0.14,
          length,
          0.19,
          skin,
          padded,
        );
        part(
          leg,
          0,
          -length + 0.068,
          -0.06,
          0.18,
          0.13,
          0.25,
          0x241d21,
          padded,
        );
        part(
          leg,
          0,
          -length * 0.48,
          f * 0.037,
          wolf ? 0.26 : 0.15,
          0.2,
          0.208,
          fur,
          padded,
        );
        if (arm) {
          part(
            leg,
            0,
            -0.8,
            -0.046,
            0.227,
            0.427,
            0.25,
            fur,
            padded,
          ).rotation.x = 0.29;
          for (let j = 0; j < 4; j++)
            tuft(
              leg,
              s * 0.115,
              -0.25 - j * 0.13,
              0.09,
              0.092,
              0.271,
              0.76,
              -s * 0.59,
            );
        }
        for (const j of [-1, 0, 1])
          tuft(
            leg,
            j * 0.058,
            -length + 0.04,
            -0.2,
            0.041,
            arm ? 0.236 : 0.12,
            arm ? 3.81 : -1.64,
            0.11 * j,
            ivory,
          );
        batchRigid(leg);
        legs.push(leg);
      }
  }
  batchRigid(body);
  glow(root, 0, 0.04, 0, 1.7, 1, 0, 0.94, true);
  return {
    root,
    body,
    animate(t, b) {
      jaw.rotation.x = (b.chasing ? 0.48 : 0.18) + 0.115 * sin(t * 6);
      tail.rotation.y = 0.4 * sin(t * 4);
      body.position.y = type === 0 ? 0.34 * sin(t * 5) : 0.035 * sin(t * 5);

      legs.forEach((l, i) => {
        if (type === 0) l.rotation.z = (i ? 1 : -1) * 0.84 * sin(t * 19);
        else l.rotation.x = 0.45 * sin(t * 9) * (i === 0 || i === 3 ? 1 : -1);
      });
    },
  };
}
const styles = [
  ["Onyx", 0x29354a, 0x151d27, 0x526576],
  ["Ivoire", 0x797267, 0x4c3425, 0xe2d6ae],
  ["Carmin", 0x211c28, 0x85353a, 0xb13943],
  ["Forêt", 0x54664a, 0x232e23, 0xb29661],
];
let styleIndex = 0;
try {
  styleIndex = clamp(Number(localStorage.tenue) | 0, 0, styles.length - 1);
} catch {}
const overlay = new T.Scene(),
  eye = new T.PerspectiveCamera(60, 1, 0.01, 4);
overlay.add(new T.HemisphereLight(0xd0eaff, 0x8d99a0, 1.8));
const rim = new T.DirectionalLight(0xffe6c6, 2.4);
rim.position.set(-2, 4, 1);
overlay.add(rim);
const hand = group(overlay);
let flash,
  actionPart,
  magazinePart,
  drawAt = -10;
const gunFinish = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 27,
  specular: 0x41494e,
});
// Subtle longitudinal machining marks, shared by all five first-person models.
const patina = texture(256, (ctx) => {
  ctx.fillStyle = "#ededed";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 4 ? "#30343812" : "#ffffff82";
    ctx.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      2 + Math.random() * 38,
      0.65,
    );
  }
});
gunFinish.map = patina;
function bakeMetal(node) {
  batchRigid(node);
  for (const m of node.children)
    if (m.material === combinedMaterial) m.material = gunFinish;
}

const dial = document.createElement("canvas");
dial.width = dial.height = 256;
const trackerDisplay = tracker(dial),
  dialMap = new T.CanvasTexture(dial);
dialMap.colorSpace = T.SRGBColorSpace;
dialMap.generateMipmaps = false;
dialMap.minFilter = T.LinearFilter;
const dialPlane = new T.PlaneGeometry(0.193, 0.193);
function makeScanner(parent) {
  part(parent, 0, 0.135, 0, 0.244, 0.268, 0.086, 0x293736, padded);
  part(parent, 0, 0.145, 0.041, 0.218, 0.218, 0.018, 0x080f12, bevel);
  for (const x of [-0.118, 0.118]) {
    part(parent, x, 0.14, 0, 0.023, 0.24, 0.093, 0x11181d, padded);
    for (let i = 0; i < 5; i++)
      part(parent, x, 0.058 + i * 0.026, 0, 0.029, 0.012, 0.1, 0x485153);
    for (const y of [0.029, 0.25])
      part(parent, x, y, 0.048, 0.009, 0.009, 0.006, 0xb7b292);
  }
  part(parent, -0.083, 0.295, -0.01, 0.018, 0.075, 0.025, 0x182122, padded);
  part(parent, -0.083, 0.328, -0.01, 0.019, 0.009, 0.027, 0xecac4a);
  for (let i = 0; i < 5; i++)
    part(
      parent,
      0.034 + i * 0.011,
      0.024,
      0.044,
      0.006,
      0.008,
      0.005,
      0x6aecc2,
    );
  for (let i = 0; i < 6; i++)
    part(
      parent,
      -0.081 + i * 0.013,
      0.023,
      0.044,
      0.007,
      0.014,
      0.006,
      0x080c10,
    );
}
const flying = new Map();
function redShell(parent) {
  const unit = group(parent);
  part(unit, 0, 0, 0, 0.108, 0.13, 0.108, 0xe01d1c, tube);
  part(unit, 0, 0.062, 0, 0.108, 0.101, 0.108, 0xff3227, dome);
  for (const y of [-0.066, -0.047, 0.042])
    part(unit, 0, y, 0, 0.114, 0.013, 0.114, y < 0 ? 0x35252a : 0xffbc53, tube);
  part(unit, 0, 0.11, 0, 0.042, 0.013, 0.042, 0x353639, tube);
  part(unit, 0, 0, 0.055, 0.046, 0.041, 0.004, 0xffdb94);
  return unit;
}
function drawFlight(dt) {
  const shells = state.shells || [];
  for (const [id, n] of flying)
    if (!shells.some((g) => g.uid === id)) {
      retireItem(n);
      flying.delete(id);
    }
  for (const g of shells) {
    let n = flying.get(g.uid);
    const parent = deck(g.f);
    if (!n) {
      n = group(parent);
      flying.set(g.uid, n);
      n.unit = redShell(n);
      glow(n, 0, 0, 0, 0.53, 0.53, 0xff180a, 0.95);
      for (let i = 1; i <= 5; i++)
        glow(
          n,
          -g.dx * i * 0.115,
          0,
          -g.dz * i * 0.115,
          0.15,
          0.15,
          0xff6d3d,
          0.65 - i * 0.1,
        );
      n.position.set(g.x, g.y, g.z);
    }
    if (n.parent !== parent) {
      parent.add(n);
      n.position.set(g.x, g.y, g.z);
    }
    n.visible = g.f === self().f || !!self().trip?.stairs;
    n.position.lerp(new V(g.x, g.y, g.z), socket ? Math.min(1, dt * 22) : 1);
    n.unit.rotation.set(g.age * 12, g.age * 4, g.age * 8);
    n.unit.scale.setScalar(1.45 + Math.min(1, g.age));
    for (let i = 1; i <= 5; i++)
      n.children[i + 1].position.y = (-g.vy * i * 0.115) / g.speed;
  }
}
function blast(e) {
  const root = group(deck(e.f), e.x, e.y, e.z);
  const light = glow(root, 0, 0, 0, 5, 5, 0xffe6a3, 2);
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      r = 0.6 + Math.random() * 1.1;
    const puff = glow(root, 0, 0, 0, 1, 1, 0xff8a1b, 1);
    puff.velocity = new V(cos(a) * r, 0.4 + Math.random() * 2, sin(a) * r);
    puff.delay = i * 0.009;
    clouds.push(puff);
  }
  weather.flash(new V(e.x, e.y + 0.25, e.z), 24);
  explosions.push({ root, light, clouds, age: 0, f: e.f });
}
function fadeBlast(e, dt) {
  const t = (e.age += dt);
  e.root.visible = e.f === self().f || !!self().trip?.stairs;
  e.light.material.opacity = Math.max(0, 2.4 - t * 7);
  for (const puff of e.clouds) {
    const u = t - puff.delay;
    puff.visible = u > 0;
    if (!puff.visible) continue;
    const travel = 1 - Math.exp(-4 * u);
    puff.position.copy(puff.velocity).multiplyScalar(travel * 0.77);
    puff.position.y += u * 0.64;
    puff.scale.setScalar(0.28 + travel * 2.65);
    const m = puff.material;
    m.color.setRGB(1, 0.72, 0.24);
    m.color.g *= Math.exp(-u * 5);
    m.color.b *= Math.exp(-u * 8);
    m.opacity = Math.max(0, 1.35 - u * 2.9);
    if (u > 0.39) {
      m.blending = T.NormalBlending;
      m.color.setHex(0x302d2d);
      m.opacity = Math.max(0, Math.min(0.37, (u - 0.39) * 2, (1.5 - u) * 0.48));
    }
  }
  if (t < 1.65) return true;
  retireItem(e.root);
  return false;
}

function dress() {
  hand.traverse((child) => {
    if (child.material?.isMeshBasicMaterial) child.material.dispose();
    if (child.material === gunFinish || child.material === combinedMaterial)
      child.geometry.dispose();
    if (child.isSprite) child.material.dispose();
  });
  hand.clear();
  actionPart = group(hand);
  magazinePart = group(hand);
  const [name, sleeve, glove, metal] = styles[styleIndex];
  $("skin").textContent = "TENUE · " + name.toUpperCase() + " ›";
  const black = 0x141820;
  // Cuff, reinforced seams and slide serrations.
  for (let i = 0; i < 5; i++) {
    part(
      hand,
      0.044,
      -0.12,
      0.128 + i * 0.008,
      0.135,
      0.006,
      0.003,
      i === 2 ? 0xa38c61 : black,
    );
    part(
      hand,
      -0.038,
      0.029,
      -0.016 + i * 0.009,
      0.004,
      0.03,
      0.004,
      0x596573,
    ).rotation.x = 0.26;
  }
  for (let i = 0; i < 4; i++)
    part(
      hand,
      -0.049,
      -0.036 - i * 0.019,
      0.009,
      0.023,
      0.016,
      0.034,
      0x242931,
      padded,
    );

  part(
    hand,
    0.044,
    -0.124,
    0.142,
    0.135,
    0.13,
    0.28,
    sleeve,
    padded,
  ).rotation.set(1.82, 0.38, 0);
  part(hand, 0.019, -0.084, 0.062, 0.131, 0.118, 0.065, black, padded);
  part(hand, 0, -0.055, 0.019, 0.114, 0.132, 0.149, glove, padded);
  for (let i = 0; i < 3; i++)
    part(
      hand,
      -0.023,
      -0.048 - i * 0.021,
      -0.021,
      0.096,
      0.025,
      0.037,
      glove,
      padded,
    );
  part(hand, -0.047, -0.015, 0.002, 0.033, 0.047, 0.107, glove, padded);
  part(hand, 0, -0.036, 0, 0.066, 0.132, 0.078, black).rotation.x = -0.19;
  if (weapon < knife)
    part(hand, 0, 0.014, -0.079, 0.075, 0.049, 0.245, black, bevel);
  const steel = 0x65727b,
    edge = 0x9ca6a6,
    iron = 0x252f35,
    brass = 0xc8994c;
  const barrel = (node, x, y, z, d, l, color) => {
    part(node, x, y, z, d, l, d, color, tube).rotation.x = pi / 2;
  };
  const pin = (x, y, z, r, c) => {
    part(hand, x, y, z, r, 0.008, r, c, tube).rotation.z = pi / 2;
  };
  gloves(part, hand, sleeve, glove);
  const support = weapon >= 2;
  if (weapon === 9) {
    const g = redShell(hand);
    g.position.set(0, 0.062, -0.026);
    g.scale.setScalar(1.23);
  } else if (weapon === scanner) makeScanner(hand);
  else if (weapon === knife) {
    const blade = group(hand, 0, 0.033, 0);
    makeKnife(blade);
    blade.rotation.set(-0.46, 0.36, 0.33);
    bakeMetal(blade);
  } else if (!support) {
    part(actionPart, 0, 0.049, -0.08, 0.073, 0.052, 0.25, metal, bevel);
    part(actionPart, 0, 0.078, -0.084, 0.041, 0.009, 0.222, black);
    part(actionPart, 0, 0.088, -0.181, 0.009, 0.017, 0.013, 0x90ffd6);
    for (const s of [-1, 1]) {
      part(actionPart, s * 0.022, 0.088, 0.027, 0.02, 0.025, 0.027, black);
      part(actionPart, s * 0.022, 0.09, 0.042, 0.008, 0.008, 0.003, 0x95ffda);
      for (let j = 0; j < 7; j++)
        part(
          actionPart,
          s * 0.037,
          0.047,
          0.027 - j * 0.009,
          0.003,
          0.038,
          0.004,
          black,
        );
    }
    for (const side of [-1, 1]) {
      part(
        actionPart,
        side * 0.037,
        0.033,
        -0.131,
        0.004,
        0.012,
        0.097,
        0x29333c,
      );
      part(
        actionPart,
        side * 0.036,
        0.062,
        -0.08,
        0.003,
        0.003,
        0.245,
        0xb0bcc2,
      );
      part(
        actionPart,
        side * 0.035,
        0.001,
        -0.034,
        0.009,
        0.017,
        0.041,
        0x4c535c,
      );
      for (let i = 0; i < 4; i++)
        part(
          actionPart,
          side * 0.038,
          0.047,
          -0.159 - i * 0.009,
          0.004,
          0.018,
          0.004,
          black,
        );
    }

    part(actionPart, 0, 0.05, -0.109, 0.047, 0.061, 0.053, 0x374047);
    for (let i = 0; i < 3; i++)
      part(
        actionPart,
        -0.006,
        -0.047 - 0.021 * i,
        0.061,
        0.089,
        0.009,
        0.036,
        0x101821,
        padded,
      );
    part(actionPart, 0, 0.048, -0.215, 0.055, 0.05, 0.035, black);

    for (let i = 0; i < 8; i++)
      part(
        actionPart,
        -0.026,
        0.075,
        -0.04 - 0.018 * i,
        0.003,
        0.001,
        0.012,
        steel,
      );
    part(actionPart, 0.009, 0.076, -0.086, 0.034, 0.003, 0.054, iron);
    part(actionPart, 0.01, 0.078, -0.087, 0.026, 0.002, 0.044, steel);
    part(actionPart, -0.036, 0.051, -0.096, 0.004, 0.015, 0.037, iron);
    for (const z of [-0.013, -0.064]) pin(-0.038, 0.017, z, 0.009, steel);
    part(magazinePart, 0, -0.099, 0, 0.057, 0.091, 0.068, iron);
    part(magazinePart, 0, -0.15, 0, 0.073, 0.018, 0.081, steel);
  } else {
    // Receiver and a second gloved hand under the fore-end.
    const width = weapon === 2 ? 0.094 : weapon === 3 ? 0.14 : 0.158;
    const base = weapon === 2 ? 0x68422b : weapon === 3 ? 0x4c584a : 0x49525b;
    part(hand, 0, 0.02, -0.116, width, 0.123, 0.36, metal, bevel);
    part(hand, 0, 0.086, -0.116, width * 0.88, 0.013, 0.35, iron);
    part(hand, 0, 0.028, 0.066, width * 0.89, 0.094, 0.024, base, padded);
    for (const side of [-1, 1]) {
      part(hand, side * width * 0.49, 0.067, -0.12, 0.006, 0.006, 0.32, edge);
      for (const z of [0.035, -0.09, -0.25])
        pin(side * width * 0.5, 0.034, z, 0.017, iron);
      for (let j = 0; j < 6; j++)
        part(
          hand,
          side * width * 0.502,
          0.052,
          -0.15 - 0.014 * j,
          0.004,
          0.024,
          0.008,
          black,
        ).rotation.x = 0.22;
    }
    part(
      hand,
      -0.165,
      -0.161,
      -0.208,
      0.125,
      0.51,
      0.134,
      sleeve,
      padded,
    ).rotation.set(1.02, 0, 0.65);
    const grip = weapon === 2 ? actionPart : hand;
    part(grip, -0.06, -0.061, -0.414, 0.133, 0.16, 0.17, glove, padded);
    for (let i = 0; i < 4; i++)
      part(
        grip,
        -0.052,
        -0.017,
        -0.36 - i * 0.034,
        0.105,
        0.093,
        0.037,
        glove,
        padded,
      );
    part(grip, -0.09, 0.009, -0.39, 0.047, 0.054, 0.126, glove, padded);
    if (weapon === 2) {
      barrel(hand, 0, 0.051, -0.576, 0.068, 0.62, iron);
      barrel(hand, 0, -0.021, -0.51, 0.055, 0.48, steel);
      part(hand, 0, 0.087, -0.571, 0.012, 0.008, 0.592, steel);
      part(hand, 0, 0.096, -0.854, 0.012, 0.015, 0.014, 0xff7844);
      part(actionPart, 0, -0.014, -0.431, 0.115, 0.098, 0.25, base, padded);
      for (let i = 0; i < 12; i++)
        barrel(actionPart, 0, -0.012, -0.32 - 0.02 * i, 0.115, 0.012, 0x99572d);
      for (const z of [-0.83, -0.69, -0.27])
        barrel(hand, 0, 0.051, z, 0.075, 0.016, steel);
      part(hand, -0.049, 0.029, -0.129, 0.006, 0.047, 0.115, black);
      barrel(magazinePart, -0.045, 0.032, -0.141, 0.03, 0.074, 0x982e1c);
      barrel(magazinePart, -0.045, 0.032, -0.093, 0.034, 0.022, brass);
    } else {
      for (let i = 0; i < 14; i++)
        part(
          hand,
          0,
          0.099,
          0.042 - i * 0.023,
          0.086,
          0.013,
          0.014,
          i % 4 ? iron : steel,
        );
      for (const x of [-0.041, 0.041])
        part(hand, x, 0.135, -0.12, 0.012, 0.071, 0.036, black);
      part(hand, 0, 0.17, -0.12, 0.091, 0.011, 0.036, iron);
      part(hand, 0, 0.135, -0.104, 0.008, 0.008, 0.009, 0xff7752, dome);
      if (weapon === 3) {
        barrel(hand, 0, 0.037, -0.57, 0.074, 0.61, iron);
        barrel(hand, 0, 0.037, -0.419, 0.121, 0.277, base);
        for (let i = 0; i < 9; i++)
          barrel(hand, 0, 0.037, -0.334 - i * 0.026, 0.126, 0.012, iron);
        barrel(hand, 0, 0.037, -0.825, 0.096, 0.11, black);
        part(hand, 0, 0.093, -0.695, 0.022, 0.091, 0.025, black);
        part(magazinePart, -0.119, -0.078, -0.184, 0.175, 0.184, 0.198, base);
        part(magazinePart, -0.119, 0.012, -0.184, 0.186, 0.024, 0.208, iron);
        for (let i = 0; i < 6; i++) {
          const x = -0.078 - i * 0.023,
            y = 0.033 + 0.041 * sin(i * 0.58);
          barrel(magazinePart, x, y, -0.177, 0.022, 0.104, brass);
          barrel(magazinePart, x, y, -0.138, 0.024, 0.012, 0xe2bb70);
          barrel(magazinePart, x, y, -0.176, 0.025, 0.023, iron);
        }
        part(actionPart, -0.093, 0.036, -0.052, 0.05, 0.024, 0.022, steel);
      } else if (weapon >= 5) {
        const color = weapon === 5 ? 0xc477ff : 0x42ebff;
        const core = new T.MeshBasicMaterial({ color });
        const long = weapon === 6;
        barrel(hand, 0, 0.032, -0.48, 0.118, 0.42, iron);
        for (let i = 0; i < (long ? 6 : 3); i++) {
          const ring = part(
            hand,
            0,
            0.034,
            -0.324 - i * 0.059,
            0.153,
            0.022,
            0.153,
            black,
            tube,
          );
          ring.rotation.x = pi / 2;
          barrel(hand, 0, 0.034, -0.353 - i * 0.059, 0.158, 0.014, steel);
          ring.material = core;
        }
        for (const sign of [-1, 1]) {
          part(
            hand,
            sign * 0.074,
            0.067,
            -0.544,
            0.029,
            0.064,
            long ? 0.61 : 0.37,
            metal,
          );
          part(
            hand,
            sign * 0.074,
            0.103,
            -0.544,
            0.009,
            0.006,
            long ? 0.56 : 0.33,
            steel,
          ).material = core;
        }
        part(magazinePart, -0.093, -0.012, -0.18, 0.075, 0.174, 0.098, iron);
        for (let j = 0; j < 4; j++)
          part(
            magazinePart,
            -0.132,
            0.045 - j * 0.029,
            -0.18,
            0.006,
            0.014,
            0.072,
            black,
          ).material = core;
        glow(hand, 0, 0.04, long ? -0.81 : -0.7, 0.32, 0.32, color, 0.65);
      } else {
        barrel(actionPart, 0, 0.021, -0.515, 0.187, 0.48, iron);
        for (let i = 0; i < 7; i++)
          barrel(actionPart, 0, 0.021, -0.405 - i * 0.04, 0.195, 0.017, base);
        for (const z of [-0.318, -0.702])
          barrel(actionPart, 0, 0.021, z, 0.193, 0.018, 0xd78d2e);
        barrel(actionPart, 0, 0.021, -0.752, 0.204, 0.039, black);
        part(hand, -0.092, 0.05, -0.16, 0.024, 0.057, 0.11, black);
        for (let i = 0; i < 4; i++)
          part(
            hand,
            -0.106,
            0.054,
            -0.127 - i * 0.018,
            0.006,
            0.019,
            0.005,
            brass,
          );
      }
    }
  }
  if (weapon === 0) {
    part(hand, 0, 0.05, -0.36, 0.06, 0.272, 0.06, 0x263039, tube).rotation.x =
      pi / 2;
    for (const z of [-0.24, -0.26, -0.46, -0.48])
      part(hand, 0, 0.05, z, 0.065, 0.01, 0.065, black, tube).rotation.x =
        pi / 2;
  }
  if (weapon < knife) receiver(part, hand, actionPart, weapon, barrel);
  bakeMetal(actionPart);
  bakeMetal(magazinePart);
  bakeMetal(hand);
  if (weapon === scanner) {
    trackerDisplay.reset();
    const screen = new T.Mesh(
      dialPlane,
      new T.MeshBasicMaterial({ map: dialMap, toneMapped: false }),
    );
    screen.position.set(0, 0.145, 0.052);
    hand.add(screen);
  }
  flash = glow(
    hand,
    0,
    0.045,
    -[0.52, 0.265, 0.89, 0.89, 0.81, 0.74, 0.87, 0, 0, 0][
      weapon < 0 ? 1 : weapon
    ],
    0.46,
    0.39,
    0xffba57,
    1,
  );
  flash.visible = false;
}
$("skin").onclick = () => {
  styleIndex = (styleIndex + 1) % styles.length;
  dress();
  try {
    localStorage.tenue = styleIndex;
  } catch {}
};
let pumpTime = -10;
const impactLabels = { head: "TÊTE", helmet: "CASQUE", limb: "EXTRÉMITÉ" };
let hitZone,
  hitTime = 0;
let hp, reload, kick, hurt, hit, eyeY;
let state,
  myId = "local",
  socket = null,
  started = false,
  trigger = false,
  key = "",
  lastSend = 0;
let figures = new Map(),
  loot = new Map(),
  decals = [],
  explosions = [],
  weapon = 1;
const self = () => state.players[myId];
const deck = (f) => (f === -1 ? stairs : f ? underground : stage);
const command = (id) => {
  if (!window.playing) return;
  if (id === "use") {
    const action = $("use").dataset.action || "";
    if (action.startsWith("case")) return openBag(Number(action.slice(4)));
    key = action;
  } else key = id;
};
$("use").onpointerdown = (e) => {
  e.preventDefault();
  command("use");
};
$("use").onclick = (e) => {
  if (!e.detail) command("use");
};
for (const id of ["swap", "drop"]) $(id).onclick = () => command(id);
const magLabel = (k) =>
  (k < 2 ? "Pistolet / Silencieux" : guns[k][0]) + " · " + guns[k][1];
function act() {
  if (window.playing && bag.hidden) trigger = true;
}
const bag = $("inventory");
const caseOf = (v) => v.caseId ?? (v.kind === "armor" ? v.uid : null);
let selectedCase = null;
let dragItem = null,
  bagSignature = "",
  pageGround = 0;
function cancelDrag() {
  dragItem = null;
  $("ghost").hidden = true;
  for (const el of bag.querySelectorAll(".target"))
    el.classList.remove("target");
}
function closeBag() {
  cancelDrag();
  bag.hidden = true;
  selectedCase = null;
}
function bagAction(action) {
  if (lockedTransfer(self(), action)) return;
  if (socket) {
    key = action;
    return;
  }
  interact(state, self(), action);
  renderState(0);
  drawBag();
}
function drawBag() {
  if (bag.hidden) return;
  const p = self();
  if (!p.hp || p.trip) {
    closeBag();
    return;
  }
  if (dragItem && p.tiny && dragItem.from === "ground") cancelDrag();
  if (dragItem) return;
  const held = [],
    ground = [];
  for (const [i, w] of p.inventory.entries()) {
    held.push([
      "gun" + i,
      guns[w.k][0],
      (i ? "Réserve" : "Équipé") +
        (w.k === scanner
          ? " · Fragments · Autonomie illimitée"
          : w.k === knife
            ? " · Dos à moins de 1,55 m"
            : " · " + w.n + "/" + guns[w.k][1]),
    ]);
  }
  for (const k of p.mags)
    held.push([
      "ammo" + k,
      k === 4 ? "Grenades rouges" : k >= 5 ? "Batterie" : "Chargeur",
      k === 4 ? "Par 3 · Main ou lance-grenades" : magLabel(k),
    ]);
  for (let j = 0; j < p.kits; j++) held.push(["kit", "Soin", "Utiliser"]);
  if (p.armor) held.push(["vest", "Armure", "Protection · " + p.armor + "/5"]);
  for (const v of state.items)
    if (
      (selectedCase === null || caseOf(v) === selectedCase) &&
      inReach(state, p, v)
    ) {
      ground.push([
        "take" + v.uid,
        v.gun
          ? guns[v.gun.k][0]
          : {
              ammo:
                v.caliber === 4
                  ? "Grenades rouges"
                  : v.caliber >= 5
                    ? "Batterie"
                    : "Chargeur",
              med: "Soin",
              pack: "Sac perdu",
              card: "Carte magnétique",
              fragment: "Fragment de clé",
              generator: "Générateur",
              armor: "Armure",
            }[v.kind],
        v.gun
          ? (v.gun.k >= knife ? "" : v.gun.n + " tirs · ") +
            masses[v.gun.k] +
            " kg"
          : v.kind === "armor"
            ? "Protection · " + (v.points || 5) + "/5"
            : v.kind === "pack"
              ? v.weapons.length + " arme(s) · " + v.kits + " soin(s)"
              : v.kind === "generator"
                ? "Activer"
                : v.caliber != null
                  ? magLabel(v.caliber)
                  : "Ramasser",
      ]);
    }
  if (selectedCase !== null && !ground.length) return closeBag();
  $("groundName").textContent =
    selectedCase === null ? "AU SOL · 1,5 M" : "CAISSE · " + ground.length;
  const pages = Math.max(1, Math.ceil(ground.length / 12));
  pageGround = Math.min(pageGround, pages - 1);
  const sig = JSON.stringify([
    held,
    ground,
    pageGround,
    state.card,
    state.fragments?.length,
    state.power,
    p.hp,
    p.limit,
    !!p.tiny,
    p.reload > 0,
  ]);
  if (sig === bagSignature) return;
  $("inspect").hidden = true;
  $("itemInfo").textContent = p.tiny
    ? "Taille réduite · Ramassage et dépôt bloqués"
    : "Touche pour examiner · Glisse pour prendre ou déposer";
  bagSignature = sig;
  $("loadLabel").textContent =
    "SUR MOI   " +
    slots(p) +
    "/" +
    capacity +
    "   ·   " +
    kg(p).toFixed(1) +
    "/" +
    maxKg +
    " kg";
  const load = $("loadGauge");
  load.value = kg(p);
  load.style.setProperty(
    "--load",
    kg(p) > maxKg * 0.88
      ? "#ff765c"
      : kg(p) > maxKg * 0.68
        ? "#ffcb68"
        : "#66edcb",
  );
  $("bagInfo").textContent =
    (p.limit || "Temps réel") +
    "   /   Vie " +
    p.hp +
    "/5" +
    (state.power ? "   /   Courant actif" : "") +
    (state.card ? "   /   Carte D" : "") +
    (state.mode === "combat"
      ? ""
      : "   /   Fragments " + (state.fragments?.length ?? 0) + "/4") +
    (p.reload ? "   /   Recharge…" : "");
  $("pageGround").hidden = pages === 1;
  $("pageGround").textContent = pageGround + 1 + "/" + pages + " ›";
  for (const [el, list, empty] of [
    [$("held"), held, "Sac vide"],
    [
      $("ground"),
      ground.slice(pageGround * 12, pageGround * 12 + 12),
      "Aucun objet à portée",
    ],
  ]) {
    el.textContent = "";
    for (const [action, title, subtitle] of list) {
      const button = document.createElement("button");
      button.dataset.action = action;
      const v = action.startsWith("take")
        ? state.items.find((i) => i.uid === Number(action.slice(4)))
        : null;
      const kind =
        v?.kind ??
        (action === "kit"
          ? "med"
          : action === "vest"
            ? "armor"
            : action.startsWith("gun")
              ? "gun"
              : "ammo");
      const k = v
        ? (v.gun?.k ?? v.caliber)
        : kind === "gun"
          ? p.inventory[+action.slice(3)].k
          : Number(action.slice(4));
      const weight =
        kind === "gun"
          ? masses[k]
          : kind === "ammo"
            ? magMass[k]
            : kind === "armor"
              ? 3
              : kind === "med"
                ? 0.48
                : null;
      const label =
        title +
        " · " +
        subtitle +
        (weight && !(v && v.gun) ? " · " + weight + " kg" : "");
      button.setAttribute("aria-label", label);
      const img = document.createElement("img");
      img.draggable = false;
      img.alt = "";
      img.src = artwork(kind, k);
      button.append(img);
      if (action === "gun0") {
        const badge = document.createElement("b");
        badge.textContent = "ÉQUIPÉ";
        button.append(badge);
      }
      el.append(button);
    }
    for (let j = list.length; j < capacity; j++)
      el.append(document.createElement("i"));
  }
}
$("bag").onclick = () => openBag();
function openBag(id = null) {
  if (!window.playing || self().trip || !self().hp) return;
  $("move").reset();
  pad.reset();
  trigger = false;
  releaseTriggers();
  key = "";
  for (const k in keys) keys[k] = 0;
  selectedCase = id;
  bag.hidden = false;
  pageGround = 0;
  bagSignature = "";
  drawBag();
}
$("closeBag").onclick = closeBag;
$("pageGround").onclick = () => {
  pageGround += 1;
  if (
    pageGround * 12 >=
    state.items.filter((v) => inReach(state, self(), v)).length
  )
    pageGround = 0;
  drawBag();
};
bag.onpointerdown = (e) => {
  const item = e.target.closest("[data-action]");
  if (!item || dragItem) return;
  dragItem = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    action: item.dataset.action,
    from: item.parentNode.id,
  };
  bag.setPointerCapture(e.pointerId);
  $("ghost").replaceChildren(item.querySelector("img").cloneNode());
  $("itemInfo").textContent = item.getAttribute("aria-label");
  $("inspect").hidden = true;
};
bag.onpointermove = (e) => {
  const d = dragItem;
  if (!d || d.id !== e.pointerId) return;
  if (Math.hypot(d.x - e.clientX, d.y - e.clientY) > 7) d.drag = true;
  if (!d.drag) return;
  const ghost = $("ghost");
  ghost.hidden = false;
  ghost.style.left = e.clientX + "px";
  ghost.style.top = e.clientY + "px";
  for (const area of bag.querySelectorAll("[data-area]"))
    area.classList.toggle(
      "target",
      area.contains(document.elementFromPoint(e.clientX, e.clientY)) &&
        area.dataset.area !== d.from,
    );
};
bag.onpointerup = (e) => {
  const d = dragItem;
  if (!d || d.id !== e.pointerId) return;
  const over = document.elementFromPoint(e.clientX, e.clientY);
  const to = over?.closest("[data-area]")?.dataset.area;
  cancelDrag();
  if (!d.drag) {
    const label =
      d.from === "ground"
        ? "PRENDRE"
        : d.action === "kit"
          ? "SE SOIGNER"
          : d.action === "ammo4"
            ? "EN MAIN"
            : d.action.startsWith("gun") && d.action !== "gun0"
              ? "ÉQUIPER"
              : "";
    $("inspect").hidden = !label || !!(self().tiny && d.from === "ground");
    $("inspect").textContent = label;
    $("inspect").onclick = () =>
      bagAction(
        d.from === "ground"
          ? d.action
          : d.action === "kit"
            ? "heal"
            : d.action === "ammo4"
              ? "hand"
              : "equip" + d.action.slice(3),
      );
  } else if (to && to !== d.from) {
    if (to === "ground") selectedCase = null;
    bagAction(d.action);
  } else if (to === "held" && d.action.startsWith("gun"))
    bagAction("equip" + d.action.slice(3));
};
bag.onpointercancel = cancelDrag;

let marks = [],
  checkpoint = 0;
const scratchMark = new T.Matrix4();
function markImpact(e) {
  const parent = deck(e.f);
  let mesh = decals.find((m) => m.parent === parent && m.count < 256);
  if (!mesh) {
    mesh = new T.InstancedMesh(dome, material(0x101010), 256);
    mesh.count = 0;
    mesh.frustumCulled = false;
    decals.push(mesh);
    parent.add(mesh);
  }
  mesh.setMatrixAt(
    mesh.count++,
    scratchMark.makeScale(0.14, 0.14, 0.14).setPosition(e.x, e.y, e.z),
  );
  mesh.instanceMatrix.needsUpdate = true;
}
function save() {
  if (
    socket ||
    state?.mode !== "solo" ||
    state.winner ||
    !["play", "pause"].includes(mode)
  )
    return;
  try {
    localStorage.veille3 = JSON.stringify({ state, marks, lamp: dread.lit });
    checkpoint = state.t;
  } catch {
    checkpoint = state.t;
    $("notice").textContent = "Sauvegarde impossible";
  }
}
function resume() {
  try {
    const data = JSON.parse(localStorage.veille3);
    if (!data.state.players.local || data.state.mode !== "solo") throw Error();
    myId = "local";
    restoreCases(data.state);
    addKnives(data.state);
    addVillage(data.state);
    load(data.state.level, data.state);
    yaw = self().a || 0;
    pitch = self().pitch || 0;
    crouch(!!self().low);
    dread.lit = data.lamp;
    for (const e of data.marks) {
      marks.push(e);
      markImpact(e);
    }
    eyeY = (low ? 1.02 : 1.62) * sizeOf(self());
    panel("play");
  } catch {
    $("desc").textContent = "Sauvegarde illisible. Lance une nouvelle mission.";
  }
}
$("resume").onclick = resume;
$("lamp").onclick = () => (dread.lit = !dread.lit);
$("lure").onclick = () => command("lure");
$("reduce").onclick = () => command("reduce");
addEventListener("pagehide", save);
function load(n, remote) {
  marks = [];
  lastFrameRate = "";
  measuredTime = measuredFrames = 0;
  checkpoint = 0;
  dread.reset();
  dread.lit = false;
  expanded = false;
  $("map").classList.remove("wide");
  for (const fx of rays) {
    fx.life = 0;
    fx.root.removeFromParent();
  }
  for (const item of loot.values()) retireItem(item);
  for (const n of flying.values()) retireItem(n);
  flying.clear();
  for (const e of explosions) retireItem(e.root);
  for (const n of figures.values()) retire(n);
  figures.clear();
  nearby.clear();
  previousFloor = fade = progress = 0;
  previousStairs = false;
  loot.clear();
  for (const mesh of decals) {
    mesh.removeFromParent();
    mesh.dispose();
  }
  decals = [];
  explosions = [];
  index = n;
  mission = missions[n];
  state = remote || world(n, "solo", prefs.difficulty);
  if (!remote) {
    myId = "local";
    join(state, myId, "Agent", "#7cd481");
  }
  build();
  yaw = step = kick = hurt = hit = hitTime = reload = 0;
  pitch = 0.035;
  eyeY = 1.62;
  hp = 5;
  key = "";
  trigger = false;
  crouch(false);
  pos.set(self().x, 0, self().z);
  sound.reset(mission, index, pos, ray);
  $("wound").style.opacity = 0;
  renderState(0);
}
function disconnect() {
  const old = socket;
  socket = null;
  started = false;
  if (old) old.close();
}
function menu() {
  save();
  disconnect();
  $("lobby").hidden = true;
  load(index);
  panel("intro");
}
$("net").onclick = () => {
  if (mode !== "intro") {
    menu();
    return;
  }
  $("lobby").hidden = false;
  $("launch").hidden = true;
  $("fields").hidden = $("connect").hidden = false;
  $("info").textContent =
    "Le premier arrivé choisit le mode et lance la partie.";
  $("connect").disabled = false;
  $("roomTitle").textContent = "Rejoindre ou créer";
};
$("leave").onclick = menu;
$("launch").onclick = () => socket?.send("start");
$("connect").onclick = () => {
  const room = $("room")
    .value.trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
  if (!/^[a-z0-9_-]{1,32}$/.test(room)) {
    $("info").textContent = "Utilise des lettres, chiffres, espaces ou tirets.";
    return;
  }
  const q = new URLSearchParams({
    mode: $("rule").value,
    name: $("nickname").value,
    color:
      $("tint").value ||
      ["#8fc3be", "#bd845e", "#baad80"][Math.floor(Math.random() * 3)],
    level: index,
    difficulty: prefs.difficulty,
  });
  disconnect();
  $("info").textContent = "Connexion…";
  $("connect").disabled = true;
  const ws = (socket = new WebSocket(
    "wss://veille-salles.elom75.workers.dev/room/" + room + "?" + q,
  ));
  pingAt = pingMs = 0;
  ws.onmessage = (e) => {
    if (e.data === "pong") {
      if (socket === ws) pingMs = Math.round(performance.now() - pingAt);
      return;
    }
    if (socket !== ws) return;
    const split = e.data.indexOf(" "),
      id = e.data.slice(0, split),
      r = JSON.parse(e.data.slice(split + 1));
    $("connect").disabled = false;
    if (!r.started) {
      $("fields").hidden = $("connect").hidden = true;
      $("roomTitle").textContent =
        room +
        " • " +
        r.state.mode.toUpperCase() +
        " • " +
        ["Facile", "Normal", "Difficile"][r.state.difficulty];
      $("info").textContent =
        Object.values(r.state.players)
          .map((p) => p.name + (p.id === r.host ? " ★" : ""))
          .join("  ·  ") +
        "\n" +
        (r.host === id
          ? "Tu peux lancer la partie."
          : "En attente du créateur…");
      $("launch").hidden = r.host !== id;
      return;
    }
    if (!started) {
      started = true;
      myId = id;
      load(r.state.level, r.state);
      for (const e of r.marks || []) markImpact(e);
      $("lobby").hidden = true;
      panel("play");
    }
    state = r.state;
    if (window.playing) effects();
    if (state.winner) finish();
  };
  ws.onclose = () => {
    if (socket !== ws) return;
    const ingame = started;
    disconnect();
    $("connect").disabled = false;
    if (ingame) {
      menu();
      $("net").click();
    }
    $("info").textContent =
      "Connexion interrompue, salle complète ou indisponible. Réessaie.";
    $("fields").hidden = $("connect").hidden = false;
    $("launch").hidden = true;
  };
  setTimeout(() => {
    if (socket === ws && ws.readyState === 0) ws.close();
  }, 9000);
};
function finish() {
  if (state.mode === "solo")
    try {
      localStorage.removeItem("veille3");
    } catch {}
  const outcome = state.winner;
  if (state.mode === "solo" && outcome === "coop") {
    unlocked = Math.max(unlocked, Math.min(2, index + 1));
    try {
      localStorage.villas = unlocked;
    } catch {}
  }
  disconnect();
  panel(outcome === "dead" ? "caught" : "win");
  if (state.mode !== "solo") {
    $("title").textContent = "FIN";
    $("desc").textContent =
      state.mode === "combat"
        ? outcome + " remporte la partie."
        : "Toute l’équipe a rejoint l’annexe.";
    $("go").textContent = "ACCUEIL";
    $("net").hidden = true;
  }
  if (state.mode !== "combat") {
    const p = self(),
      reports = state.bots.filter((b) => b.reported).length;
    $("desc").append(
      document.createElement("br"),
      "Repérages · " +
        (p.detections || 0) +
        "   /   Au couteau · " +
        (p.stealthKills || 0) +
        "   /   Corps signalés · " +
        reports,
    );
  }
}
const rays = [];
function traceBeam(e, me) {
  const color = e.k === 5 ? 0xcd71ff : 0x40eaff;
  let fx = rays.find((r) => r.life <= 0);
  if (!fx) {
    const root = new T.Group();
    for (const [w, opacity] of [
      [0.023, 1],
      [0.094, 0.32],
    ]) {
      const mesh = new T.Mesh(
        cube,
        new T.MeshBasicMaterial({
          transparent: true,
          opacity,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      mesh.scale.set(w, w, 1);
      root.add(mesh);
    }
    fx = { root };
    rays.push(fx);
  }
  fx.life = 0.16;
  const from = new V(e.x, e.y, e.z),
    to = new V(e.end.x, e.end.y, e.end.z);
  if (me && e.first)
    from.add(new V(0.135, -0.11, -0.38).applyQuaternion(camera.quaternion));
  const length = from.distanceTo(to);
  deck(e.f).add(fx.root);
  fx.root.position.copy(from).lerp(to, 0.5);
  fx.root.lookAt(to);
  fx.root.scale.z = length;
  fx.root.children[0].material.color.setHex(0xffffff);
  fx.root.children[1].material.color.setHex(color);
}
function effects() {
  const events = state.events;
  state.events = [];
  for (const e of events) {
    const me = e.id === myId;
    if (e.kind === "impact" || e.kind === "boom") {
      if (!socket) marks.push(e);
      markImpact(e);
    }
    if (e.f !== self().f && !(self().trip?.stairs && e.f <= 1)) {
      if (Math.abs(self().f - e.f) === 1) sound.adjacent(e);
      continue;
    }
    if (
      e.kind === "charge" &&
      e.k !== 1 &&
      Math.hypot(e.x - self().x, e.z - self().z) <= 6
    )
      continue;
    switch (e.kind) {
      case "toss":
      case "clink":
        if (Math.hypot(e.x - self().x, e.z - self().z) < 18)
          sound.distraction(e);
        break;
      case "break":
        dread.burst(e);
        sound.breakage(e);
        break;
      case "beam":
        traceBeam(e, me);
        break;
      case "help":
        sound.help(e);
        if (Math.hypot(e.x - pos.x, e.z - pos.z) < 13) {
          damageLabel = "« Au secours ! Aidez-moi ! »";
          damageTime = 1.6;
        }
        break;
      case "switch":
      case "handle":
        sound.stealth(e);
        break;
      case "hinge":
        sound.hinged(e);
        break;
      case "cry":
        sound.cry(e);
        break;
      case "shrink":
      case "restore":
        sound.transform(e.kind === "shrink", me ? null : e);
        break;
      case "reload":
        sound.reload(1, e.k, e);
        break;
      case "equip":
      case "pickup":
        if (me) sound.pickup(e.kind === "equip" ? "gun" : e.k);
        break;
      case "throw":
        if (me) kick = 0.16;
        sound.throwGrenade(e);
        break;
      case "stab":
        if (me) kick = 0.16;
        break;
      case "shot":
        if (me && e.k === 2) pumpTime = seconds;
        if (me) kick = 0.16;
        if (e.k < 4)
          dread.shell(
            e,
            me ? yaw : state.bots.find((b) => b.id === e.id)?.a || 0,
          );
        sound.weapon(e.k, me ? null : e);
        weather.flash(new V(e.x, 1.37 + e.y, e.z), e.k === 0 ? 2 : 11);
        break;
      case "contract":
        if (state.mode !== "combat") sound.target();
        break;
      case "fall":
        if (me) sound.death();
        sound.fall(e);
        break;
      case "report":
        break;
      case "speech":
        if (state.bots.some((b) => b.id === e.id && b.hp)) sound.speech(e);
        break;
      case "hit":
        if (me) {
          const bite = Number.isInteger(e.k) && e.k >= 0;
          if (!bite) sound.hit();
          damageLabel = bite
            ? "MORSURE • " + species[e.k].toUpperCase()
            : impactLabels[e.zone] || "IMPACT";
          damageTime = 1.05;
          hurt = 0.45;
          if (prefs.haptic) {
            if (window.VeilleFeedback) window.VeilleFeedback.impact();
            else navigator.vibrate?.(55);
          }
        } else if (e.by === myId) {
          hit = 0.18;
          hitZone = e.zone;
          hitTime = 0.48;
        }
        break;
      case "miss":
        if (me) sound.miss();
        break;
      case "boom":
      case "impact": {
        const p = new V(e.x, e.y, e.z);

        if (e.kind === "boom") {
          sound.horror("boom", e);
          dread.burst(e);
          blast(e);
          for (let i = 0; i < 5; i++) weather.burst(p);
        } else {
          sound.impact(p);
          weather.burst(p);
        }
        break;
      }
      default:
        sound.horror(e.kind, e);
    }
  }
}
function retire(n) {
  n.rig.dispose();
  n.root.traverse((m) => {
    if (m.isSprite || m.material?.map === halo) m.material.dispose();
    if (m.material?.isMeshPhongMaterial) {
      m.geometry.dispose();
      m.material.dispose();
    }
  });
  n.root.removeFromParent();
}
function model(b) {
  const shape = rig(
    b.inventory ? null : b.handler ? "k9" : b.type + "/" + (b.loadout ?? 1),
    typeof b.type === "number"
      ? monsterHide
      : b.type === "vip" || b.inventory
        ? combinedMaterial
        : fatigues,
  );
  const npc =
    typeof b.type === "number"
      ? monster(b.type, shape.batch, b.handler)
      : agent(
          shape.batch,
          deck(b.f),
          b.type !== "vip",
          b.inventory
            ? Number.parseInt((b.color || "#79c7ce").slice(1), 16)
            : null,
          b.type === "elite",
          b.loadout,
        );
  npc.rig = shape;
  npc.vip = b.type === "vip";
  npc.root.position.set(b.x, b.y || 0, b.z);
  npc.casters = [];
  npc.body.traverse((o) => {
    if (o.isMesh && o.material !== beamMist) npc.casters.push(o);
  });
  npc.lamp = npc.limbs?.find((l) => l.torch);
  return npc;
}
function actors(dt) {
  const p = self(),
    active = new Set();
  for (const b of [...state.bots, ...Object.values(state.players)]) {
    if (b.id === myId) continue;
    active.add(b.id);
    let n = figures.get(b.id);
    if (
      !b.inventory &&
      !b.trip &&
      !p.trip &&
      (b.f !== p.f || Math.hypot(b.x - p.x, b.z - p.z) > 36)
    ) {
      if (n) n.root.visible = false;
      continue;
    }
    if (!n) {
      if (b.f !== p.f && !b.trip?.stairs && !(p.trip?.stairs && b.f <= 1))
        continue;
      n = model(b);

      figures.set(b.id, n);
    }
    const onSteps = b.trip?.stairs;
    const parent = deck(onSteps ? -1 : b.f);
    const changed = n.root.parent !== parent;
    if (changed) parent.add(n.root);
    const scale = sizeOf(b);
    n.root.scale.set(scale, scale * (b.low && b.inventory ? 0.67 : 1), scale);
    n.root.visible =
      onSteps || (!b.trip && (b.f === p.f || (p.trip?.stairs && b.f <= 1)));
    if (!n.root.visible) continue;
    const q = n.root.position,
      dx = b.x - q.x,
      dz = (onSteps ? -7.68 * b.trip.progress : b.z) - q.z;
    const blend =
      b.type === 3 || changed || Math.hypot(dx, dz) > 2
        ? 1
        : 1 - Math.exp(-dt * 18);
    q.x += dx * blend;
    q.z += dz * blend;
    q.y = onSteps ? q.z * 0.5 : b.y || 0;
    const torchArm = n.lamp;
    const distance = Math.hypot(q.x - p.x, q.z - p.z);
    const tier = n.rig.select(
      distance / Math.max(0.55, scale),
      weather.quality,
    );
    const shadows =
      distance < [8, 11, 15, 21][weather.quality] + (n.casts ? 0.6 : 0);
    if (shadows !== n.casts) {
      n.casts = shadows;
      for (const mesh of n.casters) mesh.castShadow = shadows;
    }
    const poseNow =
      changed ||
      n.tier !== tier ||
      !tier ||
      seconds >= (n.nextPose || 0) ||
      n.fall ||
      n.lampOn !== prefs.cones;
    n.tier = tier;
    n.lampOn = prefs.cones;
    if (poseNow)
      n.nextPose = seconds + [0, 1 / 30, 1 / 15, 1 / 10][tier] - 0.001;

    if (torchArm)
      torchArm.torch.visible = !!b.hp && prefs.cones === 1 && !b.unlit;
    if (!b.hp) {
      n.fall = Math.min(1, (n.fall || 0) + dt * 1.48);
      if (b.type === 3) {
        n.body.scale.y = 1 - n.fall * 0.9;
        n.body.rotation.x = 0;
        continue;
      }
      if (b.duck) {
        n.root.rotation.y = -b.a;
        prone(n, b.duck + (1 - b.duck) * n.fall);
        continue;
      }
      n.body.rotation.x = (n.fall ** 2 * pi) / 2;
      n.body.position.y = 0.29 * n.fall;
      continue;
    }
    if (n.fall) n.body.position.y = 0;
    n.fall = 0;
    if (poseNow) n.body.rotation.x = 0;
    n.root.rotation.y = turnToward(n.root.rotation.y, -b.a, dt, 9);
    if (n.animate) {
      if (poseNow)
        n.animate(seconds * (b.chasing ? 1.5 : b.resting ? 0.12 : 0.78), b);
      if (b.type === 0) {
        n.flight =
          (n.flight ?? 0) +
          ((b.chasing ? 1 : b.resting ? 0 : 0.7) - (n.flight ?? 0)) *
            Math.min(1, dt * 9);
        n.body.rotation.z = pi * (1 - n.flight);
        n.body.position.y =
          2.93 -
          1.46 * n.flight -
          1.45 * Math.cos(n.body.rotation.z) +
          0.15 * sin(seconds * 14) * n.flight;
      }
      if (b.type === 3) {
        // Pull the skull and neck back before reaching the wall, including while turning.
        const ahead = trace(
          state,
          b,
          -sin(n.root.rotation.y),
          -cos(n.root.rotation.y),
          2,
          0.46,
        );
        n.body.rotation.x = clamp((1.45 * scale - ahead) * 0.4, 0, 0.36);
        n.body.rotation.z = 0.034 * sin(seconds * 4);
      }
      if (b.type === 2 && b.resting) n.body.scale.y = 0.59;
      else if (b.f === 6 && b.type === 3)
        n.body.scale.y = 0.57 + 0.045 * sin(seconds * 3);
      else n.body.scale.y = 1;
      if (b.type === 2)
        n.body.rotation.x = -0.14 + (b.chasing ? 0.036 * sin(seconds * 11) : 0);
      if (b.type === 1) n.body.rotation.x = 0.037 * sin(seconds * 14);
      n.stride = (n.stride || 0) + Math.hypot(dx, dz) * blend;
      if (n.stride > 0.8) {
        n.stride = 0;
        sound.horror("claw", b);
      }
    } else {
      n.aim =
        !b.fleeing && (b.alert || b.cue === "blast" || b.loadout >= 2) ? 1 : 0;
      walk(n, Math.hypot(dx, dz) * blend, dt, poseNow);
      if (!poseNow) continue;

      if (n.vip) {
        n.body.position.z = 0;
        if (b.duck) prone(n, b.duck);
        else if (b.fleeing) n.body.rotation.x = 0.22;
      }
      if (!b.inventory && !n.vip) {
        n.listen =
          (n.listen || 0) +
          (Number(!!b.listening) - (n.listen || 0)) * Math.min(1, dt * 9);
        if (n.listen > 0.001) {
          n.head.rotation.z = 0.19 * n.listen;
          n.head.rotation.y += 0.21 * n.listen * sin(seconds * 2.7);
          for (const { arm, elbow, s } of n.limbs)
            if (s < 0) {
              arm.rotation.x += (1.08 - arm.rotation.x) * n.listen;
              elbow.rotation.x += (2.43 - elbow.rotation.x) * n.listen;
            }
        } else n.head.rotation.z = 0;
        n.duck =
          (n.duck || 0) +
          (Number(!!b.low) - (n.duck || 0)) * Math.min(1, dt * 11);
        if (torchArm?.torch.visible) aimLamp(torchArm, b, p, scale, n.duck);
        n.body.position.y -= 0.43 * n.duck;
        n.body.rotation.x = b.fleeing ? 0.24 : 0.14 * n.duck;
        for (const { leg, shin } of n.limbs) {
          leg.rotation.x += 1.02 * n.duck;
          shin.rotation.x -= 1.95 * n.duck;
        }
      }
    }
  }
  for (const [id, n] of figures)
    if (!active.has(id)) {
      retire(n);
      figures.delete(id);
    }
}
// Shared stamped steel and woven straps, no medical markings.
const fieldCase = new T.MeshLambertMaterial({
  map: texture(256, (c, n) => {
    c.fillStyle = "#737950";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 11000; i++) {
      c.fillStyle = i % 2 ? "#16190f2a" : "#f2f1d322";
      c.fillRect(
        Math.random() * n,
        Math.random() * n,
        1 + Math.random() * 4,
        2,
      );
    }
    c.lineWidth = 5;
    c.strokeStyle = "#303623";
    c.strokeRect(12, 14, 232, 228);
    c.fillStyle = "#272e21";
    c.fillRect(79, 98, 98, 57);
    c.fillStyle = "#e9dfa6";
    c.font = "bold 29px monospace";
    c.fillText("MK 02", 85, 137);
    for (let i = 0; i < 18; i++) c.fillRect(82 + i * 5, 174, 1 + (i % 3), 17);
  }),
});
const tacticalCase = fieldCase.clone();
tacticalCase.color.setHex(0x87a9b5);
function crate(obj, tactical = false) {
  const chassis = part(obj, 0, 0.185, 0, 0.69, 0.34, 0.43, 0);
  chassis.material = tactical ? tacticalCase : fieldCase;
  part(obj, 0, 0.372, 0, 0.72, 0.066, 0.46, tactical ? 0x344644 : 0x535e39);
  const hardware = group(obj);
  for (const sign of [-1, 1]) {
    part(hardware, sign * 0.204, 0.21, 0, 0.052, 0.424, 0.47, 0x242920);
    for (const end of [-1, 1]) {
      part(
        hardware,
        sign * 0.204,
        0.306,
        end * 0.241,
        0.076,
        0.085,
        0.02,
        0xa69870,
      );
      part(
        hardware,
        sign * 0.204,
        0.31,
        end * 0.254,
        0.047,
        0.041,
        0.01,
        0x37362c,
      );
      for (const y of [0.05, 0.375])
        part(
          hardware,
          sign * 0.323,
          y,
          end * 0.2,
          0.081,
          0.082,
          0.08,
          0x292c23,
        );
    }
    part(hardware, sign * 0.08, 0.435, 0, 0.024, 0.059, 0.03, 0x383c34);
  }
  part(hardware, 0, 0.47, 0, 0.184, 0.023, 0.032, 0x1b201f);
  if (tactical) {
    for (const side of [-1, 1]) {
      part(hardware, 0, 0.32, side * 0.235, 0.18, 0.041, 0.016, 0x93d8c0);
      part(hardware, side * 0.33, 0.415, 0, 0.05, 0.024, 0.33, 0x1e2826);
    }
    for (let i = -1; i <= 1; i++)
      part(hardware, i * 0.052, 0.413, 0.124, 0.03, 0.016, 0.072, 0xa9d8c1);
  }
  batchRigid(hardware);
}
const tip = new T.CylinderGeometry(0, 0.5, 1, 4).rotateY(Math.PI / 4);
function makeKnife(node) {
  part(node, 0, -0.076, 0, 0.036, 0.151, 0.039, 0x212728);
  for (let i = 0; i < 8; i++)
    part(node, 0, -0.017 - i * 0.017, 0, 0.04, 0.007, 0.043, 0x535844);
  part(node, 0, 0, 0, 0.104, 0.013, 0.047, 0x987740, bevel);
  for (let i = 0; i < 6; i++)
    part(
      node,
      0.03,
      0.021 + i * 0.01,
      0,
      0.009,
      0.006,
      0.012,
      0x526265,
    ).rotation.z = 0.38;
  part(node, 0, 0.011, 0, 0.068, 0.011, 0.019, 0x464e51, bevel);
  part(node, 0.002, 0.088, 0.008, 0.004, 0.08, 0.002, 0xb7c5c6);
  part(node, 0, 0.083, 0, 0.058, 0.155, 0.011, 0x88969c);
  part(node, -0.026, 0.083, 0, 0.009, 0.155, 0.012, 0xe6f4f6);
  part(node, 0.007, 0.08, 0.006, 0.014, 0.111, 0.002, 0x374245);
  part(node, 0, 0.193, 0, 0.082, 0.067, 0.016, 0xbecbce, tip);
}
function retireItem(item) {
  item.traverse((o) => {
    if (o.material === combinedMaterial) o.geometry.dispose();
    if (o.material?.map === halo) o.material.dispose();
  });
  item.removeFromParent();
}
function drawItems() {
  // A pickup splices the shared array. Keep other meshes attached to
  // their item IDs, even when dozens of weapons lie in the same room.
  for (const obj of loot.values()) obj.visible = false;
  state.items.forEach((v) => {
    if (
      (v.f !== self().f && !(self().trip?.stairs && v.f <= 1)) ||
      Math.hypot(v.x - pos.x, v.z - pos.z) > 20
    )
      return;
    const id = v.caseId ?? v.uid;
    let obj = loot.get(id);
    // The first remaining item draws the entire case, even after its gun is taken.
    if (obj?.visible) return;
    const k =
      v.caseId != null || v.kind === "armor" ? "case" : (v.gun?.k ?? v.kind);
    if (!obj || obj.key !== k) {
      if (obj) retireItem(obj);
      obj = group(deck(v.f));
      loot.set(id, obj);
      obj.key = k;
      if (k === "case") crate(obj, true);
      else if (k === "pack") {
        part(obj, 0, 0.4, 0, 0.66, 0.68, 0.39, 0xb97826, padded);
        for (const y of [0.23, 0.4, 0.57])
          part(obj, 0, y, 0, 0.69, 0.07, 0.45, 0x243241);
        glow(obj, 0, 0.42, 0, 1.3, 1.3, 0xff9d20, 0.72);
      } else if (k === "generator") {
        part(obj, 0, 0.49, 0, 1.04, 0.98, 0.69, 0xb78827);
        for (let j = 0; j < 6; j++)
          part(obj, 0, 0.16 + j * 0.1, 0, 0.77, 0.048, 0.73, 0x15191a);
        glow(obj, 0, 0.95, 0.37, 0.45, 0.45, 0xff3519, 1.4);
      } else if (k === "fragment") {
        for (const [w, d, color] of [
          [0.42, 0.12, 0xffbe42],
          [0.32, 0.14, 0x402c16],
          [0.21, 0.16, 0xffdd85],
        ]) {
          part(obj, 0, 0.5, 0, w, w, d, color).rotation.z = pi / 4;
        }
        glow(obj, 0, 0.5, 0, 1.35, 1.35, 0xffc04b, 1.05);
      } else if (k === "card") {
        part(obj, 0, 0.56, 0, 0.54, 0.35, 0.04, 0xa4ebff);
        part(obj, 0, 0.63, 0, 0.54, 0.061, 0.05, 0x202530);
        glow(obj, 0, 0.56, 0, 1.1, 1.1, 0x36efff, 0.8);
      } else if (k === 9 || (k === "ammo" && v.caliber === 4)) {
        for (let i = 0; i < (v.gun?.n ?? 3); i++) {
          const g = redShell(obj);
          g.position.set((i - 1) * 0.19, 0.15, 0);
          g.scale.setScalar(1.6);
        }
        glow(obj, 0, 0.21, 0, 0.83, 0.62, 0xff311d, 0.54);
      } else if (k === "ammo") crate(obj);
      else if (k === scanner) {
        const unit = group(obj, 0, 0.02, 0);
        makeScanner(unit);
        part(unit, 0, 0.145, 0.052, 0.19, 0.19, 0.01, 0x308475);
        part(unit, 0, 0.145, 0.062, 0.047, 0.047, 0.01, 0xffcf52).rotation.z =
          pi / 4;
        batchRigid(unit);
        unit.scale.setScalar(1.65);
      } else if (k === knife) {
        const blade = group(obj, 0, 0.1, 0);
        makeKnife(blade);
        batchRigid(blade);
        blade.rotation.z = -pi / 2;
        blade.rotation.y = 0.2;
        blade.scale.setScalar(1.95);
      } else if (v.gun) {
        part(obj, 0, 0.24, 0, 0.62 + k * 0.09, 0.14, 0.17, 0x647688);
        part(obj, -0.16, 0.14, 0, 0.13, 0.25, 0.14, 0x222933);
        if (k >= 5) {
          for (let j = 0; j < 4; j++)
            part(
              obj,
              0.04 + j * 0.105,
              0.25,
              0,
              0.051,
              0.18,
              0.19,
              k === 5 ? 0xd079ff : 0x42deff,
            );
          glow(
            obj,
            0.26,
            0.24,
            0,
            0.93,
            0.59,
            k === 5 ? 0xb572ff : 0x40eeff,
            0.92,
          );
        } else if (k === 0) {
          part(
            obj,
            0.54,
            0.25,
            0,
            0.112,
            0.5,
            0.112,
            0x222933,
            tube,
          ).rotation.z = pi / 2;
          for (const x of [0.34, 0.38, 0.74])
            part(
              obj,
              x,
              0.25,
              0,
              0.123,
              0.022,
              0.123,
              0x56606a,
              tube,
            ).rotation.z = pi / 2;
        } else part(obj, 0.39, 0.25, 0, 0.34, 0.075, 0.075, 0x171d24);
      } else {
        part(obj, 0, 0.23, 0, 0.56, 0.45, 0.44, 0xb9362c);
        for (const w of [0.09, 0.33])
          part(obj, 0, 0.24, 0, w, 0.42 - w, 0.46, 0xffffff);
      }
      if (k !== "ammo" && k !== "case") batchRigid(obj);
      glow(
        obj,
        0,
        0.12,
        0,
        1.55,
        1.55,
        k === "case"
          ? 0x76ceb3
          : k === "med"
            ? 0xff5348
            : k === "ammo" || k === "fragment"
              ? 0xffbd51
              : 0x6abaff,
        k === "case" ? 0.38 : 0.9,
        true,
      );
    }
    if (obj.parent !== deck(v.f)) deck(v.f).add(obj);
    obj.visible = true;
    obj.position.set(v.x, 0, v.z);
    if (k === "fragment") {
      obj.rotation.y = seconds * 1.35;
      obj.position.y = 0.08 + 0.07 * Math.sin(seconds * 2.7);
    }
  });
  for (const [id, obj] of loot) {
    if (obj.visible) continue;
    retireItem(obj);
    loot.delete(id);
  }
}
function renderState(dt) {
  const p = self(),
    w = p.inventory[0],
    k = w?.k ?? -1;
  const lastProgress = progress;
  const prev = pos.clone();
  // Smooth delayed room snapshots without snapping at the old 1.26 m cutoff.
  const goal = new V(p.x, 0, p.z);
  if (
    socket &&
    previousFloor === p.f &&
    previousStairs === !!p.trip?.stairs &&
    p.hp &&
    hp
  ) {
    const gap = prev.distanceTo(goal);
    if (gap > 0)
      pos.lerp(goal, Math.min(1 - Math.exp(-dt * 18), (dt * 8) / gap));
  } else pos.copy(goal);
  cues(p, dt);
  const distance = p.trip?.stairs
    ? Math.min(0.35, Math.abs(progress - lastProgress) * 8.58)
    : prev.distanceTo(pos) > 0.7
      ? 0
      : Math.min(0.35, prev.distanceTo(pos));
  step += distance * 2.8;
  dread.track(p, distance, yaw);
  const lure = $("lure"),
    countdown = Math.ceil((p.lureAt || 0) - state.t);
  lure.hidden = !!(p.trip || p.tiny);
  lure.disabled = countdown > 0 || !!p.reload || !p.hp;
  lure.textContent = countdown > 0 ? "↻ " + countdown + " s" : "LEURRE";
  $("reduce").hidden = k !== 5 || !!p.tiny;
  $("lamp").textContent = dread.lit ? "LAMPE ●" : "LAMPE ○";
  $("lamp").style.color = dread.lit ? "#ffdb85" : "#88a4aa";
  sound.listen(yaw, distance, low);
  sound.depth(p.trip?.stairs ? 1 : p.f);
  const seen = state.bots.some(
    (b) =>
      b.hp &&
      b.aimingAt === myId &&
      b.f === p.f &&
      Math.hypot(p.x - b.x, p.z - b.z) < 13,
  );
  const watches = state.bots.filter((b) => b.hp && b.f === p.f && b.attention);
  const alert = Math.max(0, ...watches.map((b) => b.attention[myId] || 0));
  sound.update(p.hp, seen, alert);
  // Indicate only the strongest active gaze, never its distance or position.
  const bearing = $("bearing").style;
  const observer =
    alert > 0.04 &&
    !p.trip &&
    p.hp &&
    watches.find((b) => b.attention[myId] === alert);
  if (observer) {
    const direction = Math.atan2(observer.x - p.x, p.z - observer.z) - yaw;
    bearing.transform = "translate(-50%,-50%) rotate(" + direction + "rad)";
    bearing.color = seen ? "#ff5a47" : "#ffcf68";
    bearing.opacity = Math.min(1, alert * 2.6);
  } else bearing.opacity = 0;
  const cue = watches.find(
    (b) => b.cue && Math.hypot(b.x - p.x, b.z - p.z) < 18,
  )?.cue;
  const notice = $("alert");
  notice.hidden = !!p.trip || !p.hp;
  notice.style.color = seen ? "#ff633f" : alert || cue ? "#ffca58" : "#a8e7d3";
  notice.style.setProperty("--level", Math.round(alert * 100) + "%");
  notice.textContent = seen
    ? "REPÉRÉ"
    : alert
      ? "SOUPÇON " + Math.round(alert * 100) + " %"
      : cue
        ? {
            lure: "LEURRE ENTENDU",
            body: "CORPS DÉCOUVERT",
            sweep: "FOUILLE",
            bark: "ABOIEMENTS",
            help: "APPEL AU SECOURS",
            blast: "EN ALERTE",
            shot: "TIR ENTENDU",
            light: "LUEUR",
            step: "BRUIT",
          }[cue]
        : p.running
          ? "COURSE"
          : dread.lit
            ? "LAMPE"
            : litStreet(index, p)
              ? "ÉCLAIRÉ"
              : low
                ? "DISCRET"
                : "MARCHE";

  if (k !== weapon) {
    weapon = k;
    drawAt = seconds;
    dress();
  }
  if (p.reload > 0 && reload <= 0) sound.reload(1, k);
  if (!p.reload && reload > 0) sound.reload(0, k);
  reload = p.reload;
  hp = p.hp;

  for (const fx of rays)
    if (fx.life > 0 && (fx.life -= dt) <= 0) fx.root.removeFromParent();
  $("death").hidden = !!hp;
  if (!hp) {
    releaseTriggers();
    $("deathTitle").textContent = p.crushed ? "ÉCRASÉ" : "ÉLIMINÉ";
    $("countdown").textContent =
      "RETOUR AU DÉPART  ·  " + Math.ceil(p.respawn) + " s";
  }
  $("mini").hidden = !hp || !p.tiny;
  if (p.tiny)
    $("mini").textContent =
      (p.tiny > tinyDuration - transitionTime
        ? "RÉDUCTION "
        : p.tiny <= transitionTime
          ? "CROISSANCE "
          : "TAILLE ") +
      Math.round(sizeOf(p) * 100) +
      " %   •   " +
      (p.tiny <= 2.1 && lowSpace(p) ? "CONDUIT" : Math.ceil(p.tiny) + " s");
  $("fill").style.width = hp * 20 + "%";
  const fraction = w ? Math.min(1, w.n / guns[k][1]) : 0;
  $("ammo").hidden = !w || k === knife || k === scanner;
  for (const button of fireButtons) button.disabled = k === scanner;
  for (const button of fireButtons)
    button.ariaLabel = k === knife ? "Frapper" : k === 9 ? "Lancer" : "Tirer";
  if (w) {
    $("ammo").style.setProperty(
      "--ink",
      fraction <= 0.2
        ? "#ff7765"
        : k === 6
          ? "#54edff"
          : k === 5
            ? "#dc9aff"
            : "#ffda82",
    );
    $("rounds").textContent = w.n;
    $("reserve").textContent = reload ? "↻" : "/ " + reserve(p, k);
    $("ammo").classList.toggle("cell", k === 5 || k === 6);
    $("chargeBar").style.width = fraction * 100 + "%";
  }
  $("swap").textContent = w
    ? guns[k][0] + (p.inventory[1] ? " ⇄" : "")
    : "Désarmé";
  $("shield").style.width = p.armor * 20 + "%";

  $("health").textContent = "♥ " + hp + "   ◆ " + p.armor;
  $("drop").disabled = !w || !!p.tiny;
  $("bag").textContent = "SAC · " + slots(p) + "/12";
  $("energy").style.width = p.stamina * 100 + "%";
  $("energy").style.background = p.tired ? "#ff6441" : "#7efcd4";
  $("move").querySelector("b").textContent = p.running ? "COURSE" : "MARCHER";
  $("ping").textContent = !socket ? "" : pingMs ? pingMs + " ms" : "…";
  $("ping").style.color =
    pingMs > 220 ? "#ff6767" : pingMs > 110 ? "#ffd789" : "#94ffcf";
  sound.tension(p, state.bots, dt);

  const c = context(state, p);
  $("use").hidden = !c || !!p.trip || (!!p.tiny && !c.startsWith("lift"));
  $("use").dataset.action = c.startsWith("item")
    ? "take" + state.items[+c.slice(4)].uid
    : c;
  if (c) {
    const item =
      c === "cache" ? { kind: "gun", gun: { k: 1 } } : state.items[+c.slice(4)];
    const button = $("use");
    const lift = c.startsWith("lift");
    const door = c.startsWith("door");
    const container = c.startsWith("item") ? caseOf(item) : null;
    if (container !== null) button.dataset.action = "case" + container;
    const icon = !door && !lift && item.kind !== "generator";
    button.classList.toggle("pickup", icon);
    if (!icon) {
      delete button.dataset.icon;
      if (door)
        button.textContent = state.doors[+c.slice(4)]
          ? "Fermer la porte"
          : "Ouvrir la porte";
      else if (lift) {
        const i = +c.slice(4),
          [, , a, b] = exits[i];
        button.textContent =
          locked(state, p, i) ||
          (i >= 8 && i < 10 ? "Passage • " : "Asc. • ") +
            sectors[p.f === a ? b : a];
      } else button.textContent = "Démarrer le groupe";
    } else {
      const k = item.gun?.k ?? item.caliber,
        key = container !== null ? "case" : item.kind + "-" + k;
      if (button.dataset.icon !== key) {
        const img = new Image();
        img.alt =
          container !== null
            ? "Fouiller la caisse"
            : item.gun
              ? guns[k][0]
              : {
                  pack: "Récupérer le sac",
                  armor: "Armure",
                  ammo: k === 4 ? "Grenades rouges" : "Chargeur",
                  med: "Soins",
                  card: "Carte magnétique",
                  fragment: "Fragment de clé",
                }[item.kind];
        img.src = container !== null ? artwork("case") : artwork(item.kind, k);
        button.replaceChildren(img);
        button.dataset.icon = key;
      }
    }
  }
  $("notice").textContent = p.trip
    ? p.trip.stairs
      ? "ESCALIER • MAISON / A"
      : (p.trip.secret ? "PASSAGE • " : "ASCENSEUR • ") + Math.ceil(p.trip.left)
    : "";
  if (k === knife && !(p.cd > 0) && knifeTarget(state, p, yaw))
    $("notice").textContent = "FRAPPE SILENCIEUSE";
  if (p.limit && c) $("notice").textContent = p.limit;
  if (hp && !w && !p.f && !p.trip)
    $("notice").textContent =
      "PLANQUE • " +
      Math.round(Math.hypot(cache.x - p.x, cache.z - p.z)) +
      " m";
  if (damageTime > 0 && hp && !p.trip) $("notice").textContent = damageLabel;
  if (hitTime > 0 && !$("notice").textContent && impactLabels[hitZone])
    $("notice").textContent = impactLabels[hitZone];
  hitTime -= dt;
  damageTime -= dt;
  $("zone").textContent =
    (p.f
      ? "−" + p.f + "  " + "ABCDEFGHI"[p.f - 1] + " • " + sectors[p.f]
      : building(index, p)?.name ||
        (p.z < -42
          ? "Quartier nord"
          : Math.abs(p.x) > 12
            ? p.x < 0
              ? "Rue Haute"
              : "Rue Basse"
            : mission.name)) +
    " • " +
    (state.mode === "solo" ? "SOLO" : Object.keys(state.players).length + "/6");
  const inside = Object.values(state.players).filter(atAnnex).length;
  $("objective").textContent =
    p.f >= 5 && state.mode !== "combat"
      ? p.f === 9
        ? "Retour −2 • nord-est"
        : "Descente −" +
          (p.f + 1) +
          " • " +
          ["centre", "nord-est", "nord-ouest", "nord"][p.f - 5]
      : state.mode === "combat"
        ? p.name + " • " + p.score + "/10"
        : state.taken
          ? state.mode === "solo"
            ? "Rejoins l’annexe"
            : "Annexe • " + inside + "/" + Object.keys(state.players).length
          : !state.power
            ? "Activer un générateur • A"
            : !state.card
              ? "Carte magnétique • C"
              : "Cible en costume • D";
  if (state.mode !== "combat" && !state.taken) {
    const alive = state.bots.filter((b) => b.type === "vip" && b.hp);
    const street = alive.find((b) => !b.f);
    const dropped = state.items.filter((v) => v.kind === "fragment");
    const hint = dropped.some((v) => v.f === p.f)
      ? "Fragment au sol"
      : street && !p.f
        ? building(index, street)?.name || "Village"
        : !alive.some((b) => b.f) && !dropped.some((v) => v.f)
          ? "Retour au village"
          : $("objective").textContent;
    $("objective").textContent =
      (state.fragments?.length ?? 0) + "/4  •  " + hint;
  }
  $("dot").style.background = hit ? "#ff785f" : "white";
  $("wound").style.opacity = hurt * 2;
  hurt = Math.max(0, hurt - dt);
  kick = Math.max(0, kick - dt);
  hit = Math.max(0, hit - dt);
  actors(dt);
  drawItems();
  movers.forEach((door, i) => (door.position.y = state.lifted[i] * 3.42));
  drawFlight(dt);
  explosions = explosions.filter((e) => fadeBlast(e, dt));
  if (p.f && expanded) {
    expanded = false;
    $("map").classList.remove("wide");
  }
  fans.update(state, p, seconds, deck(p.f), prefs.cones, !!prefs.mapCones);
  radar();
}
function tick(dt) {
  if (!bag.hidden) {
    drawBag();
    trigger = false;
  }
  yaw += ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * dt * 2.4;
  pitch = clamp(
    pitch + ((keys.ArrowDown || 0) - (keys.ArrowUp || 0)) * dt * 1.48,
    -1.15,
    1.15,
  );
  eyeY +=
    ((low ? 1.02 : 1.62) * sizeOf(self()) - eyeY) * (1 - Math.exp(-12 * dt));
  const x = move.x + (keys.KeyD || 0) - (keys.KeyA || keys.KeyQ || 0),
    f = -move.y + (keys.KeyW || keys.KeyZ || 0) - (keys.KeyS || 0);
  const input = {
    a: yaw,
    pitch,
    x: cos(yaw) * x + sin(yaw) * f,
    z: sin(yaw) * x - cos(yaw) * f,
    fire: trigger,
    held: bag.hidden && (firing.size > 0 || !!keys.KeyE),
    run: prefs.sprint && (move.run || !!keys.ShiftLeft),
    low,
    lamp: dread.lit,
    key,
  };
  if (socket) {
    if (performance.now() - lastSend >= 54 && socket.readyState === 1) {
      if (performance.now() - pingAt > 2500) {
        pingAt = performance.now();
        socket.send("ping");
      }
      socket.send(JSON.stringify(input));
      lastSend = performance.now();
      trigger = false;
      key = "";
    }
  } else {
    simulate(state, { local: input }, dt);
    trigger = false;
    key = "";
    effects();
    if (state.t - checkpoint >= 4 || previousFloor !== self().f) save();
    if (state.winner) {
      finish();
      return;
    }
  }
  renderState(dt);
}
$("map").onclick = () => {
  if (self().f) return;
  expanded = !expanded;
  $("map").classList.toggle("wide", expanded);
  radar();
};
function radar() {
  const p = self(),
    c = $("map").getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 240, 300);
  const large = expanded && !p.f;
  const scale = large ? 2.96 : 8.45;
  c.setTransform(
    scale,
    0,
    0,
    scale,
    large ? 120 : 120 - p.x * scale,
    large ? 241 : 150 - p.z * scale,
  );
  if (!p.f) {
    for (const h of [...hamlets[index].houses, ...hamlets[index].dark]) {
      c.fillStyle = "#223842";
      const w = h.w || 12,
        d = h.d || 10;
      c.fillRect(h.x - w / 2, h.z - d / 2, w, d);
    }
  }
  c.fillStyle = "#77939c";
  for (const [x, z, w, d] of walls[p.f ? 3 : index])
    c.fillRect(x - w / 2, z - d / 2, w, d);
  for (const [x, z, a, b, end] of exits.filter((_, i) => i < 8 || i >= 10))
    if (p.f === a || (p.f === b && a !== 9)) {
      c.fillStyle = "#5af0ee";
      c.fillRect(x - 1, (p.f === b ? (end ?? z) : z) - 1, 2, 2);
    }
  if (!p.f) c.fillRect(cache.x - 1, cache.z - 1, 2, 2);
  c.fillStyle = "#ffda65";
  if (!p.f && state.mode !== "combat" && state.taken) c.fillRect(-1, -37, 2, 2);
  c.fillStyle = "#ff943e";
  for (const item of state.items)
    if (item.kind === "pack" && p.f === item.f)
      c.fillRect(item.x - 1, item.z - 1, 2, 2);
  if (!p.f)
    hamlets[index].leaves.forEach(({ x, z, vertical }, i) => {
      if (!state.doors?.[i]) {
        c.fillStyle = "#b68750";
        c.fillRect(
          x - (vertical ? 0.14 : 1),
          z - (vertical ? 1 : 0.14),
          vertical ? 0.28 : 2,
          vertical ? 2 : 0.28,
        );
      }
    });
  fans.draw(c, scale);
  if (!p.f) {
    c.save();
    c.textAlign = "center";
    c.font = "bold " + (large ? 2.35 : 1.55) + "px monospace";
    c.fillStyle = "#ffe1aa";
    for (const h of [...hamlets[index].houses, ...hamlets[index].dark])
      c.fillText(h.name.toUpperCase(), h.x, h.z - 1, h.k === 6 ? 26 : 11);
    if (large) {
      c.fillText("VILLA", 0, -4, 12);
      c.fillStyle = "#8afde1";
      c.fillText("ANNEXE", 0, -35, 14);
    }
    c.restore();
  }
  c.translate(p.x, p.z);
  c.rotate(yaw);
  c.fillStyle = "white";
  c.beginPath();
  c.moveTo(0, -1.9);
  c.lineTo(1.05, 1);
  c.lineTo(-1.05, 1);
  c.fill();
}
dress();
function drawHand() {
  if (weapon < 0 || !hp) return;
  if (!window.playing && mode !== "intro" && mode !== "pause") return;
  eye.aspect = camera.aspect;
  eye.updateProjectionMatrix();
  const draw = Math.max(0, 1 - (seconds - drawAt) * 4.6);
  const k =
      (kick / 0.16) * [0.55, 0.8, 1.3, 0.52, 1.16, 0.41, 0.09, 1, 0, 1][weapon],
    duration = weapon === 2 ? 2.08 : 1.35,
    q = sin((pi * reload) / duration);
  actionPart.position.z =
    weapon < 2
      ? k * 0.049
      : weapon === 2
        ? 0.105 * sin(pi * clamp((seconds - pumpTime - 0.265) / 0.38, 0, 1))
        : weapon === 3
          ? k * 0.04
          : -q * 0.12;
  const stroke = clamp((duration - reload) / duration, 0, 1);
  const pull = reload ? Math.min(1, stroke * 4, (1 - stroke) * 3.8) : 0;
  magazinePart.position.y = -pull * (weapon === 3 ? 0.24 : 0.167);
  magazinePart.position.x = -pull * 0.06;
  magazinePart.rotation.z = -pull * 0.38;
  if (weapon < 2)
    actionPart.position.z +=
      0.045 * Math.max(0, 1 - Math.abs(stroke - 0.86) * 12);
  hand.position.set(
    0.209 + 0.006 * sin(step),
    -0.203 +
      0.005 * cos(step * 2) -
      q * 0.055 -
      draw * 0.19 -
      (weapon >= 2 ? 0.037 : 0),
    -0.622 + 0.054 * k,
  );
  hand.rotation.set(
    0.035 + 0.18 * k + 0.16 * q - draw * 0.28,
    weapon >= 2 ? 0.185 : 0.27,
    0.63 * q + draw * 0.31,
  );
  if (weapon === knife || weapon === 9) {
    const thrust = sin(pi * k);
    hand.position.x -= 0.128 * thrust;
    hand.position.z -= 0.19 * thrust;
    hand.position.y += 0.035 + 0.13 * thrust;
    hand.rotation.x -= 0.88 * thrust;
  }
  if (weapon === scanner) {
    hand.position.set(
      0.182 + 0.002 * sin(step),
      -0.202 + 0.003 * cos(step) - draw * 0.26,
      -0.588,
    );
    hand.rotation.set(-0.102, -0.18, 0.018);
    if (trackerDisplay.update(state, self(), yaw)) dialMap.needsUpdate = true;
  }
  flash.visible = weapon < 5 && weapon !== 0 && kick > 0.089;
  renderer.clearDepth();
  renderer.render(overlay, eye);
}
function panel(screenMode) {
  if (screenMode === "pause") save();
  $("resume").hidden = true;
  try {
    $("resume").hidden = screenMode !== "intro" || !localStorage.veille3;
  } catch {}

  closeBag();
  mode = screenMode;
  sound.state(screenMode);
  window.playing = screenMode === "play";
  $("menu").hidden = window.playing;
  $("hud").hidden = !window.playing;
  $("move").reset();
  $("look").reset();
  damageTime = 0;
  trigger = false;
  releaseTriggers();
  key = "";
  $("net").hidden = false;
  $("net").textContent = mode === "intro" ? "RÉSEAU" : "ACCUEIL";
  if (socket && screenMode === "pause" && socket.readyState === 1)
    socket.send(JSON.stringify({ x: 0, z: 0, a: yaw, pitch }));

  for (const key in keys) keys[key] = 0;
  if (window.playing) {
    save();
    return;
  }
  const last = index === 2;
  const content = {
    intro: [
      "VEILLE",
      "Récupère les quatre fragments sur les hommes en costume. Trois au village, un au −4. Puis rejoins l’annexe.<br>Équipe leur radar pour trouver les fragments. Les chiens donnent l’alerte.",
      "INFILTRER　›",
    ],
    pause: [
      "PAUSE",
      (prefs.cones === 0
        ? "Vert · regard. Ambre · soupçon. Rouge · alerte.<br>"
        : prefs.cones === 1
          ? "Les faisceaux indiquent le regard des gardes.<br>"
          : "") +
        "LEURRE · Vise le sol et lance une douille pour détourner une patrouille.",
      "REPRENDRE",
    ],
    caught: [
      "ÉCHEC",
      "Tu as perdu tes cinq points de vie.<br>Les murs et les haies bloquent les tirs.",
      "RÉESSAYER",
    ],
    win: [
      last ? "EXFILTRÉ" : "RÉUSSI",
      last
        ? "Les trois secteurs sont sécurisés. Mission accomplie."
        : "Clé réunie. Prochaine zone · " + missions[index + 1]?.name,
      "CONTINUER　›",
    ],
  }[screenMode];
  $("tag").textContent = "INFILTRATION   /   0" + (index + 1) + " — 03";
  $("title").textContent = content[0];
  $("name").textContent = mission.name;
  $("desc").innerHTML = content[1];
  if (screenMode === "pause" && state.mode !== "combat") {
    const missing = state.bots
      .filter((b) => b.type === "vip" && b.hp)
      .map((b) => (b.f ? "Bunker −4" : building(index, b)?.name || "Village"));
    for (const v of state.items)
      if (v.kind === "fragment")
        missing.push(
          "Fragment au sol · " +
            (v.f ? "Bunker −4" : building(index, v)?.name || "Village"),
        );
    $("desc").innerHTML =
      content[1] +
      " · Fragments " +
      (state.fragments?.length ?? 0) +
      "/4" +
      "<br>" +
      (missing.length
        ? "Restent · " + missing.join(" · ")
        : "Rejoins l’annexe au nord.");
  }
  if (socket && screenMode === "pause") {
    $("desc").textContent =
      (state.mode === "combat" ? "" : $("desc").innerText + "   ") +
      Object.values(state.players)
        .map((p) => p.name + (state.mode === "combat" ? " · " + p.score : ""))
        .join("     /     ") +
      " — Partie en cours";
  }
  $("go").textContent = screenMode === "win" && last ? "REJOUER" : content[2];
  if (!$("resume").hidden) $("go").textContent = "NOUVELLE PARTIE";
  $("retry").hidden =
    !!socket ||
    (screenMode !== "pause" && !(screenMode === "intro" && index > 0));
  $("retry").textContent =
    screenMode === "intro" ? "DEPUIS LE DÉBUT" : "RECOMMENCER";
}
$("go").onclick = () => {
  if (!socket && state.mode !== "solo") return menu();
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
function view() {
  const ride = self().trip;
  const travel = ride && !ride.stairs ? Math.sin((ride.left * pi) / 1.65) : 0;
  camera.position.set(
    pos.x,
    eyeY + sin(step * 2) * 0.008 - travel * 0.4,
    pos.z,
  );
  camera.rotation.order = "YXZ";
  if (ride?.stairs)
    camera.position.set(
      pos.x,
      eyeY - 3.84 * progress + 0.018 * sin(step * 2),
      -7.68 * progress,
    );
  camera.rotation.set(
    -pitch - (ride?.stairs ? stairPitch(progress, yaw) : 0),
    -yaw,
    0,
  );

  if (mode === "intro") {
    camera.position.set(-2.2, 1.63, 14.4);
    camera.lookAt(-4.3, 2.3, 1);
  }
}
const rain = new Float32Array(860 * 6);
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
const rainMesh = new T.LineSegments(
  drops,
  new T.LineBasicMaterial({
    color: 0xbadbee,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
  }),
);
scene.add(rainMesh);
function rainfall(dt) {
  for (let i = 1; i < rain.length; i += 6) {
    rain[i] = (rain[i] - dt * 8 + 10) % 10;
    rain[i + 3] = rain[i] - 0.23;
  }
  drops.attributes.position.needsUpdate = true;
}
load(clamp(unlocked | 0, 0, 2));
panel("intro");
let previous = performance.now(),
  carry = 0;
function frame(now) {
  // A transient audio or rendering exception must not stop all future input.
  requestAnimationFrame(frame);
  // Keep the cadence on 90/120 Hz displays without penalising skipped
  // refreshes or trying to catch up after the app was in the background.
  const interval = document.hidden
    ? 900
    : !window.playing
      ? 50
      : 1000 / (prefs.eco ? 30 : 60);
  const spent = now - previous;
  if (spent > 0 && spent + carry < interval - 0.6) {
    return;
  }
  carry =
    spent > interval * 1.6
      ? 0
      : clamp(carry + spent - interval, -0.5, interval * 0.8);
  const dt = clamp((now - previous) / 1000, 0, 0.05);
  const elapsed = (now - previous) / 1000;
  previous = now;
  seconds += dt;
  if (window.playing) {
    if (elapsed > 0 && elapsed < 0.5) {
      measuredFrames++;
      measuredTime += elapsed;
      if (measuredTime >= 1.5) {
        lastFrameRate =
          Math.round(measuredFrames / measuredTime) +
          " i/s · " +
          renderer.domElement.width +
          " × " +
          renderer.domElement.height +
          " · " +
          ["Économique", "Moyen", "Élevé", "Ultra"][weather.quality];
        measuredFrames = measuredTime = 0;
      }
    }
    tick(dt);
  } else measuredFrames = measuredTime = 0;
  view();
  updateStreet.update(self(), seconds, state.doors);
  if (!self().f) {
    moon.position.set(camera.position.x - 7, 15, camera.position.z - 9);
    moon.target.position.set(camera.position.x, 0, camera.position.z);
    moon.target.updateMatrixWorld();
  }
  const rainCount = weather.update(
    dt,
    seconds,
    elapsed,
    camera,
    window.playing,
    prefs.eco ? 0 : prefs.graphics,
    !!self().f,
  );
  drops.setDrawRange(0, building(index, self()) ? 0 : rainCount * 2);
  rainMesh.frustumCulled = false;

  if (rainCount) {
    rainfall(dt);
    rainMesh.position.set(pos.x, 0, pos.z - 8);
  }
  renderer.autoClear = true;
  const player = self(),
    center = centers[player.f || 1];
  for (const n of staticCells)
    n.visible = Math.abs(n.position.z - center) <= 10.5;
  for (const [i, m] of movers.entries())
    m.visible = Math.floor(i / 3) === (player.f || 1) - 1;
  const power = dread.frame(
    state,
    player,
    dt,
    seconds,
    resolution,
    mode,
    player.trip?.stairs ? 3 : trace(state, player, sin(yaw), -cos(yaw), 5),
    weather.quality,
  );
  torch.position.copy(camera.position);
  if (self().f) {
    // Limit glare on nearby concrete, especially at miniature eye height.
    let clearance = trace(state, self(), sin(yaw), -cos(yaw), 3);
    for (const b of state.bots)
      if (b.hp && b.f === self().f)
        clearance = Math.min(
          clearance,
          Math.max(0.35, Math.hypot(pos.x - b.x, pos.z - b.z) - 0.48),
        );
    torch.intensity = Math.min(
      10,
      2.1 * clearance * clearance,
      5 * eyeY * eyeY,
    );
    torch.intensity *= 0.12 * power;
    tubes.sort((a, b) => a.distanceToSquared(pos) - b.distanceToSquared(pos));
    localLights.forEach((lamp, i) => {
      const source = tubes[i];
      lamp.position.copy(source);
      lamp.color.setHex(
        [
          0, 0x86e9ff, 0xd2fff9, 0x959bff, 0xffaa74, 0xb3ed94, 0x68bbad,
          0x919ca9, 0xff6a28, 0xff9833,
        ][player.f],
      );
      lamp.intensity =
        power * 16 * Math.max(0, Math.min(1, (7 - source.distanceTo(pos)) / 2));
    });
  }
  if (player.trip?.stairs) updateStreet.submit();
  landingView(self());
  if (!player.trip?.stairs) {
    culling.begin(
      camera,
      player.f,
      state.lifted,
      player.f ? indoorCells : outdoorCells,
    );
    if (!player.f) updateStreet.submit();
    for (const n of figures.values()) {
      if (!n.root.visible) continue;
      const scale = n.root.scale.x;
      // Preserve silhouettes of fallen bodies and the reach of large creatures.
      const radius = n.fall ? 2.3 : n.animate ? 1.9 : 1.55;
      culling.object(
        n.root,
        radius * scale,
        (n.animate ? 3.5 : 2.08) * scale,
        n.casts ? 22 : 0,
        n.lamp,
      );
    }
    for (const item of loot.values()) culling.object(item, 0.8, 1.3);
    darkness(
      player.f ? underground : scene,
      state,
      player,
      camera,
      dread.lit && mode !== "intro",
    );
  }
  try {
    renderer.render(
      self().trip?.stairs ? stairs : self().f ? underground : scene,
      camera,
    );
  } finally {
    culling.end();
  }
  renderer.autoClear = false;
  drawHand();
}
requestAnimationFrame(frame);
