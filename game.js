import { surface, shaft, atmosphere, garden } from "./atmosphere.js";
import { sound } from "./sound/audio.js";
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
let resolution = 1;
function resize(scale = resolution) {
  resolution = scale;
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setPixelRatio(
    resolution *
      Math.min(devicePixelRatio, 1320 / innerWidth, 768 / innerHeight),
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
    color: 0x304366,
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
    color: 0x57717a,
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
floor.receiveShadow = true;
const dome = new T.SphereGeometry(0.5, 12, 9);
const padded = new T.CapsuleGeometry(0.5, 0.52, 4, 10).scale(1, 1 / 1.52, 1);
// Regrouper les surfaces rigides en conservant les articulations animées.
const combinedMaterial = new T.MeshLambertMaterial({ vertexColors: true });
function batchRigid(node) {
  const rigid = node.children.filter(
    (m) => m.isMesh && m.material.isMeshLambertMaterial,
  );
  if (!rigid.length) return;
  const parts = rigid.map((m) => {
    m.updateMatrix();
    const geometry = m.geometry.clone().applyMatrix4(m.matrix);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let j = 0; j < colors.length; j += 3)
      m.material.color.toArray(colors, j);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    return geometry;
  });
  node.remove(...rigid);
  node.add(new T.Mesh(mergeGeometries(parts), combinedMaterial));
  parts.forEach((g) => g.dispose());
}
function agent(parent, guard = false) {
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 1.66, 0);
  const cloth = guard ? 0x505c52 : 0x442d36,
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
  if (guard) {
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
    glow(head, 0.09, 0.04, -0.2, 0.26, 0.21, 0xff6034, 0.91);
  } else {
    part(body, 0, 1.373, -0.157, 0.19, 0.28, 0.044, 0xf5ebda);
    part(body, 0, 1.32, -0.187, 0.054, 0.28, 0.02, 0xc38946);
    part(body, -0.145, 1.33, -0.177, 0.074, 0.022, 0.025, 0xf8e4ba);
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
      part(arm, s * 0.066, -0.112, 0, 0.036, 0.083, 0.117, 0xc5944d);
    }
    part(arm, 0, -0.133, 0, 0.165, 0.391, 0.196, cloth, padded);
    part(elbow, 0, -0.129, 0, 0.14, 0.331, 0.156, cloth, padded);
    part(elbow, 0, -0.265, 0, 0.137, 0.064, 0.142, dark);
    part(elbow, 0, -0.35, 0, 0.131, 0.178, 0.15, guard ? dark : skin, padded);
    if (guard && s > 0) {
      part(elbow, 0, -0.399, -0.076, 0.084, 0.266, 0.093, 0x13181f);
      part(elbow, 0, -0.381, -0.073, 0.089, 0.215, 0.062, 0x52636c);
    }
    limbs.push({ arm, leg, elbow, shin, s });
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
function walk(npc, dist, dt, look = 0) {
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
  npc.pose(npc.phase, npc.speed, npc.aim, look);
}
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
      if (
        o.material &&
        o.material !== combinedMaterial &&
        !materials.has(o.material.color?.getHex())
      )
        o.material.dispose();
    });
    scene.remove(stage);
  }
  stage = group(scene);
  scene.background = new T.Color(mission.color);
  weather.configure(index, mission.color);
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
  // Guérites surélevées et projecteurs du jardin.
  const posts = [];
  for (const s of [-1, 1]) {
    const x = s * 10.48,
      z = 2.05;
    posts.push([x, z]);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        box(x + i * 1.1, 2.7, z + j * 1.1, 0.13, 5.4, 0.13, 0x29353a);
        obstacles.push([x + i * 1.1, z + j * 1.1, 0.13, 0.13]);
      }
    box(x, 2.88, z, 2.65, 0.24, 2.65, 0x454d50);
    box(x, 5.35, z, 2.8, 0.22, 2.8, 0x1d282e);
    box(x, 4.14, z - 1.11, 2.28, 2.24, 0.15, 0x273b4a);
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
  const building = new T.Mesh(mergeGeometries(pieces), surface());
  building.castShadow = building.receiveShadow = true;
  stage.add(building);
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
  guards = [...mission.routes, ...posts.map(([x, z]) => [x, z, x, z])].map(
    ([x, z, b, d]) => {
      const tower = x === b && z === d;
      const g = agent(stage, true);
      g.root.position.set(x, tower ? 3 : 0, z);
      g.body.traverse((o) => {
        if (o.isMesh) o.castShadow = true;
      });
      const flare = glow(g.root, 0.33, 1.46, -1, 0.91, 0.91, 0xffae45, 1);
      flare.visible = false;
      const beam = new T.Mesh(
        new T.BufferGeometry(),
        new T.MeshBasicMaterial({
          color: 0xffae5c,
          transparent: true,
          opacity: 0.085,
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
      return {
        ...g,
        beam,
        x,
        z,
        b,
        d,
        t: 0,
        dir: 1,
        tower,
        flare,
        pulse: 0,
        cooldown: 0,
        lock: 0,
        rest: 0,
        angle: 0,
        shaft: shaft(stage, tower ? 0x9acfff : 0xffce88),
        pool: glow(
          stage,
          x,
          0.08,
          z,
          3,
          3,
          tower ? 0x87ceff : 0xffc371,
          0.37,
          true,
        ),
        origin: new V(),
        end: new V(),
      };
    },
  );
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
const pos = new V();
let yaw,
  pitch,
  low,
  taken,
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
// Le déplacement du doigt pilote directement l’angle, indépendamment du nombre d’images.
const hud = $("hud");
let swipe = null;
hud.onpointerdown = (event) => {
  if (!window.playing || swipe || event.target.closest("button, #move")) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  hud.setPointerCapture(event.pointerId);
};
hud.onpointermove = (event) => {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  swipe.x = event.clientX;
  swipe.y = event.clientY;
  const radiansPerPixel = (2 * pi) / (3 * innerWidth);
  yaw += dx * radiansPerPixel;
  pitch = clamp(pitch + dy * radiansPerPixel * 0.72, -1.15, 1.15);
};
hud.onpointerup =
  hud.onpointercancel =
  hud.onlostpointercapture =
    (event) => {
      if (swipe && swipe.id === event.pointerId) swipe = null;
    };

function crouch(value) {
  if (window.playing && low !== value) sound.stance();
  low = value;
  $("sneak").classList.toggle("on", low);
  $("sneak").textContent = low ? "SE LEVER" : "S’ACCROUPIR";
}
$("sneak").onclick = () => crouch(!low);
onkeydown = (e) => {
  keys[e.code] = 1;
  if (e.repeat) return;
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
  vip.wait = 0.65 + Math.random() * 0.95;
}
function target() {
  marker = group(stage);
  vip = agent(stage);
  vip.vip = true;
  vip.body.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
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
  const before = travel;
  vip.wait = Math.max(0, vip.wait - dt);
  if (!vip.wait)
    travel = Math.min(
      1,
      travel + dt * (0.18 + index * 0.024) * clamp((1 - travel) * 9, 0.28, 1),
    );
  vip.root.position.lerpVectors(room, nextRoom, travel);
  const targetAngle = Math.atan2(room.x - nextRoom.x, room.z - nextRoom.z);
  vip.root.rotation.y = turnToward(vip.root.rotation.y, targetAngle, dt, 4);
  walk(vip, (travel - before) * 6, dt, 0.23 * sin(seconds * 2.7));
  marker.position.copy(vip.root.position);
  if (travel === 1) {
    previousRoom = room;
    room = nextRoom;
    chooseNext();
  }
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
let flash;
function dress() {
  for (const child of hand.children) {
    if (child.material === combinedMaterial) child.geometry.dispose();
    if (child.isSprite) child.material.dispose();
  }
  hand.clear();
  const [name, sleeve, glove, metal] = styles[styleIndex];
  $("skin").textContent = "TENUE · " + name.toUpperCase() + " ›";
  const black = 0x141820;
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
  part(hand, 0, 0.014, -0.079, 0.075, 0.049, 0.245, black);
  part(hand, 0, 0.049, -0.08, 0.073, 0.052, 0.25, metal);
  part(hand, 0, 0.078, -0.084, 0.041, 0.009, 0.222, black);
  part(hand, 0, 0.088, -0.181, 0.009, 0.017, 0.013, 0x90ffd6);
  for (const s of [-1, 1]) {
    part(hand, s * 0.022, 0.088, 0.027, 0.02, 0.025, 0.027, black);
    part(hand, s * 0.022, 0.09, 0.042, 0.008, 0.008, 0.003, 0x95ffda);
    for (let j = 0; j < 7; j++)
      part(
        hand,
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
    part(hand, side * 0.037, 0.033, -0.131, 0.004, 0.012, 0.097, 0x29333c);
    part(hand, side * 0.036, 0.062, -0.08, 0.003, 0.003, 0.245, 0xb0bcc2);
    part(hand, side * 0.035, 0.001, -0.034, 0.009, 0.017, 0.041, 0x4c535c);
    for (let i = 0; i < 4; i++)
      part(
        hand,
        side * 0.038,
        0.047,
        -0.159 - i * 0.009,
        0.004,
        0.018,
        0.004,
        black,
      );
  }
  part(hand, 0, 0.052, 0.046, 0.048, 0.035, 0.005, 0x202631);
  part(hand, 0, 0.053, 0.05, 0.011, 0.011, 0.004, 0x7d848a, dome);
  part(hand, 0, 0.05, -0.109, 0.047, 0.061, 0.053, 0x374047);
  for (let i = 0; i < 3; i++)
    part(
      hand,
      -0.006,
      -0.047 - 0.021 * i,
      0.061,
      0.089,
      0.009,
      0.036,
      0x101821,
      padded,
    );
  part(hand, 0, 0.048, -0.215, 0.055, 0.05, 0.035, black);
  batchRigid(hand);
  flash = glow(hand, 0, 0.045, -0.265, 0.46, 0.39, 0xffba57, 1);
  flash.visible = false;
}
$("skin").onclick = () => {
  styleIndex = (styleIndex + 1) % styles.length;
  dress();
  try {
    localStorage.tenue = styleIndex;
  } catch {}
};
dress();
let hp, ammo, reload, kick, hurt, hit, shock, eyeY, turn, tilt;
function updateHUD() {
  $("fill").style.width = hp * 20 + "%";
  $("fill").style.backgroundColor = hp <= 2 ? "#ff785f" : "#88efd7";
  $("health").textContent = "VIE  " + hp + " / 5";
  $("ammo").textContent = reload > 0 ? "RECHARGE…" : ammo + " / 8";
}
function interactable() {
  const dx = sin(yaw),
    dz = -cos(yaw);
  let selected = null,
    best = 24;
  for (const npc of [...guards, vip]) {
    if (npc.down) continue;
    const p = npc.root.position,
      x = p.x - pos.x,
      z = p.z - pos.z;
    const along = x * dx + z * dz;
    const h = eyeY - Math.tan(pitch) * along - p.y;
    const margin = 0.38 + Math.min(0.24, along * 0.022);
    if (
      along < -0.05 ||
      along > best ||
      Math.abs(x * dz - z * dx) > margin ||
      h < -0.06 ||
      h > 2.05
    )
      continue;
    if (ray(pos.x, pos.z, x, z, 1) < 1) continue;
    selected = npc;
    best = along;
  }
  return selected;
}
function act() {
  if (!window.playing || reload > 0) return;
  ammo--;
  kick = 0.16;
  sound.shot();
  weather.flash(
    new V(pos.x + 0.5 * sin(yaw), eyeY - 0.2, pos.z - 0.5 * cos(yaw)),
    12,
  );
  if (!ammo) reload = 1.35;
  updateHUD();
  const npc = interactable();
  if (!npc) {
    const x = sin(yaw),
      z = -cos(yaw);
    const dist = ray(pos.x, pos.z, x, z, 19);
    const y = eyeY - dist * Math.tan(pitch);
    if (dist < 19 && y > 0 && y < 3.2) {
      const point = new V(
        pos.x + x * (dist - 0.06),
        y,
        pos.z + z * (dist - 0.06),
      );
      sound.impact(point);
      weather.burst(point);
    }
    return;
  }
  npc.down = true;
  npc.fall = 0;
  hit = 0.21;
  if (npc.beam) {
    npc.beam.visible = false;
    npc.pool.visible = false;
    npc.shaft(npc.origin, npc.origin, 0, 0);
    npc.flare.visible = false;
  }
  // Choisir une direction de chute qui laisse de la place au corps.
  const p = npc.root.position;
  let best = -1;
  for (let i = 0; i < 8; i++) {
    const a = npc.root.rotation.y + (i * pi) / 4;
    const free = ray(p.x, p.z, sin(a), cos(a), 1.96, 0.21);
    if (free > best) {
      best = free;
      npc.fallAngle = a;
    }
  }
  npc.startAngle = npc.root.rotation.y;
  if (npc === vip) {
    taken = true;
    marker.position.set(mission.exit[0], 0, mission.exit[1]);
    marker.children[1].material.color.setHex(0x65ffac);
    marker.children[0].material.color.setHex(0x65ffac);
    glow(marker, 0, 0.035, 0, 4, 4, 0x65ffac, 0.9, true);
    sound.target();
  }
}
$("action").onpointerdown = act;
function animateCombat(dt) {
  kick = Math.max(0, kick - dt);
  hurt = Math.max(0, hurt - dt);
  hit = Math.max(0, hit - dt);
  shock = Math.max(0, shock - dt);
  if (reload > 0) {
    const before = reload;
    reload = Math.max(0, reload - dt);
    if (before > 1.08 && reload <= 1.08) sound.reload(1);
    if (before > 0.48 && reload <= 0.48) sound.reload(2);
    if (!reload) {
      ammo = 8;
      sound.reload(0);
      updateHUD();
    }
  }
  $("wound").style.opacity = hurt * 2;
  for (const npc of [...guards, vip]) {
    if (!npc.down || npc.fall >= 1) continue;
    if (npc.fall < 0.81 && npc.fall + dt / 0.74 >= 0.81)
      sound.fall(npc.root.position);
    npc.fall = Math.min(1, npc.fall + dt / 0.74);
    const t = npc.fall,
      k = t * t * (3 - 2 * t);
    npc.root.rotation.y = T.MathUtils.lerp(npc.startAngle, npc.fallAngle, k);
    npc.body.rotation.x = (k * pi) / 2;
    npc.body.position.y = 0.32 * k;
    npc.contact.scale.y = 1.04 + 1.9 * k;
    npc.contact.position.z = k * 0.75;
    for (const { arm, leg, s, shin, elbow } of npc.limbs) {
      shin.rotation.x *= 1 - k;
      elbow.rotation.x *= 1 - k;
      arm.rotation.x = 0.18 + 0.4 * sin(t * pi);
      arm.rotation.z = s * 0.48 * k;
      leg.rotation.x = 0.09 + 0.26 * sin(t * pi);
      leg.rotation.z = s * 0.15 * k;
    }
  }
}
function drawHand() {
  if (!window.playing && mode !== "intro" && mode !== "pause") return;
  eye.aspect = camera.aspect;
  eye.updateProjectionMatrix();
  const k = kick / 0.16,
    q = sin((pi * reload) / 1.35);
  hand.position.set(
    0.209 + 0.006 * sin(step),
    -0.203 + 0.005 * cos(step * 2) - q * 0.14,
    -0.622 + 0.054 * k,
  );
  hand.rotation.set(0.035 + 0.23 * k - 0.45 * q, 0.27, 0.68 * q);
  flash.visible = kick > 0.089;
  renderer.clearDepth();
  renderer.render(overlay, eye);
}
function fireBack(g, distance) {
  g.cooldown = 0.84 + Math.random() * 0.54;
  g.pulse = 0.125;
  g.flare.visible = true;
  sound.shot(g.root.position);
  weather.flash(g.origin, 8);
  const chance = clamp(
    0.42 -
      distance * 0.021 -
      (low ? 0.08 : 0) -
      (Math.hypot(move.x, move.y) > 0.3 ? 0.055 : 0),
    0.12,
    0.4,
  );
  if (Math.random() < chance && shock <= 0 && hp > 0) {
    sound.hit();
    hp--;
    hurt = 0.45;
    shock = 0.48;
    updateHUD();
  } else sound.miss();
}
function load(n) {
  index = n;
  mission = missions[n];
  build();
  marker = null;
  taken = false;
  target();
  yaw = 0;
  pitch = 0.035;
  step = reload = kick = hurt = hit = shock = turn = tilt = 0;
  hp = 5;
  ammo = 8;
  eyeY = 1.62;
  updateHUD();
  $("wound").style.opacity = 0;
  crouch(false);
  pos.set(0, 0, 11.44);
  sound.reset(mission, index, pos, ray);
  $("zone").textContent = "0" + (n + 1) + " / " + mission.name.toUpperCase();

  $("alert").textContent = "REPÉRÉ";
  $("alert").hidden = true;
  patrol(0);
}
function panel(state) {
  mode = state;
  sound.state(state);
  window.playing = state === "play";
  $("menu").hidden = window.playing;
  $("hud").hidden = !window.playing;
  $("move").reset();
  swipe = null;
  for (const key in keys) keys[key] = 0;
  if (window.playing) return;
  const last = index === 2;
  const content = {
    intro: [
      "VEILLE",
      "Agent, infiltre la maison. La cible mobile porte un losange jaune.<br>Vise et touche Tirer. Rejoins ensuite la sortie verte.",
      "INFILTRER　›",
    ],
    pause: [
      "PAUSE",
      "Stick gauche pour avancer. Glisse sur l’écran pour regarder.<br>Tir par appui, recharge automatique. Résiste à quatre impacts.",
      "REPRENDRE",
    ],
    caught: [
      "ÉCHEC",
      "Tu as reçu cinq impacts.<br>Les murs et les haies bloquent les tirs.",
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
    if (g.down) continue;
    const a = g.b - g.x,
      b = g.d - g.z,
      len = Math.hypot(a, b) || 1;
    const previous = g.t;
    g.rest = Math.max(0, g.rest - dt);
    if (dt > 0 && !g.tower && !g.lock && !g.rest) {
      const remaining = (g.dir > 0 ? 1 - g.t : g.t) * len;
      const speed = (1.45 + index * 0.17) * clamp(remaining * 1.55, 0.25, 1);
      g.t += (dt * g.dir * speed) / len;
      if (g.t >= 1 || g.t <= 0) {
        g.t = clamp(g.t, 0, 1);
        g.rest = 1.85 + Math.random() * 0.95;
        g.dir *= -1;
      }
    }
    const x = g.x + a * g.t,
      z = g.z + b * g.t;
    g.root.position.set(x, g.tower ? 3 : 0, z);
    const dx = pos.x - x,
      dz = pos.z - z,
      r = Math.hypot(dx, dz);
    const turn = g.rest > 1.4 ? -g.dir : g.dir;
    const sweep = g.tower
      ? -Math.sign(x) * (2.06 + 0.54 * sin(seconds * 0.65))
      : Math.atan2(a * turn, -b * turn);
    const heading = g.lock ? g.angle : sweep;
    g.angle = dt ? turnToward(g.angle, heading, dt) : heading;
    const reach = g.tower ? 12 : 10.4;
    const half = g.tower ? 0.46 : 0.76;
    const scan =
      g.rest > 0 ? 0.38 * sin(seconds * 3.1) : 0.09 * sin(seconds * 1.54);
    const gaze = g.angle + scan;
    const facing = dx * sin(gaze) - dz * cos(gaze) > r * cos(half);
    const found =
      dt > 0 &&
      r < reach * (low ? 0.73 : 1) &&
      (facing || g.lock > 0 || (!g.tower && r < 1.6)) &&
      ray(x, z, dx, dz, 1) >= 1;
    if (found && !g.lock) sound.alert(g);
    if (!found && g.lock > 0 && g.lock <= dt) sound.alert(g, true);
    g.lock = found ? 0.8 : Math.max(0, g.lock - dt);
    if (found) g.angle = turnToward(g.angle, Math.atan2(dx, -dz), dt, 10);
    g.root.rotation.y = -g.angle;
    g.aim += ((found ? 1 : 0) - g.aim) * (1 - Math.exp(-dt * 21));
    walk(g, Math.abs(g.t - previous) * len, dt, found ? 0 : -scan);
    g.pulse = Math.max(0, g.pulse - dt);
    g.flare.visible = g.pulse > 0;
    g.cooldown = Math.max(0, g.cooldown - dt);
    if (found) {
      g.limbs[1].arm.rotation.x -=
        Math.atan2(g.root.position.y, Math.max(0.5, r)) * g.aim;
      if (g.cooldown <= 0) fireBack(g, r);
    }
    const bearing = g.angle + (found ? 0 : scan);
    const range = reach * (low ? 0.73 : 1);
    const beamLength = g.tower
      ? Math.min(range, Math.max(3, 14 * Math.max(0.2, -cos(bearing) + 0.3)))
      : ray(x, z, sin(bearing), -cos(bearing), range);
    g.origin.set(
      x + (g.tower ? sin(bearing) * 0.84 : 0),
      g.root.position.y + (g.tower ? 2.08 : 1.32),
      z,
    );
    g.end.set(
      x + sin(bearing) * beamLength,
      0.06,
      z - cos(bearing) * beamLength,
    );
    g.shaft(
      g.origin,
      g.end,
      beamLength * (g.tower ? 0.235 : 0.125),
      g.tower ? 0.53 : 0.21,
    );
    g.pool.position.copy(g.end);
    g.pool.scale.set(beamLength * 0.53, beamLength * 0.53, 1);
    const attr = g.beam.geometry.attributes.position;
    let px, pz;
    for (let i = 0; i <= 24; i++) {
      const angle = bearing + (i / 12 - 1) * half,
        dx = sin(angle),
        dz = -cos(angle);
      const r = ray(x, z, dx, dz, reach * (low ? 0.73 : 1));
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
    g.beam.material.color.setHex(found ? 0xff3220 : 0xffae5c);
    seen ||= found;
  }
  return seen;
}
function tick(dt) {
  const key = (k) => keys[k] || 0;
  const smooth = 1 - Math.exp(-22 * dt);
  turn += (key("ArrowRight") - key("ArrowLeft") - turn) * smooth;
  tilt += (key("ArrowDown") - key("ArrowUp") - tilt) * smooth;
  eyeY += ((low ? 1.02 : 1.62) - eyeY) * (1 - Math.exp(-12 * dt));
  yaw += turn * dt * 2.55;
  pitch = clamp(pitch + tilt * dt * 1.32, -1.15, 1.15);
  const x = move.x + key("KeyD") - key("KeyA") - key("KeyQ"),
    f = -move.y + key("KeyW") + key("KeyZ") - key("KeyS");
  const len = Math.hypot(x, f),
    speed = ((low ? 1.95 : 3.85) * dt) / Math.max(1, len);
  const dx = (cos(yaw) * x + sin(yaw) * f) * speed,
    dz = (sin(yaw) * x - cos(yaw) * f) * speed;
  const oldX = pos.x,
    oldZ = pos.z;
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
  const moved = Math.hypot(pos.x - oldX, pos.z - oldZ);
  step += moved * 2.8;
  sound.listen(yaw, moved, low);
  const seen = patrol(dt);
  sound.update(hp, seen, guards);
  if ($("alert").hidden === seen) $("alert").hidden = !seen;
  if (!hp) {
    panel("caught");
    return;
  }
  animateCombat(dt);
  advance(dt);
  nearby = interactable();
  $("action").classList.toggle("ready", !!nearby && !reload);
  $("dot").style.background = hit ? "white" : nearby ? "#ff7357" : "white";
  $("dot").style.transform = hit ? "scale(2.5)" : "none";
  const dist = pos.distanceTo(marker.position);
  const objective =
    (taken ? "Extraction" : "Cible mobile") + " · " + Math.ceil(dist) + " m";
  if ($("objective").textContent !== objective)
    $("objective").textContent = objective;
  if (taken && dist < 1.38) {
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
    if (g.down) continue;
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
  camera.position.set(pos.x, eyeY + sin(step * 2) * 0.008, pos.z);
  camera.rotation.order = "YXZ";
  camera.rotation.set(-pitch, -yaw, 0);

  if (mode === "intro") {
    camera.position.set(-2.2, 1.63, 14.4);
    camera.lookAt(-4.3, 2.3, 1);
  }
  marker.children[1].position.y =
    (taken ? 1.35 : 2.22) + 0.09 * sin(seconds * 3);
  marker.children[1].rotation.y = seconds * 2;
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
scene.add(
  new T.LineSegments(
    drops,
    new T.LineBasicMaterial({
      color: 0xbadbee,
      transparent: true,
      opacity: 0.085,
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
  const elapsed = (now - previous) / 1000;
  previous = now;
  seconds += dt;
  if (window.playing) tick(dt);
  view();
  const rainCount = weather.update(
    dt,
    seconds,
    elapsed,
    camera,
    window.playing,
  );
  drops.setDrawRange(0, rainCount * 2);
  if (rainCount) rainfall(dt);
  renderer.autoClear = true;
  renderer.render(scene, camera);
  renderer.autoClear = false;
  drawHand();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
