import { createVigilance } from "./vigilance.js";
import { createProtection, shields, proneHit } from "./protection.js";
import dialogue from "./sound/dialogue.json";
import {
  towers,
  towerZ,
  deckY,
  blindDistance,
  towerHit,
  beneathTower,
} from "./towers.js";
import { hamlets, building, litStreet } from "./village.js";
import layouts from "./layout.json";
export const knife = 7,
  scanner = 8;
export const guns = [
  ["Silencieux", 8, 0.96, 1, 0.29],
  ["Pistolet", 8, 1, 2, 0.26],
  ["Pompe", 5, 0.78, 2, 0.78],
  ["Mitrailleuse", 36, 0.73, 1, 0.47],
  ["Lance-grenades", 3, 0.67, 5, 1.1],
  ["Shrinker", 6, 0.94, 0, 0.52],
  ["Arc plasma", 50, 0.75, 3, 0.1],
  ["Couteau", 1, 1, 0, 0.54],
  ["Radar", 1, 1, 0, 0],
  ["Grenade", 3, 0.98, 0, 0.92],
];
export const transitionTime = 2,
  tinyDuration = 12 + 2 * transitionTime;
export function sizeOf(b) {
  if (!b.tiny) return 1;
  const factor = min(
    1,
    b.tiny / transitionTime,
    (tinyDuration - b.tiny) / transitionTime,
  );
  return 1 - 0.8 * max(0, factor);
}
export function lockedTransfer(p, key) {
  return (
    !!p.tiny &&
    /^(drop|gun[0-9]+|kit|ammo[0-9]+|vest|cache|take[0-9]+)$/.test(key)
  );
}
export const species = ["Chauve-souris", "Chien", "Loup-garou", "Serpent"];
export const landingZ = [-9.48, -8];
export const stairPitch = (progress, yaw) =>
  0.39 * cos(yaw) * min(1, progress * 6, (1 - progress) * 6);
export const exits = [
  [0, -9, 0, 1],
  [0, -36, 0, 2],
  [-6, -20, 1, 2, -26],
  [6, -20, 1, 2, -26],
  [-6, -37, 2, 3, -47],
  [6, -37, 2, 3, -47],
  [-6, -61, 3, 4, -69],
  [6, -61, 3, 4, -69],
  [0, -60, 3, 4, -80],
  [0, -17, 1, 3, -48],
  [-6, -32, 2, 5, -90],
  [0, -101, 5, 6, -112],
  [6, -128, 6, 7, -134],
  [-6, -150, 7, 8, -156],
  [0, -172, 8, 9, -178],
  [6, -193, 9, 2, -28],
];
export const cache = { x: 4, z: 14.25, f: 0 };
export const plaza = [
  [-4, -20, 5, 2],
  [4, -25, 6, 2],
];
export const annex = [
  [4, 14.7, 3, 0.32],
  [2.6, 13.95, 0.2, 1.5],
  [5.4, 13.95, 0.2, 1.5],

  [0, -40, 15, 0.5],
  [-7.5, -35, 0.5, 10],
  [7.5, -35, 0.5, 10],
  [-4.5, -30, 6, 0.45],
  [4.5, -30, 6, 0.45],
  ...plaza,
];
export const rooms = [
  [-10.3, -23, 0.6, 36],
  [10.3, -23, 0.6, 36],
  [0, -6, 20, 0.5],
  [0, -40, 20, 0.5],
  [0, -23, 20, 0.6],
];
export const gates = [];
for (const z of [-14, -31]) {
  for (const x of [-9, -3, 3, 9]) rooms.push([x, z, 2, 0.35]);
  for (const x of [-6, 0, 6]) gates.push([x, z, 4, 0.35]);
  for (const x of [-3, 3])
    for (const offset of [-3, 3]) rooms.push([x, z + offset, 0.4, 6]);
}
// Offset baffles leave a central passage and side alcoves in each gallery.
for (const [x, z, length] of [
  [-1.95, -11.6, 2.1],
  [1.95, -16.5, 2.1],
  [4, -17.8, 2],
  [-8.75, -10.6, 2.5],
  [-4.2, -28, 2.4],
  [1.92, -33.5, 2.16],
  [-8.6, -35, 2.8],
  [8.65, -34.9, 2.7],
])
  rooms.push([x, z, length, 0.34]);
export const sectors = [
  "Surface",
  "Maintenance",
  "Laboratoire",
  "Détention",
  "Bunker",
  "Vivarium",
  "Égouts",
  "Complexe oublié",
  "Réacteur",
  "Sanctuaire",
];
export const gateFloor = (i) => 1 + Math.floor(i / 3);
export const centers = [0, -14, -31, -54, -76, -98, -120, -142, -164, -186];
export const ducts = [];
for (const z of centers.slice(3)) {
  rooms.push(
    ...(z === -142
      ? [
          [-10.3, z - 1.6, 0.6, 16.8],
          [-10.3, z + 9.1, 0.6, 1.8],
          [-15, z + 7, 0.4, 6],
          [-12.7, z + 4, 4.6, 0.4],
          [-12.7, z + 10, 4.6, 0.4],
        ]
      : [[-10.3, z, 0.6, 20]]),
    [10.3, z, 0.6, 20],
    [0, z - 10, 21, 0.5],
    [0, z + 10, 21, 0.5],
  );
  for (const x of [-9, -3, 3, 9]) rooms.push([x, z, 2, 0.35]);
  for (const x of [-6, 0, 6]) gates.push([x, z, 4, 0.35]);
  rooms.push([3, z, 0.4, 12]);
  // Low service tunnel running through the left divider.
  if (z === -98) rooms.push([-3, z, 0.4, 12]);
  else rooms.push([-3, z - 1.6, 0.4, 8.8], [-3, z + 5.1, 0.4, 1.8]);
  if (z !== -98) rooms.push([-3, z + 2.83, 3, 0.06], [-3, z + 4.17, 3, 0.06]);
  if (z !== -98) ducts.push({ x: -3, z: z + 3.5, f: centers.indexOf(z) });
  if (z <= -120) {
    const f = centers.indexOf(z);
    for (const side of [-1, 1]) {
      if (f === 6)
        rooms.push([side * 8, z + 2, 4, 0.5], [side * 4.5, z - 4, 2.6, 0.5]);
      if (f === 7)
        rooms.push(
          [side * 5, z + 5, 3.55, 0.5],
          [side * 8, z - 3, 4, 0.5],
          [side * 5, z - 6, 3, 0.5],
        );
      if (f === 8) rooms.push([side * 6, z + 4, 2, 2], [side * 6, z - 4, 2, 2]);
      if (f === 9)
        for (const offset of [-5, -2, 2, 5])
          rooms.push([side * 8, z + offset, 1, 1]);
    }
  } else if (z === -98) {
    // Broken sight lines and two cross corridors behind the three gates.
    for (const side of [-1, 1]) {
      rooms.push(
        [side * 8.3, -94, 3.4, 0.65],
        [side * 4.25, -102, 2.5, 0.65],
        [side * 7.9, -105.4, 1.3, 1.3],
      );
    }
    rooms.push([-6, -92.65, 3, 0.44], [0, -94, 2, 0.65], [0, -103, 2, 0.65]);
  } else if (z === -54)
    for (const x of [-9, 9])
      for (const offset of [-6, -2, 2, 6]) rooms.push([x, z + offset, 2, 0.22]);
  else
    for (const x of [-6, 6])
      rooms.push([x, z - 3, 2, 0.55], [x, z + 3, 2, 0.55]);
}
// Only geometry on this floor participates in collision tests.
const floorBlocks = centers.map((z, f) =>
  rooms.filter(([, a, , d]) => Math.abs(a - z) <= 10 + d / 2),
);
export const lowSpace = (p) =>
  ducts.some(
    (v) =>
      v.f === p.f && Math.abs(v.x - p.x) < 1.86 && Math.abs(v.z - p.z) < 0.98,
  );
export const walls = [
  ...layouts.map((l, i) =>
    l.walls.slice(4).concat(annex, hamlets[i].boundary, hamlets[i].solids),
  ),
  rooms,
  rooms,
];
const { sin, cos, hypot, abs, min, max, atan2, PI } = Math;
const vigilance = createVigilance({
  turn,
  ray,
  move,
  coverDoor,
  swing,
  say,
  emit,
});
const protection = createProtection({
  ray,
  turn,
  move,
  swing,
  say,
  emit,
  sizeOf,
  unobstructed,
  walls,
});
const dist = (a, b) => (a.f === b.f ? hypot(a.x - b.x, a.z - b.z) : Infinity);
// Most patrol rays are only a step long. Cache fixed obstacles within
// four metres of each 8 m cell. Doors still use their live state.
const nearbyWalls = layouts.map(() => new Map());
function streetBlocks(level, p, dx, dz, maxD, r) {
  const blocks = walls[level];
  if (max(abs(dx), abs(dz)) * maxD + r > 4) return blocks;
  const x = Math.floor(p.x / 8) * 8 + 4,
    z = Math.floor(p.z / 8) * 8 + 4;
  const key = x * 1000 + z,
    cache = nearbyWalls[level];
  if (!cache.has(key))
    cache.set(
      key,
      blocks.filter(
        ([u, v, w, d]) => abs(u - x) <= 8 + w / 2 && abs(v - z) <= 8 + d / 2,
      ),
    );
  return cache.get(key);
}
export function ray(
  s,
  p,
  dx,
  dz,
  maxD = 40,
  r = 0,
  ignoreDoors = false,
  shot = null,
) {
  const ix = 1 / (dx || 1e-8),
    iz = 1 / (dz || 1e-8);
  if (shot && !p.f) maxD = towerHit(p, shot.eye, dx, shot.slope, dz, maxD);
  if (!p.f && !ignoreDoors && s.doors) {
    const leaves = hamlets[s.level].leaves;
    for (let i = 0; i < leaves.length; i++) {
      if (s.doors[i]) continue;
      const [x, z, w, d] = leaves[i].rect;
      const u = (x - p.x) * ix,
        v = (z - p.z) * iz,
        a = (w / 2 + r) * abs(ix),
        b = (d / 2 + r) * abs(iz);
      const t = max(0, u - a, v - b);
      if (t < maxD && t <= min(u + a, v + b)) maxD = t;
    }
  }
  const blocks = p.f
    ? floorBlocks[p.f]
    : streetBlocks(s.level, p, dx, dz, maxD, r);
  const small = p.inventory && sizeOf(p) < 0.29;
  const first = (p.f - 1) * 3;
  if (p.f)
    for (const obj of s.props || []) {
      if (
        (obj.kind === "vault" && (small || (shot && shot.eye < 0.56))) ||
        obj.kind === "duct" ||
        obj.f !== p.f ||
        obj.broken ||
        (obj.kind === "fuse" && !shot) ||
        (obj.kind === "table" && small && !shot)
      )
        continue;
      const w = obj.w * sizeOf(obj),
        d = obj.d * sizeOf(obj);
      const u = (obj.x - p.x) * ix,
        v = (obj.z - p.z) * iz,
        a = (w / 2 + r) * abs(ix),
        b = (d / 2 + r) * abs(iz);
      const t = max(0, u - a, v - b);
      if (t > min(u + a, v + b) || t >= maxD) continue;
      if (shot) {
        const h = shot.eye + shot.slope * t;
        if (
          h > obj.h * sizeOf(obj) ||
          h <
            (obj.kind === "fuse"
              ? 1
              : obj.kind === "table"
                ? 0.58 * sizeOf(obj)
                : 0)
        )
          continue;
      }
      maxD = t;
    }
  if (p.f)
    for (const vent of ducts)
      if (vent.f === p.f) {
        const u = (vent.x - p.x) * ix,
          v = (vent.z - p.z) * iz;
        const a = (1.5 + r) * abs(ix),
          b = (0.7 + r) * abs(iz);
        const t = max(0, u - a, v - b);
        if (
          t <= min(u + a, v + b) &&
          !(shot ? shot.eye + t * shot.slope < 0.55 : small)
        )
          maxD = min(t, maxD);
      }
  for (let i = 0; i < blocks.length + (p.f && !ignoreDoors ? 3 : 0); i++) {
    if (
      i >= blocks.length &&
      (s.lifted[first + i - blocks.length] >= 1 || (small && !shot))
    )
      continue;
    const [x, z, w, d] =
      i < blocks.length ? blocks[i] : gates[first + i - blocks.length];
    const u = (x - p.x) * ix,
      v = (z - p.z) * iz,
      a = (w / 2 + r) * abs(ix),
      b = (d / 2 + r) * abs(iz);
    const t = max(0, u - a, v - b);
    if (i >= blocks.length && shot && shot.eye + shot.slope * t < 0.39)
      continue;
    if (p.f === 3 && r > 0 && i === 0) {
      const edge = 8.08 - r;
      if (dx > 0) maxD = min(maxD, max(0, (edge - p.x) / dx));
      if (dx < 0) maxD = min(maxD, max(0, (-edge - p.x) / dx));
    }
    if (
      shot &&
      !p.f &&
      d === 1 &&
      w >= 2 &&
      z >= 5 &&
      z <= 10 &&
      shot.eye + shot.slope * (shot.slope >= 0 ? t : min(u + a, v + b)) > 1.84
    )
      continue;
    if (t <= min(u + a, v + b)) maxD = min(t, maxD);
  }
  return maxD;
}
const radius = (p) => (p.type === 3 ? 0.79 : 0.31);
function move(s, p, x, z) {
  if (x)
    p.x +=
      Math.sign(x) *
      max(0, ray(s, p, Math.sign(x), 0, abs(x), radius(p)) - 0.00001);
  if (z)
    p.z +=
      Math.sign(z) *
      max(0, ray(s, p, 0, Math.sign(z), abs(z), radius(p)) - 0.00001);
}
export const atAnnex = (p) =>
  p.hp && !p.f && p.z < -30.4 && p.z > -40 && abs(p.x) < 7;
const gun = (k) => ({ k, n: guns[k][1] });
export const masses = [1.15, 0.9, 3.3, 10.5, 5.1, 1.8, 5.4, 0.36, 0.55, 1.05],
  magMass = [0.21, 0.21, 0.4, 1.35, 1.05, 0.35, 0.85];
export const capacity = 12,
  maxKg = 18;
export const slots = (p) =>
  p.inventory.length + p.kits + p.mags.length + Number(!!p.armor);
export const kg = (p) =>
  p.inventory.reduce((n, w) => n + masses[w.k], 0) +
  p.kits * 0.48 +
  p.mags.reduce((n, k) => n + magMass[k], 0) +
  (p.armor ? 3 : 0);
// Old saves and dropped magazines can use either pistol ID.
const caliberOf = (k) => (k === 0 ? 1 : k);
const magazineIndex = (p, k) =>
  p.mags.findIndex((m) => caliberOf(m) === caliberOf(k));
export const reserve = (p, k) =>
  p.mags.filter((m) => caliberOf(m) === caliberOf(k === 9 ? 4 : k)).length *
    guns[k][1] +
  (k === 4 || k === 9
    ? p.inventory.reduce(
        (sum, w) => sum + (w.k === 9 && w !== p.inventory[0] ? w.n : 0),
        0,
      )
    : 0);
function fits(p, weight, extra = 1) {
  if (slots(p) + extra > capacity || kg(p) + weight > maxKg) {
    p.limit = slots(p) + extra > capacity ? "Sac plein" : "Trop lourd";
    return false;
  }
  return true;
}
function spill(s, p, contents) {
  for (const gun of contents.weapons)
    s.items.push({ uid: ++s.seq, x: p.x, z: p.z, f: p.f, kind: "gun", gun });
  for (const caliber of contents.mags)
    s.items.push({
      uid: ++s.seq,
      x: p.x,
      z: p.z,
      f: p.f,
      kind: "ammo",
      caliber,
    });
  for (let i = 0; i < contents.kits; i++)
    s.items.push({ uid: ++s.seq, x: p.x, z: p.z, f: p.f, kind: "med" });
}
export function world(level, mode, difficulty = 1) {
  const s = {
    level,
    difficulty,
    power: false,
    card: false,
    mode,
    t: 0,
    players: {},
    items: [],
    bots: [],
    activeFloors: {},
    props: [],
    events: [],
    lifted: gates.map(() => 0),
    open: gates.map(() => 0),
    winner: "",
    seq: 0,
    cases: true,
  };
  for (const [f, z] of centers.entries())
    if (f) {
      s.props.push({
        f,
        x: 2.66,
        z: z - 2.7,
        w: 0.23,
        d: 0.65,
        h: 1.9,
        kind: "fuse",
      });
      if (f >= 3 && f !== 5)
        s.props.push({
          f,
          x: -3,
          z: z + 3.5,
          w: 3,
          d: 1.4,
          h: 0.55,
          kind: "duct",
        });
      if (f === 7)
        s.props.push({
          f,
          x: -10.3,
          z: z + 7.5,
          w: 0.6,
          d: 1.4,
          h: 3.46,
          kind: "vault",
        });
      if (f === 2 || f === 7)
        s.props.push({
          f,
          x: -6,
          z: z - 2,
          w: 3.4,
          d: 0.12,
          h: 2.6,
          kind: "glass",
        });
      if (f === 4 || f === 7 || f === 9)
        s.props.push({
          f,
          x: f === 4 ? 6 : 0,
          z: f === 4 ? z - 5 : z - 4.8,
          w: 2.4,
          d: 1.2,
          h: 0.87,
          kind: "table",
        });
      if (f === 6 || f === 8)
        s.props.push({
          f,
          x: 0,
          z: z - 4.5,
          w: 0.83,
          d: 0.83,
          h: 1.35,
          kind: "drum",
        });
    }
  const bot = (type, f, path, hp, y = 0) =>
    s.bots.push({
      type,
      ...(["guard", "tower", "elite"].includes(type)
        ? { weapon: gun(1), clips: 2 }
        : {}),
      x: path[0][0],
      z: path[0][1],
      y,
      f,
      path,
      goal: 1,
      hp,
      a: 0,
      cd: 0,
      wait: 0,
      id: "b" + s.bots.length,
    });
  for (const [x, z, b, d] of layouts[level].routes.slice(
    0,
    difficulty === 0 ? 1 : undefined,
  ))
    bot(
      "guard",
      0,
      [
        [x, z],
        [b, d],
      ],
      2,
    );
  for (const x of towers) bot("tower", 0, [[x, towerZ]], 2, deckY);
  bot(
    "guard",
    0,
    [
      [-8, -27],
      [8, -27],
    ],
    2,
  );
  bot(
    "vip",
    4,
    [
      [-8, -83],
      [-4, -83],
      [-4, -84],
      [-8, -84],
    ],
    1,
  );
  bot(
    "elite",
    4,
    [
      [0, -72],
      [0, -82],
    ],
    4,
  );
  if (difficulty > 0)
    bot(
      "elite",
      4,
      [
        [8, -81],
        [8, -71],
      ],
      4,
    );
  if (difficulty === 2) {
    bot(
      "guard",
      0,
      [
        [9, -18],
        [-9, -18],
      ],
      2,
    );
    bot(
      "guard",
      0,
      [
        [6, -8],
        [-6, -8],
      ],
      2,
    );
    bot(
      "elite",
      4,
      [
        [-8, -82],
        [-8, -72],
      ],
      4,
    );
  }
  // The checkpoints stand clear of the lift exits and leave the centre route open.
  const sentries = [
    [-8, -74.7, -8, -71],
    [8, -74.7, 8, -71],
    [-1.6, -71, -1.6, -74.8],
    [1.6, -71, 1.6, -74.8],
    [-4.3, -74.7, -4.3, -70.5],
    [4.3, -74.7, 4.3, -70.5],
    [-1.45, -74.8, -1.45, -68],
    [1.45, -74.8, 1.45, -68],
  ];
  for (const [x, z, u, v] of sentries.slice(0, 4 + 2 * difficulty))
    bot(
      "elite",
      4,
      [
        [x, z],
        [u, v],
      ],
      4,
    );
  for (const [f, x, z, u, v] of [
    [1, 6, -15.5, 6, -11],
    [2, 1.7, -32, 1.7, -27],
    [3, -6, -55, -6, -50],
    [5, 6, -94, 6, -99],
  ])
    bot(
      "elite",
      f,
      [
        [x, z],
        [u, v],
      ],
      3,
    );
  bot(
    2,
    3,
    [
      [0, -56],
      [0, -51],
    ],
    7,
  );
  bot(
    1,
    3,
    [
      [6, -54.9],
      [6, -56],
    ],
    3,
  );
  bot(
    0,
    3,
    [
      [6, -51],
      [6, -53],
    ],
    1,
  );
  for (const [k, f, x, z] of [
    [0, 1, -6, -10],
    [0, 2, 6, -32],
    [1, 1, 6, -11],
    [1, 2, 0, -26],
    [2, 1, -6, -14.8],
    [2, 2, 0, -30.4],
  ]) {
    const b = f === 1 ? -14 : -31;
    bot(
      k,
      f,
      [
        [x, z],
        [x, b + Math.sign(z - b) * 1.1],
      ],
      [1, 3, 6][k],
    );
  }
  bot(
    3,
    2,
    [
      [6, -32.6],
      [6, -26],
      [6, -10],
      [6, -20],
    ],
    28,
  );
  for (const sign of [-1, 1]) {
    for (const [x, z, u, v] of [
      [6, -95.7, 4.3, -99.8],
      [8, -101, 7, -104],
      [1.8, -106, 1.8, -99.5],
    ]) {
      bot(
        3,
        5,
        [
          [x * sign, z],
          [u * sign, v],
        ],
        28,
      );
    }
  }
  bot(
    3,
    6,
    [
      [-5, -122],
      [-5, -119],
    ],
    30,
  );
  bot(
    1,
    6,
    [
      [6, -117],
      [6, -125],
    ],
    5,
  );
  bot(
    0,
    7,
    [
      [0, -138],
      [0, -145],
    ],
    2,
  );
  bot(
    2,
    7,
    [
      [-6, -140],
      [-6, -138],
    ],
    10,
  );
  bot(
    "elite",
    8,
    [
      [0, -160],
      [0, -166],
    ],
    5,
  );
  bot(
    2,
    8,
    [
      [-5, -166],
      [-5, -162],
    ],
    10,
  );
  bot(
    3,
    9,
    [
      [0, -188],
      [0, -182],
    ],
    85,
  );
  for (const [f, x, z, k] of [
    [0, -1.9, 13, 5],
    [0, 1.5, 13, 6],
    [1, 6, -18, 5],
    [2, -6, -36, 6],
    [5, -7.7, -91, 5],
    [5, -4.3, -91, 6],
    [5, 0, -92, "med"],
    [5, 8, -100, "med"],
    [5, 0, -106, 6],
    [5, -6, -106, 5],
    [1, -6, -17, "generator"],
    [1, 6, -12, "generator"],
    [3, -6, -52, "card"],
    [3, 6, -57, "card"],
    [3, 0, -57, "med"],
    [3, 6, -50, "ammo"],
    [4, 0, -73, "ammo"],
    [4, 6, -82, "med"],
    [0, 0, 13.4, "armor"],
    [1, 6, -9, "armor"],
    [2, 0, -33, "armor"],
    [3, -6, -58, "armor"],
    [4, 6, -71, "armor"],
    [5, -8, -100, "armor"],
    [0, 1, 11, 0],
    [0, -1, 11, 2],
    [0, 3, 12, 3],
    [0, -3, 12, 4],
    [1, -6, -11, 3],
    [2, 6, -34, 4],
    [0, 3, -34, 1],
    [1, 0, -11, "med"],
    [1, 6, -17, "ammo"],
    [2, -6, -34, "med"],
    [2, 0, -27, "ammo"],
    [0, 0, -2, "ammo"],
    [0, 0, -28, "med"],
    [7, -13, -135, 6],
    [7, -14, -134, "armor"],
    [7, -13, -136, "med"],
    [6, -7, -126, "med"],
    [7, 0, -148, 5],
    [8, 6, -172, "armor"],
    [9, -6, -193, 6],
    [9, 0, -193, "med"],
  ])
    s.items.push({
      uid: ++s.seq,
      x,
      z,
      f,
      kind: typeof k === "number" ? "gun" : k,
      gun: typeof k === "number" ? gun(k) : null,
    });
  for (const item of [...s.items])
    if (item.gun)
      s.items.push({
        uid: ++s.seq,
        kind: "ammo",
        caliber: item.gun.k,
        x: item.x + 0.43,
        z: item.z + 0.28,
        f: item.f,
      });
  addKnives(s);
  addVillage(s);
  return s;
}
// Also upgrades a 3.0 checkpoint without rebuilding or rerolling its old actors.
export function addKnives(s) {
  if (s.knives) return;
  s.knives = true;
  for (const [f, x, z] of [
    [0, 0, 10.55],
    [1, 2, -11],
    [0, 0, -34],
  ])
    s.items.push({ uid: ++s.seq, f, x, z, kind: "gun", gun: gun(knife) });
}
// Match the old four drop offsets and sequential IDs, never unrelated nearby gear.
export function restoreCases(s) {
  if (s.cases) return;
  s.cases = true;
  const layout = [
    ["gun", 0.54, 0],
    ["armor", -0.54, 0],
    ["ammo", 0, -0.55],
    ["ammo", 0, 0.55],
  ];
  for (const b of s.bots) {
    if (b.hp || b.clips !== 0) continue;
    const groups = new Map();
    for (const v of s.items) {
      if (v.caseId != null || v.f !== b.f) continue;
      const i = layout.findIndex(
        ([kind, x, z]) => kind === v.kind && v.x === b.x + x && v.z === b.z + z,
      );
      if (i < 0) continue;
      const id = v.uid - i;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(v);
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      for (const v of group)
        Object.assign(v, {
          caseId: group[0].uid,
          x: group[0].x,
          z: group[0].z,
        });
    }
  }
}
function expandVillage(s) {
  if (s.doors) return;
  s.doors = hamlets[s.level].leaves.map((d) =>
    Object.values(s.players).some((p) => dist(p, d) < 0.65) ? 1 : 0,
  );
  // Preserve casualties and equipment already dropped when upgrading a save.
  const sentry = s.bots.find((b) => b.id === "vnorth-1" && b.weapon);
  if (sentry) {
    sentry.loadout = 2;
    sentry.weapon = gun(2);
  }
  const veteran = [...s.bots]
    .reverse()
    .find((b) => b.f === 4 && b.weapon && b.type === "elite");
  if (veteran) {
    veteran.loadout = 3;
    veteran.weapon = gun(3);
    veteran.armor = 4;
  }
  const spawn = (id, path, k, type = "guard") => {
    const [x, z] = path[0];
    s.bots.push({
      id,
      path,
      x,
      z,
      y: 0,
      a: PI,
      f: 0,
      type,
      goal: 1,
      cd: 0,
      wait: 0,
      hp: k === 3 ? 5 : k === 2 ? 3 : type === 0 ? 1 : 2,
      ...(k
        ? { weapon: gun(k), clips: 2, loadout: k, armor: k === 3 ? 5 : 0 }
        : { den: true }),
    });
  };
  // Parallel lanes keep partners together in both directions.
  for (const side of [-1, 1])
    for (const offset of [0, 1.45]) {
      const x = side * (7.8 + offset);
      spawn(
        "abbey" + side + "-" + offset,
        [
          [x, -70],
          [x, -50],
        ],
        offset ? 1 : side === 1 ? 3 : 2,
      );
    }
  spawn(
    "porter",
    [
      [23, -54],
      [29, -54],
    ],
    2,
  );
  spawn(
    "sexton",
    [
      [-18, -60],
      [-13, -60],
    ],
    1,
  );
  spawn(
    "naveBat",
    [
      [0, -69],
      [0, -62],
    ],
    null,
    0,
  );
  spawn(
    "cloisterDog",
    [
      [-14, -52],
      [-14, -58],
    ],
    null,
    1,
  );
  spawn(
    "millDog",
    [
      [26, -67],
      [26, -59],
    ],
    null,
    1,
  );
  spawn(
    "hospiceBat",
    [
      [-26, -54],
      [-28, -55],
    ],
    null,
    0,
  );
  for (const [x, z, kind] of [
    [0, -72, "armor"],
    [-26, -58, "med"],
    [26, -63, "ammo"],
    [0, -49, "med"],
  ])
    s.items.push({ uid: ++s.seq, f: 0, x, z, kind });
}

function dropScanner(s, p) {
  const offset =
    [0.64, -0.64, 0].find((dx) => ray(s, p, dx, 0, 1, 0.12) >= 1) ?? 0;
  s.items.push({
    uid: ++s.seq,
    kind: "gun",
    gun: gun(scanner),
    x: p.x + offset,
    z: p.z,
    f: p.f,
  });
}
// The fragment ledger also marks worlds that already received their garrisons.
function reinforce(s) {
  if (s.fragments) return;
  const targets = s.bots.filter((b) => b.type === "vip");
  s.fragments = targets.filter((b) => !b.hp).map((b) => b.id);
  s.taken = s.fragments.length === 4;
  function post(id, path, k, extra = {}) {
    const [x, z] = path[0];
    const b = {
      id,
      path,
      x,
      z,
      y: 0,
      a: PI,
      f: 0,
      type: "guard",
      goal: 1,
      cd: 0,
      wait: 0,
      hp: k === 3 ? 5 : 3,
      ...(k
        ? { weapon: gun(k), clips: 2, loadout: k, armor: k === 3 ? 5 : 0 }
        : { type: 1 }),
      ...extra,
    };
    s.bots.push(b);
    return b;
  }
  for (const vip of targets) {
    if (!vip.hp) {
      dropScanner(s, vip);
      continue;
    }
    for (const dx of [-0.94, 0.94])
      for (const dz of [-0.65, 0.65]) {
        const path = vip.path.map(([x, z]) => [x + dx, z + dz]);
        post(
          "escort" + vip.id + ":" + dx + ":" + dz,
          path,
          dx * dz > 0 ? 3 : 2,
          {
            f: vip.f,
            type: "elite",
            escort: vip.id,
            offset: [dx, dz],
            hp: 6,
            armor: 5,
            clips: 4,
            a: atan2(dx, -dz),
          },
        );
      }
  }
  function ammo(x, z, caliber) {
    s.items.push({ uid: ++s.seq, kind: "ammo", caliber, x, z, f: 0 });
  }
  for (const { x, z, k, target } of hamlets[s.level].houses) {
    ammo(x - 1, z + 3.8, 1);
    ammo(x + 1, z + 3.8, k % 2 ? 3 : 2);
    if (!target && s.difficulty === 2)
      post(
        "inside" + k,
        [
          [x + 2, z - 2],
          [x - 2, z - 2],
          [x, z + 2],
        ],
        2,
      );
  }
  for (const side of [-1, 1]) {
    ammo(6 * side, -2, 1);
    ammo(6 * side, -8, side < 0 ? 2 : 3);
    const lane = (name, x, z, x2, z2, k, dog = false) => {
      const path = [
        [side * x, z],
        [side * x2, z2],
      ];
      const guard = post(name + side, path, k);
      if (dog) {
        const dx = 0.86 * side;
        post(
          "k9" + guard.id,
          path.map(([u, v]) => [u + dx, v]),
          0,
          {
            handler: guard.id,
            offset: [dx, 0],
            a: atan2(side * (x2 - x), z - z2),
          },
        );
      }
    };
    lane("cross", 18, -5.55, 29, -5.55, 1, side === 1 || s.difficulty > 0);
    lane("rear", 20, -19, 31, -19, 1);
    if (s.difficulty > 0) {
      lane("northRoad", 15, -41, 31, -41, 2, true);
      lane("orchard", 35, 6, 35, -14, 1);
      lane("square", 10, -18, 10, -26, 1);
    }
    if (s.difficulty === 2) {
      lane("outer", 35.6, -19, 35.6, -35, 1, true);
      lane("front", 22, 13, 31, 13, 2);
      lane("border", 12, -43, 6, -43, 1);
      lane("market", 11, -25, 11, -17, 2);
      lane("inner", 28, -2, 34, -2, 1);
    }
  }
}

function bark(s, b) {
  if (s.t < (b.barkAt || 0)) return;
  const clip = (b.barkIndex =
    ((b.barkIndex ?? Math.floor(Math.random() * 6)) + 1) % 6);
  b.barkAt =
    s.t +
    [0.57, 1.19, 0.94, 1.08, 1.07, 0.61][clip] +
    0.16 +
    Math.random() * 0.32;
  emit(s, "bark", b, 1);
  s.events[s.events.length - 1].bark = clip;
  for (const g of s.bots) {
    if (!g.hp || !g.weapon || g.trip || g.alert || g.watch || dist(g, b) > 16)
      continue;
    if (dist(g, b) > 8 && ray(s, g, b.x - g.x, b.z - g.z, 1) < 1) continue;
    investigate(s, g, b.id, b, "bark");
    // The handler recognises his own hound immediately.
    if (g.id === b.handler && g.noise.reason === "bark")
      g.noise.look = min(g.noise.look, s.t + 0.16);
    delete g.song;
  }
}

// Keep the escort on the leader's side of any wall, including through doorways.
function station(s, b, leader) {
  const [dx, dz] = b.offset;
  const reach = max(0, ray(s, leader, dx, dz, 1, radius(b)) - 0.04);
  return [leader.x + dx * reach, leader.z + dz * reach];
}

export function addVillage(s) {
  if (s.village) {
    expandVillage(s);
    reinforce(s);
    return;
  }
  s.village = true;
  const patrol = (id, path, isTarget = false) => {
    s.bots.push({
      id: "v" + id,
      type: isTarget ? "vip" : "guard",
      ...(isTarget ? {} : { weapon: gun(1), clips: 2 }),
      path,
      x: path[0][0],
      z: path[0][1],
      f: 0,
      y: 0,
      a: 0,
      hp: isTarget ? 1 : 2,
      cd: 0,
      wait: 0,
      goal: 1,
    });
  };
  for (const h of hamlets[s.level].houses) {
    const { x, z, side, k } = h;
    if (h.target)
      patrol(
        k,
        [
          [x - 2, z + 2],
          [x + 2, z + 2],
          [x + 2, z - 2],
          [x - 2, z - 2],
        ],
        true,
      );
    const loot = { x: x + 2.6 * side, z: z - 3.7, f: 0, uid: ++s.seq };
    s.items.push({
      ...loot,
      ...(k === 0
        ? { kind: "gun", gun: gun(0) }
        : k === 4
          ? { kind: "med" }
          : k === 5
            ? { kind: "armor", points: 4 }
            : { kind: "ammo", caliber: k === 2 ? 0 : 1 }),
    });
  }
  for (const side of [-1, 1]) {
    patrol("lane" + side, [
      [side * 17, 8],
      [side * 17, -16],
      [side * 17, -8],
    ]);
    if (s.difficulty > 0)
      patrol("north" + side, [
        [side * 21, -21],
        [side * 15, -21],
        [side * 15, -32],
      ]);
    if (s.difficulty > 1)
      patrol("alley" + side, [
        [side * 35, -35],
        [side * 35, 9],
      ]);
  }
  s.taken = false;
  expandVillage(s);
  reinforce(s);
}
const spawn = (p, s) => {
  const slot = p.slot;
  Object.assign(p, {
    x:
      s.mode === "combat"
        ? [0, 9, -9, 0, 8, -8][slot]
        : [0, 0.8, -0.8, 1.6, -1.6, 0][slot],
    z:
      s.mode === "combat"
        ? [12, -17, -17, -38, 12, 12][slot]
        : slot === 5
          ? 12.42
          : 11.44,
    f: 0,
    stamina: 1,
    tiny: 0,
    crushed: false,
    running: false,
    tired: false,
    hp: 5,
    shield: 1.6,
    reload: 0,
    burst: 0,
    trip: null,
    respawn: 0,
  });
};
export function join(s, id, name, color) {
  const slot = [0, 1, 2, 3, 4, 5].find(
    (i) => !Object.values(s.players).some((p) => p.slot === i),
  );
  const p = (s.players[id] = {
    slot,
    id,
    name,
    color,
    inventory: [{ ...gun(1), starter: true }],
    mags: [1, 1, 1],
    armor: 0,
    kits: 1,
    score: 0,
    a: 0,
    pitch: 0,
    cd: 0,
  });
  spawn(p, s);
  return p;
}
export function context(s, p) {
  let best = 1.48,
    choice = "";
  exits.forEach(([x, z, a, b], i) => {
    if (i === 0) return;
    if (a === 9 && p.f === 2) return;
    const d = hypot(p.x - x, p.z - (p.f === b ? (exits[i][4] ?? z) : z));
    if ((p.f === a || p.f === b) && d < best) {
      best = d;
      choice = "lift" + i;
    }
  });
  s.items.forEach((v, i) => {
    const d = dist(p, v);
    if (
      v.kind === "fragment" &&
      d < 1.48 &&
      ray(s, p, v.x - p.x, v.z - p.z, 1) >= 1
    ) {
      best = -1;
      choice = "item" + i;
    }
    if (
      (d < best || (v.kind === "pack" && d <= best)) &&
      ray(s, p, v.x - p.x, v.z - p.z, 1) >= 1
    ) {
      best = d;
      choice = "item" + i;
    }
  });
  if (
    best >= 0 &&
    !p.inventory.length &&
    dist(p, cache) < 1.48 &&
    ray(s, p, cache.x - p.x, cache.z - p.z, 1) >= 1
  )
    return "cache";
  if (!p.f)
    hamlets[s.level].leaves.forEach((door, i) => {
      const d = dist(door, p);
      if (d < best && ray(s, p, door.x - p.x, door.z - p.z, 1, 0, true) >= 1) {
        best = d;
        choice = "door" + i;
      }
    });
  return choice;
}
function emit(s, kind, p, k) {
  s.events.push({
    kind,
    x: p.x,
    z: p.z,
    f: p.f,
    y: p.y || 0,
    id: p.id,
    k,
    tiny: p.tiny ? sizeOf(p) : undefined,
  });
}
function ride(s, p, i) {
  const [x, z, a, b] = exits[i];
  p.trip = {
    f: p.f === a ? b : a,
    secret: i >= 8,
    left: 1.65,
    x,
    z: p.f === a ? (exits[i][4] ?? z) : z,
  };
  emit(s, "lift", p, i);
}
export function locked(s, p, i) {
  if (p.f !== exits[i][2]) return "";
  if (i >= 4 && !s.power) return "Générateur requis • A";
  if (i >= 6 && i <= 8 && !s.card) return "Carte requise • C";
  return "";
}
export function inReach(s, p, v) {
  return dist(p, v) <= 1.48 && ray(s, p, v.x - p.x, v.z - p.z, 1) >= 1;
}
export function interact(s, p, key) {
  if (!p.hp || p.trip || s.winner) return;
  use(s, p, key);
}
function swing(s, i, open) {
  const door = hamlets[s.level].leaves[i];
  if (
    !open &&
    [...s.bots, ...Object.values(s.players)].some(
      (p) =>
        p.hp &&
        !p.f &&
        abs(p.x - door.x) < door.rect[2] / 2 + 0.34 &&
        abs(p.z - door.z) < door.rect[3] / 2 + 0.34,
    )
  )
    return;
  s.doors[i] = Number(open);
  emit(s, "hinge", door);
}
// Throw a loose casing. A downward aim shortens the throw. Stop on the
// near side of a wall so a closed door can never deliver a lure behind it.
function toss(s, p) {
  if (p.tiny || p.lureAt > s.t) return;
  const dx = sin(p.a),
    dz = -cos(p.a);
  const reach =
    p.pitch > 0 ? min(9, (p.low ? 1 : 1.55) / Math.tan(p.pitch)) : 9;
  const d = max(0, ray(s, p, dx, dz, reach) - 0.12);
  const pending = (s.casings ??= []);
  pending.push({ x: p.x, z: p.z, f: p.f, dx, dz, d, at: s.t + 0.12 + d / 18 });
  p.lureAt = s.t + 12;
  emit(s, "toss", p);
}
function landCasings(s) {
  const pending = s.casings;
  if (!pending?.length) return;
  for (let i = pending.length - 1; i >= 0; i--) {
    const t = pending[i];
    if (t.at > s.t) continue;
    pending.splice(i, 1);
    const d = max(0, ray(s, t, t.dx, t.dz, t.d + 0.12) - 0.12);
    const point = { x: t.x + t.dx * d, z: t.z + t.dz * d, f: t.f };
    emit(s, "clink", point);
    for (const g of s.bots) {
      if (
        !g.hp ||
        !g.weapon ||
        g.trip ||
        g.alert ||
        g.watch ||
        dist(g, point) > 10
      )
        continue;
      if (
        g.noise?.until > s.t &&
        ["shot", "body", "help"].includes(g.noise.reason)
      )
        continue;
      if (dist(g, point) > (unobstructed(s, g, point) ? 10 : 3.5)) continue;
      investigate(s, g, "casing", point, "lure");
      delete g.song;
    }
  }
}
// Discovery is persistent. Only a witness with a clear view can start a
// local radio call. Nobody learns the attacker's ID or current position.
// Speech is emitted by the simulation. Clients hear the same words, from
// the actor who actually witnessed the event, subject to local acoustics.
function say(s, b, topic) {
  if (!b.hp || !b.weapon || b.trip || !topic) return;
  const urgent = [
    "blast",
    "north",
    "south",
    "east",
    "west",
    "copy",
    "answer",
    "down",
    "flank",
    "escort",
    "hold",
    "replace",
    "crossfire",
    "reroute",
    "hit",
    "fear",
    "body",
    "vip",
    "split",
  ].includes(topic);
  if (!urgent && b.speakAt > s.t) return;
  const recent = (s.calls ??= []);
  if (
    recent.some((c) => dist(c, b) < 16 && s.t - c.time < (urgent ? 1.2 : 2.55))
  )
    return;
  const count = dialogue[topic].length;
  let take = Math.floor(Math.random() * count);
  if (b.lastLine === topic + take) take = (take + 1) % count;
  b.lastLine = topic + take;
  b.speakAt = s.t + 5.2;
  b.quietUntil = s.t + 17;
  delete b.song;
  recent.push({ time: s.t, x: b.x, z: b.z, f: b.f });
  emit(s, "speech", b);
  const event = s.events[s.events.length - 1];
  event.line = b.lastLine;
  if (["listen", "answer", "again", "alone", "missing"].includes(topic))
    event.soft = true;
  event.link = [
    "north",
    "south",
    "east",
    "west",
    "copy",
    "flank",
    "reroute",
    "replace",
    "crossfire",
    "split",
    "door",
    "search",
    "body",
    "vip",
    "contact",
    "lost",
    "shot",
    "dog",
  ].includes(topic);
  return true;
}

// Pick a spot beside a jamb, on the guard's side. Never cross a closed
// door to reach it, or use the hidden player's location to choose a door.
function coverDoor(s, g, body) {
  if (g.f) return;
  const doors = hamlets[s.level].leaves
    .filter((d) => dist(d, body) < 8 && dist(d, g) < 10)
    .sort((a, b) => dist(a, g) - dist(b, g));
  for (const d of doors) {
    const side = ((d.vertical ? g.x - d.x : g.z - d.z) >= 0 ? 1 : -1) * 0.86;
    for (const sign of [-1, 1]) {
      const flank = sign * (d.width / 2 + 0.38);
      const x = d.x + (d.vertical ? side : flank),
        z = d.z + (d.vertical ? flank : side);
      if (ray(s, g, x - g.x, z - g.z, 1, 0.33) >= 1)
        return { x, z, faceX: d.x, faceZ: d.z, door: true };
    }
  }
}

function sweepSpot(s, g, point, offset) {
  // Probe short sectors from the evidence. Keep searchers off the same tile.
  let best = 0,
    goal;
  for (let i = 0; i < 8; i++) {
    const a = offset + (i * PI) / 4,
      dx = sin(a),
      dz = -cos(a);
    const reach = ray(s, point, dx, dz, 4.6, 0.34) - 0.18;
    const score = reach * (1 - 0.07 * i);
    if (reach > 1 && score > best) {
      best = score;
      goal = {
        x: point.x + dx * reach,
        z: point.z + dz * reach,
        faceX: point.x + dx * (reach + 1),
        faceZ: point.z + dz * (reach + 1),
      };
    }
  }
  return goal || { x: point.x, z: point.z, faceX: g.x, faceZ: g.z };
}
function organize(s, guards, witness, body) {
  const nearby = guards
    .filter(
      (g) =>
        g !== witness &&
        !g.alert &&
        !g.watch &&
        !g.panic &&
        !g.fear &&
        dist(g, witness) < 13 &&
        !(g.plan?.until > s.t),
    )
    .sort((a, b) => dist(a, body) - dist(b, body));
  const team = nearby.filter((g) => g.type !== "tower").slice(0, 2);
  say(s, witness, body.type === "vip" ? "vip" : team.length ? "split" : "body");
  const point = { x: body.x, z: body.z, f: body.f };
  let cover;
  for (const g of [witness, ...nearby]) {
    investigate(s, g, "body", point, "body");
    delete g.song;
    g.quietUntil = s.t + 28;
    if (g.type === "tower" || g.noise?.reason !== "body") continue;
    const i = team.indexOf(g);
    if (g !== witness && i < 0) continue;
    const goal = i >= 0 && !cover ? coverDoor(s, g, body) : null;
    if (goal) cover = true;
    const offset =
      atan2(body.x - witness.x, witness.z - body.z) + (i + 1) * 2.1;
    g.plan = {
      ...(goal || sweepSpot(s, g, point, offset)),
      until: s.t + (goal ? 18 : 13),
      begin: s.t + (i < 0 ? 2.3 : 1.05),
      reply: i === 0 ? s.t + 3 : null,
    };
  }
}
function guardPlan(s, b, dt) {
  const plan = b.plan;
  if (!plan) return false;
  if (
    s.t >= plan.until ||
    b.alert ||
    b.watch ||
    b.panic ||
    b.fear ||
    (b.noise?.until > s.t && !["body", "sweep"].includes(b.noise.reason))
  ) {
    delete b.plan;
    if (b.noise?.reason === "sweep") b.noise = null;
    return false;
  }
  if (s.t < plan.begin) return false;
  if (plan.reply && s.t >= plan.reply) {
    say(s, b, plan.door ? "door" : "search");
    plan.reply = null;
  }
  if (hypot(plan.x - b.x, plan.z - b.z) < 0.32) {
    b.noise = null;
    const a =
      atan2(plan.faceX - b.x, b.z - plan.faceZ) +
      (plan.door ? 0.13 : 1.45) * sin(s.t * 1.35);
    turn(b, b.x + sin(a), b.z - cos(a), dt);
    return true;
  }
  if (b.noise?.reason !== "sweep") {
    b.via = null;
    b.noise = { reason: "sweep", x: plan.x, z: plan.z, until: plan.until };
  }
  return false;
}

function reportBodies(s) {
  if (s.nextScan > s.t) return;
  s.nextScan = s.t + 0.25;
  if (s.incidents?.length)
    s.incidents = s.incidents.filter((a) => a.until > s.t);
  const guards = s.bots.filter((b) => b.hp && b.weapon && !b.trip);
  for (const body of s.bots) {
    if (
      body.hp ||
      body.reported ||
      !["guard", "elite", "vip"].includes(body.type)
    )
      continue;
    const point = { x: body.x, z: body.z, f: body.f, spotY: 0.18 };
    const witness = guards.find(
      (g) =>
        !g.alert &&
        !g.watch &&
        !g.fear &&
        !g.panic &&
        dist(g, body) < 8 &&
        cos(atan2(body.x - g.x, g.z - body.z) - g.a) > cos(sightAngle(g)) &&
        unobstructed(s, g, point),
    );
    if (!witness) continue;
    body.reported = true;
    vigilance.remember(s, body);
    if (body.escort) {
      for (const g of guards)
        if (g.escort === body.escort && dist(g, witness) < 13 && !g.duty)
          g.contact = { ...point, id: body.id, at: s.t };
    }
    emit(s, "report", witness);
    organize(s, guards, witness, body);
  }
}
function use(s, p, key) {
  if (p.reload || p.burst || (p.trip && !(p.trip.stairs && key === "swap")))
    return;
  p.limitUntil = s.t + 1.6;
  p.limit = "";
  if (lockedTransfer(p, key)) {
    p.limit = "Objets bloqués pendant la réduction";
    return;
  }
  const inv = p.inventory;
  if (key === "hand") {
    const i = p.mags.indexOf(4);
    if (i < 0) return;
    p.mags.splice(i, 1);
    inv.unshift(gun(9));
    return emit(s, "equip", p, 9);
  }
  if (key === "lure") return toss(s, p);
  if (key === "reduce" && inv[0]?.k === 5 && inv[0].n && !p.tiny && p.cd <= 0) {
    inv[0].n--;
    p.tiny = tinyDuration;
    p.cd = 0.52;
    emit(s, "shrink", p);
    return;
  }
  if (key === "swap" && inv.length > 1) {
    inv.push(inv.shift());
    return emit(s, "equip", p, inv[0].k);
  }
  const select = /^equip(\d+)$/.exec(key);
  if (select && inv[+select[1]]) {
    inv.unshift(inv.splice(+select[1], 1)[0]);
    return emit(s, "equip", p, inv[0].k);
  }
  if (key === "vest" && p.armor) {
    s.items.push({
      uid: ++s.seq,
      x: p.x,
      z: p.z,
      f: p.f,
      kind: "armor",
      points: p.armor,
    });
    p.armor = 0;
  }
  const slot = key === "drop" ? 0 : Number(/^gun(\d+)$/.exec(key)?.[1]);
  if (inv[slot]) {
    const [weapon] = inv.splice(slot, 1);
    weapon.starter = false;
    s.items.push({
      uid: ++s.seq,
      x: p.x,
      z: p.z,
      f: p.f,
      kind: "gun",
      gun: weapon,
    });
    return;
  }
  if (key === "kit" && p.kits) {
    p.kits--;
    s.items.push({ uid: ++s.seq, x: p.x, z: p.z, f: p.f, kind: "med" });
  }
  if (key === "heal" && p.kits && p.hp < 5) {
    p.kits--;
    p.hp = 5;
  }
  const mag = /^ammo(\d+)$/.exec(key);
  if (mag && p.mags.includes(+mag[1])) {
    const caliber = +mag[1];
    p.mags.splice(p.mags.indexOf(caliber), 1);
    s.items.push({
      uid: ++s.seq,
      x: p.x,
      z: p.z,
      f: p.f,
      kind: "ammo",
      caliber,
    });
  }
  const pick = /^take(\d+)$/.exec(key);
  const pinned = key === "cache" || /^(lift|door)[0-9]+$/.test(key);
  if (key !== "use" && !pick && !pinned) return;
  const idx = pick ? s.items.findIndex((v) => v.uid === Number(pick[1])) : -1;
  if (pick && (idx < 0 || !inReach(s, p, s.items[idx]))) return;
  const c = pick ? "item" + idx : context(s, p);
  if (pinned && c !== key) return;
  if (c.startsWith("door")) {
    const i = +c.slice(4);
    return swing(s, i, !s.doors[i]);
  }
  if (c.startsWith("lift")) {
    const i = +c.slice(4);
    if (locked(s, p, i)) return;
    return ride(s, p, i);
  }
  if (p.tiny && c && !c.startsWith("lift")) {
    p.limit = "Objets bloqués pendant la réduction";
    return;
  }
  if (c === "cache") {
    if (fits(p, masses[1])) {
      inv.push(gun(1));
      emit(s, "pickup", p, "gun");
    }
    return;
  }
  if (!c) return;
  const i = +c.slice(4),
    v = s.items[i];
  if (v.kind === "armor") {
    if (p.armor) {
      if (p.armor >= (v.points || 5)) return;
      [p.armor, v.points] = [v.points || 5, p.armor];
      return emit(s, "pickup", p, v.kind);
    }
    if (!fits(p, 3)) return;
    p.armor = v.points || 5;
  }
  if (v.kind === "pack") {
    if (p.armor) {
      s.items.push({
        uid: ++s.seq,
        x: p.x,
        z: p.z,
        f: p.f,
        kind: "armor",
        points: p.armor,
      });
      p.armor = 0;
    }
    spill(s, p, { weapons: inv, mags: p.mags, kits: p.kits });
    p.inventory = v.weapons;
    p.mags = v.mags;
    p.kits = v.kits;
  }
  if (v.kind === "med") {
    if (!fits(p, 0.48)) return;
    p.kits++;
  }
  if (v.kind === "generator") s.power = true;
  if (v.kind === "card") s.card = true;
  if (v.kind === "fragment") {
    if (!s.fragments.includes(v.owner)) s.fragments.push(v.owner);
    s.taken = s.fragments.length === 4;
  }
  if (v.kind === "ammo") {
    const k = v.caliber ?? inv.find((w) => w.k < knife)?.k;
    if (k === undefined || !fits(p, magMass[k])) return;
    p.mags.push(k);
  }
  if (v.kind === "gun") {
    if (!fits(p, masses[v.gun.k])) return;
    inv.unshift(v.gun);
  }
  emit(s, "pickup", p, v.kind);
  s.items.splice(i, 1);
}
// Distances are in the target's local metres. Aiming assistance expands
// the body, never the head. Heights follow the poses in game.js.
function impactZone(b, height, lateral, dx, dz, slope) {
  const scale = sizeOf(b);
  let y = height / scale;
  const x = lateral / scale;
  if (typeof b.type !== "number") {
    if (b.low) y = b.inventory ? y / 0.67 : y + 0.43;
    if (y > 1.94 || (y > 1.56 && abs(x) > 0.21)) return null;
    if (abs(x) <= 0.16 && y >= 1.51 && y <= 1.86)
      return b.weapon ? "helmet" : "head";
    if (y < 0.81 || (abs(x) > 0.25 && y < 1.54)) return "limb";
    return "body";
  }
  if (b.type === 0) {
    const center = b.resting ? 2.91 : b.chasing ? 1.49 : 1.91;
    if (abs(y - center) > 0.42) return null;
    if (abs(x) < 0.13 && abs(y - center) < 0.18) return "head";
    return abs(x) > 0.15 ? "limb" : "body";
  }
  // The head projects forwards, especially on the hound and cobra.
  const dog = b.type === 1,
    wolf = b.type === 2;
  const forward = dog ? 0.5 : wolf ? 0.32 : 0.48;
  const offsetX = sin(b.a) * forward,
    offsetZ = -cos(b.a) * forward;
  const headX = x + offsetX * dz - offsetZ * dx;
  const headY = y + slope * (offsetX * dx + offsetZ * dz);
  const pose = wolf && b.resting ? 0.59 : b.type === 3 && b.f === 6 ? 0.57 : 1;
  if (
    abs(headX) <= (dog ? 0.23 : wolf ? 0.32 : 0.43) &&
    abs(headY / pose - (dog ? 0.88 : wolf ? 1.98 : 2.5)) <=
      (dog ? 0.22 : wolf ? 0.32 : 0.35)
  )
    return "head";
  if (y / pose > (dog ? 1.17 : wolf ? 2.48 : 3.02)) return null;
  if (dog) return y < 0.4 ? "limb" : "body";
  if (wolf) return y / pose < 0.85 || abs(x) > 0.4 ? "limb" : "body";
  return y / pose < 0.62 ? "limb" : "body";
}

function damage(s, p, n, by, silent = false, zone, blast = false) {
  if (
    s.winner ||
    !p.hp ||
    (p.trip && !p.trip.stairs) ||
    (p.shield > 0 && by !== p)
  )
    return;
  const lethal = zone === "head" && typeof p.type !== "number";
  if (lethal) n = p.hp;
  else {
    n *= sizeOf(by);
    if (zone === "head") n *= 2;
    if (zone === "helmet") n *= 1.5;
    if (zone === "limb") n *= 0.5;
  }
  if (!lethal && p.armor > 0) {
    const blocked = min(n, p.armor);
    n -= blocked;
    p.armor = Math.round((p.armor - blocked) * 100) / 100;
  }
  p.hp = max(0, Math.round((p.hp - n) * 100) / 100);
  if (!blast && p.hp && p.weapon && by.inventory) {
    if (!p.fear && !p.escort) say(s, p, "hit");
    p.panic = { x: by.x, z: by.z, until: s.t + (p.escort ? 0.45 : 3), left: 3 };
    p.low = true;
    p.alert = true;
    p.cd = p.weapon.n && p.weapon.k !== 2 ? 0.16 : max(0.16, p.cd);
    investigate(s, p, by.id, by, "shot");
    delete p.song;
  }
  if (!silent) {
    emit(s, "hit", p, typeof by?.type === "number" ? by.type : -1);
    const event = s.events[s.events.length - 1];
    event.by = by?.id;
    if (zone) event.zone = zone;
    if (p.weapon && (!p.hp || s.t >= (p.painAt || 0))) {
      emit(s, "cry", p, p.hp ? 0 : 1);
      p.painAt = s.t + 1.25;
    }
  }
  if (p.hp) return;
  delete p.panic;
  p.low = false;
  if (p.trip?.stairs) {
    // Leave the pack on the nearest reachable landing.
    p.f = Number(p.trip.progress >= 0.5);
    p.z = landingZ[p.f] + (p.f ? -0.45 : 0.45);
    p.trip = null;
  }
  if (!silent) emit(s, "fall", p);
  if (p.inventory) delete p.track;
  if (p.weapon || p.type === "vip") {
    for (const g of s.bots)
      if (g.weapon && dist(g, p) < 14) {
        // No free detection on a silent kill. Suppress idle tunes only.
        delete g.song;
        g.quietUntil = s.t + 25;
      }
  }
  if (p.weapon) {
    // Stable container, independent pickup IDs even when two players loot together.
    const dx = [0.54, -0.54].find((x) => ray(s, p, x, 0, 1, 0.34) >= 1) ?? 0;
    const site = { caseId: s.seq + 1, f: p.f, x: p.x + dx, z: p.z };
    const drop = (item) => s.items.push({ ...site, uid: ++s.seq, ...item });
    drop({ kind: "gun", gun: p.weapon });
    drop({ kind: "armor", points: p.type === "elite" ? 3 : 2 });
    for (let i = 0; i < p.clips; i++)
      drop({ kind: "ammo", caliber: p.weapon.k });
    delete p.weapon;
    p.clips = 0;
  }
  if (p.type === "vip") {
    s.items.push({
      uid: ++s.seq,
      kind: "fragment",
      owner: p.id,
      x: p.x,
      z: p.z,
      f: p.f,
    });
    dropScanner(s, p);
    emit(s, "contract", p);
  }
  if (p.inventory) {
    if (s.mode === "solo" && (p.kits || p.inventory.length || p.mags.length)) {
      s.items.push({
        uid: ++s.seq,
        x: p.x,
        z: p.z,
        f: p.f,
        kind: "pack",
        weapons: p.inventory.splice(0),
        kits: p.kits,
        mags: p.mags.splice(0),
      });
      p.kits = 0;
    }
    p.running = false;
    p.moving = false;
    p.respawn = 2.5;
    if (s.mode === "combat" && by?.inventory && by !== p && ++by.score >= 10)
      s.winner = by.name;
  }
}
// The stairs use their own coordinates, with the upper landing at z=0.
function location(b) {
  if (!b.trip?.stairs) return b;
  const z = -7.68 * b.trip.progress;
  return { x: b.x, z, y: z * 0.5, f: -1 };
}
function shellCeiling(s, p) {
  if (p.f) return 3.46;
  const house = building(s.level, p);
  if (house) return house.k === 6 ? 8 : house.k < 6 ? 3.19 : 3.46;
  if (abs(p.x) < 9.43 && abs(p.z + 5) < 6.475) return 3.22;
  if (abs(p.x) < 7.5 && abs(p.z + 35) < 5) return 3.46;
  return Infinity;
}
function shotPath(s, start, eye, dx, dz, slope, limit = 22, shell = false) {
  const segments = [];
  let origin = start,
    offset = 0;
  for (let i = 0; i < 2; i++) {
    const stair = origin.f === -1;
    let d = limit - offset;
    if (stair) {
      const h = eye - origin.z * 0.5,
        rise = slope - dz * 0.5;
      if (dx) d = min(d, (Math.sign(dx) * 1.18 - origin.x) / dx);
      if (rise) d = min(d, ((rise > 0 ? 2.74 : 0) - h) / rise);
    } else {
      d = ray(s, origin, dx, dz, d, 0, false, { eye, slope });
      if (slope < 0) d = min(d, -eye / slope);
      if (slope > 0 && (shell || origin.f))
        d = min(d, ((shell ? shellCeiling(s, origin) : 3.46) - eye) / slope);
    }
    const segment = { origin, eye, offset, d: max(0, d) };
    segments.push(segment);
    if (i || !dz || origin.f > 1) break;
    const f = stair ? Number(dz < 0) : origin.f;
    const edge = -7.68 * f,
      landing = landingZ[f];
    if (!stair && (f ? dz < 0 : dz > 0)) break;
    const t = ((stair ? edge : landing) - origin.z) / dz;
    const x = origin.x + dx * t;
    if (t < 0 || t >= d || abs(x) > 1.18) break;
    const height = eye + t * slope - (stair ? edge * 0.5 : 0);
    segment.d = t;
    if (height <= 0 || height >= 2.64) break;
    offset += t;
    eye = height + (stair ? 0 : edge * 0.5);
    origin = { x, z: stair ? landing : edge, f: stair ? f : -1 };
  }
  return segments;
}
function blastDistance(s, a, b) {
  if (a.f === b.f) {
    if (a.f !== -1 && ray(s, a, b.x - a.x, b.z - a.z, 1) < 1) return Infinity;
    return dist(a, b);
  }
  const stair = a.f === -1 ? a : b,
    room = a.f === -1 ? b : a;
  if (stair.f !== -1 || room.f > 1) return Infinity;
  const z = landingZ[room.f],
    run = abs(stair.z + 7.68 * room.f),
    total = run + abs(room.z - z);
  const x = stair.x + ((room.x - stair.x) * run) / (total || 1);
  if (abs(x) > 1.18 || ray(s, room, x - room.x, z - room.z, 1) < 1)
    return Infinity;
  return hypot(room.x - stair.x, total);
}
// Shared by the touch prompt and server. Weapon data is omitted on the wire.
export function knifeTarget(s, p, angle = p.a) {
  if (!p.hp || p.trip || p.tiny) return;
  let closest,
    range = 1.95;
  const dx = sin(angle),
    dz = -cos(angle);
  for (const b of s.bots) {
    if (
      !b.hp ||
      b.trip ||
      b.y ||
      b.f !== p.f ||
      (b.type !== "guard" && b.type !== "elite")
    )
      continue;
    const x = b.x - p.x,
      z = b.z - p.z,
      d = hypot(x, z);
    if (
      d > range ||
      dx * x + dz * z <= 0.34 * d ||
      sin(b.a) * x - cos(b.a) * z <= 0.06 * d
    )
      continue;
    if (ray(s, p, x, z, 1) < 1) continue;
    closest = b;
    range = d;
  }
  return closest;
}
// Sweep each short arc against the same walls, doors and stair transitions
// as bullets. Only the simulation creates an impact, including in network play.
function launch(s, p, start, eye, pitch, hand) {
  const angle = max(-1.35, min(1.38, -pitch));
  const speed = hand ? 8.25 : 18.5;
  (s.shells ??= []).push({
    uid: ++s.seq,
    owner: p.id,
    x: start.x,
    z: start.z,
    f: start.f,
    y: eye + (p.low ? -0.03 : 0.02) * sizeOf(p),
    dx: sin(p.a),
    dz: -cos(p.a),
    speed: speed * cos(angle),
    vy: speed * sin(angle),
    age: 0,
  });
  emit(s, hand ? "throw" : "shot", { ...start, id: p.id }, 4);
  if (!hand) reportShot(s, p, start, 4);
}
function advanceShell(s, g, dt, actors) {
  const travel = g.speed * dt,
    slope = (g.vy - 4.905 * dt) / g.speed;
  g.age += dt;
  g.vy -= 9.81 * dt;
  const path = shotPath(s, g, g.y, g.dx, g.dz, slope, travel, true);
  for (const seg of path) {
    const o = seg.origin;
    let d = seg.d,
      hit = false;
    for (const b of actors) {
      if (!b.hp || b.id === g.owner || (b.trip && !b.trip.stairs)) continue;
      const q = location(b);
      if (q.f !== o.f) continue;
      const x = q.x - o.x,
        z = q.z - o.z;
      const t = max(0, min(d, x * g.dx + z * g.dz));
      if (hypot(x - t * g.dx, z - t * g.dz) > 0.38 * sizeOf(b) + 0.065)
        continue;
      const h = seg.eye + slope * t - (q.y || 0);
      if (
        h < 0 ||
        h >
          (b.duck > 0.65
            ? 0.5
            : b.type === 3
              ? 3.2
              : b.type === 0
                ? 3.4
                : b.type === 1
                  ? 0.96
                  : b.low
                    ? 1.32
                    : 1.9) *
            sizeOf(b)
      )
        continue;
      if (
        b.type === 0 &&
        Math.abs(h / sizeOf(b) - (b.resting ? 2.91 : b.chasing ? 1.49 : 1.91)) >
          0.5
      )
        continue;
      d = t;
      hit = true;
    }
    const end =
      hit || (seg === path[path.length - 1] && d + 1e-6 < travel - seg.offset);
    const t = end ? max(0, d - 0.045) : d;
    g.x = o.x + g.dx * t;
    g.z = o.z + g.dz * t;
    g.f = o.f;
    g.y = seg.eye + slope * t;
    if (end) return true;
  }
  return g.age > 5;
}
// Pick a reachable post behind solid scenery. If none is reachable, put
// distance between the sentry and the blast and crouch in the open.
function blastCover(s, b, point, taken) {
  const start = dist(b, point);
  const shielded = (q) => ray(s, q, point.x - q.x, point.z - q.z, 1) < 1;
  if (b.type === "tower" || shielded(b)) return { x: b.x, z: b.z, f: b.f };
  let best = -Infinity,
    post;
  const away = atan2(b.x - point.x, point.z - b.z);
  for (let i = 0; i < 16; i++) {
    const a = away + (i * PI) / 8,
      x = sin(a),
      z = -cos(a);
    const length = ray(s, b, x, z, 5.5, 0.34) - 0.08;
    for (const r of [1.5, 3, length]) {
      if (r > length || r < 0.4) continue;
      const q = { x: b.x + x * r, z: b.z + z * r, f: b.f },
        d = dist(q, point);
      if (d < min(4, start) || d < start - 1.6) continue;
      const score =
        (shielded(q) ? 20 : 0) +
        min(3, d - start) -
        0.32 * r -
        (taken.some((t) => dist(t, q) < 1.1) ? 6 : 0);
      if (score > best) {
        best = score;
        post = q;
      }
    }
  }
  return post || { x: b.x, z: b.z, f: b.f };
}
function alarmBlast(s, impact) {
  const taken = [];
  let caller,
    nearest = Infinity;
  for (const b of s.bots) {
    if (!b.hp || !b.weapon || b.trip) continue;
    const point =
      impact.f === -1
        ? { x: impact.x, z: landingZ[b.f], f: b.f }
        : { x: impact.x, z: impact.z, f: impact.f };
    const distance =
      impact.f === -1 ? blastDistance(s, impact, b) : dist(b, point);
    if (distance > 46) continue;
    const clear = unobstructed(s, b, point);
    const flash =
      clear &&
      impact.f !== -1 &&
      cos(atan2(point.x - b.x, b.z - point.z) - b.a) > 0.28;
    if (!flash && distance > (clear ? 34 : 18)) continue;
    vigilance.cancel(b);
    delete b.song;
    delete b.plan;
    delete b.via;
    b.quietUntil = s.t + 60;
    b.wait = 0;
    // An escort evacuates its principal using the impact as evidence.
    if (b.escort) b.contact = { ...point, id: "explosion", at: s.t };
    if (b.escort && s.bots.some((v) => v.id === b.escort && v.hp)) continue;
    const post = blastCover(s, b, point, taken);
    taken.push(post);
    b.blastPlan = {
      point,
      post,
      at: s.t,
      until: s.t + 60,
      scan: 6 + (taken.length % 4),
      side: taken.length % 2 ? 1 : -1,
    };
    if (distance < nearest) {
      nearest = distance;
      caller = b;
    }
  }
  if (caller) {
    caller.blastPlan.call = true;
    caller.blastPlan.transmit = true;
  }
}
function relayBlast(s, b, plan) {
  const { point } = plan,
    dx = point.x - b.x,
    dz = point.z - b.z;
  const heading =
    abs(dx) > abs(dz) ? (dx > 0 ? "east" : "west") : dz > 0 ? "south" : "north";
  if (!say(s, b, heading)) return;
  delete plan.transmit;
  let receiver;
  for (const other of s.bots) {
    if (
      other === b ||
      !other.hp ||
      !other.weapon ||
      other.trip ||
      dist(other, b) > 52
    )
      continue;
    if (other.blastPlan?.at > plan.at) continue;
    if (other.blastPlan?.at !== plan.at) {
      if (other.escort && s.bots.some((v) => v.id === other.escort && v.hp)) {
        other.contact = { ...point, id: "explosion", at: s.t };
        continue;
      }
      vigilance.cancel(other);
      delete other.song;
      delete other.plan;
      delete other.via;
      other.quietUntil = s.t + 60;
      // Remote guards cover their own sector facing the transmitted bearing.
      other.blastPlan = {
        point,
        post: { x: other.x, z: other.z, f: other.f },
        at: s.t,
        until: s.t + 60,
        scan: 8,
        side: -1,
      };
    }
    if (!receiver || dist(b, other) > dist(b, receiver)) receiver = other;
  }
  if (receiver) receiver.blastPlan.ack = s.t + 3;
}
function respondBlast(s, b, dt, target) {
  const plan = b.blastPlan;
  const { point, post } = plan,
    age = s.t - plan.at;
  const watch = b.watch && s.players[b.watch];
  const clue = b.noise?.until > s.t && b.noise.when > plan.at ? b.noise : null;
  const focus = target || watch || clue || point;
  if (target || watch || clue) {
    plan.until = s.t + 60;
    b.quietUntil = plan.until;
  }
  if (plan.call && age > 1.3 && age < 3 && say(s, b, "blast")) delete plan.call;
  if (plan.transmit && age >= 4 && age < 9) relayBlast(s, b, plan);
  if (plan.ack && s.t >= plan.ack && s.t < plan.ack + 3 && say(s, b, "copy"))
    delete plan.ack;
  if (age >= plan.scan && !plan.checked) {
    plan.checked = true;
    // Inspect only the visible side of the obstacle, without opening doors.
    const a = atan2(point.x - b.x, b.z - point.z) + plan.side * 0.38;
    const x = sin(a),
      z = -cos(a);
    const reach = max(
      0,
      ray(s, b, x, z, min(6, dist(b, point) * 0.65), 0.34) - 0.1,
    );
    plan.check = { x: b.x + x * reach, z: b.z + z * reach, f: b.f };
    if (plan.side === 1 && !target && b.type !== "tower") say(s, b, "secure");
  }
  const searching =
    plan.checked && plan.side === 1 && age < 19 && !target && !watch;
  const goal = searching ? plan.check : post;
  const d = dist(b, goal),
    tower = b.type === "tower";
  b.low = !tower && d < 0.32;
  if (!tower && d > 0.2) {
    const x = (goal.x - b.x) / d,
      z = (goal.z - b.z) / d;
    const length = min(d, dt * (searching ? 1.32 : 4.6) * sizeOf(b));
    if (ray(s, b, x, z, length, 0.31) >= length)
      move(s, b, x * length, z * length);
    else {
      goal.x = b.x;
      goal.z = b.z;
    }
  }
  const pan =
    focus === point ? sin(age * 1.65) * (plan.checked ? 1.22 : 0.42) : 0;
  const a = atan2(focus.x - b.x, b.z - focus.z) + pan;
  turn(b, b.x + sin(a), b.z - cos(a), dt * 1.65);
}

function updateShells(s, players, dt) {
  if (!s.shells?.length) return;
  const actors = s.bots.concat(players);
  s.shells = s.shells.filter((g) => {
    for (let left = dt; left > 1e-8; left -= 0.02) {
      if (!advanceShell(s, g, min(0.02, left), actors)) continue;
      const owner = s.players[g.owner] || { id: g.owner };
      emit(s, "boom", g, 4);
      for (const b of actors) {
        const q = location(b);
        const d = hypot(
          blastDistance(s, g, q),
          g.f === q.f ? max(0, g.y - (q.y || 0) - 1.5 * sizeOf(b)) : 0,
        );
        if (d < 4)
          damage(s, b, d < 2.65 ? 10 : 3, owner, false, undefined, true);
      }
      for (const obj of s.props) {
        if (
          obj.f !== g.f ||
          obj.broken ||
          ["duct", "vault"].includes(obj.kind) ||
          abs(obj.x - g.x) > (obj.w * sizeOf(obj)) / 2 + 0.12 ||
          abs(obj.z - g.z) > (obj.d * sizeOf(obj)) / 2 + 0.12 ||
          g.y > obj.h * sizeOf(obj) + 0.12
        )
          continue;
        obj.broken = true;
        emit(s, "break", obj, obj.kind);
        if (obj.kind === "drum") {
          emit(s, "boom", obj);
          for (const b of actors)
            if (blastDistance(s, obj, location(b)) < 3.6)
              damage(s, b, 9, owner, false, undefined, true);
        }
      }
      alarmBlast(s, g);
      for (const b of s.bots)
        if (b.hp && typeof b.type === "number" && dist(g, b) < 16)
          b.noise = { source: owner.id, x: g.x, z: g.z, until: s.t + 3 };
      return false;
    }
    return true;
  });
}

function shoot(s, p) {
  const w = p.inventory[0],
    k = w.k,
    dx = sin(p.a),
    dz = -cos(p.a);
  const start = location(p),
    pitch = p.pitch + (p.trip?.stairs ? stairPitch(p.trip.progress, p.a) : 0);
  const slope = -Math.tan(pitch),
    eye = (p.low ? 1.05 : 1.6) * sizeOf(p) + (start.y || 0);
  if (k === knife) {
    emit(s, "stab", p);
    if (p.trip || p.tiny) return;
    const victim = knifeTarget(s, p);
    if (victim) {
      damage(s, victim, victim.hp + (victim.armor || 0), p, true);
      if (!victim.hp) p.stealthKills = (p.stealthKills || 0) + 1;
    }
    return;
  }
  w.n--;
  if (k === 4 || k === 9) {
    launch(s, p, start, eye, pitch, k === 9);
    if (k === 9 && !w.n) {
      p.inventory.shift();
      if (p.mags.includes(4)) use(s, p, "hand");
      else {
        const i = p.inventory.findIndex((v) => v.k === 9);
        if (i > 0) p.inventory.unshift(p.inventory.splice(i, 1)[0]);
      }
    }
    return;
  }
  emit(s, "shot", { ...start, id: p.id }, k);
  const actors = [...s.bots, ...Object.values(s.players)];
  let target = null,
    zone,
    impact;
  for (const seg of shotPath(s, start, eye, dx, dz, slope)) {
    const o = seg.origin;
    let d = seg.d;
    // The shotgun spreads, but a bodyguard in the same lane shields
    // the principal from pellets he physically intercepts.
    const screens =
      k === 2 ? actors.filter((b) => b.escort && b.hp && b.f === o.f) : [];
    function intercepted(v, t) {
      if (v.type !== "vip") return false;
      return screens.some((g) => {
        if (g.escort !== v.id) return false;
        const x = g.x - o.x,
          z = g.z - o.z,
          at = x * dx + z * dz;
        if (at <= 0 || at >= t || abs(x * dz - z * dx) > 0.31 * sizeOf(g))
          return false;
        return !!impactZone(
          g,
          seg.eye + slope * at,
          x * dz - z * dx,
          dx,
          dz,
          slope,
        );
      });
    }
    for (const b of actors) {
      if (b === p || !b.hp || (b.trip && !b.trip.stairs)) continue;
      const q = location(b);
      if (q.f !== o.f) continue;
      if (b.duck) {
        const hit = proneHit(b, sizeOf(b), o, seg.eye, dx, dz, slope, d);
        if (!hit || (k === 2 && intercepted(b, hit.t))) continue;
        if (k === 2)
          damage(s, b, seg.offset + hit.t < 5 ? 5 : 2, p, false, hit.region);
        else {
          d = hit.t;
          zone = hit.region;
          target = b;
        }
        continue;
      }
      const x = q.x - o.x,
        z = q.z - o.z,
        t = x * dx + z * dz,
        h = seg.eye + slope * t - (q.y || 0);
      if (
        t < 0 ||
        t > d ||
        abs(x * dz - z * dx) >
          0.45 * sizeOf(b) + (seg.offset + t) * (k === 2 ? 0.116 : 0.02) ||
        h < -0.2 ||
        h >
          (b.type === 3 && b.f === 6
            ? 1.88
            : typeof b.type === "number"
              ? 3.36
              : b.weapon && b.low
                ? 1.42
                : 2.1) *
            sizeOf(b)
      )
        continue;
      if (
        o.f !== -1 &&
        ray(s, o, x, z, 1, 0, false, { eye: seg.eye, slope: slope * t }) < 1
      )
        continue;
      const region = impactZone(b, h, x * dz - z * dx, dx, dz, slope);
      if (!region && k !== 4 && k !== 5) continue;
      if (k === 2) {
        if (!intercepted(b, t))
          damage(s, b, seg.offset + t < 5 ? 5 : 2, p, false, region);
        continue;
      }
      d = t;
      zone = region;
      target = b;
    }
    const at = max(0, d - 0.07);
    impact = {
      x: o.x + dx * at,
      z: o.z + dz * at,
      f: o.f,
      y: seg.eye + slope * at,
    };
    if (k >= 5)
      s.events.push({
        kind: "beam",
        id: p.id,
        k,
        f: o.f,
        x: o.x,
        y: seg.eye,
        z: o.z,
        end: impact,
        first: !seg.offset,
      });
    if (target) break;
  }
  if (!target) {
    for (const obj of s.props) {
      if (
        obj.f !== impact.f ||
        obj.broken ||
        ["duct", "vault"].includes(obj.kind)
      )
        continue;
      const scale = sizeOf(obj);
      if (
        abs(obj.x - impact.x) > (obj.w * scale) / 2 + 0.09 ||
        abs(obj.z - impact.z) > (obj.d * scale) / 2 + 0.09 ||
        impact.y > obj.h * scale + 0.1
      )
        continue;
      if (k === 5 && ["drum", "table"].includes(obj.kind)) {
        obj.tiny = obj.tiny
          ? max(obj.tiny, tinyDuration - min(obj.tiny, transitionTime))
          : tinyDuration;
        emit(s, "shrink", obj);
      } else if (k !== 5) {
        obj.broken = true;
        emit(s, "break", obj, obj.kind);
        if (obj.kind === "drum") {
          emit(s, "boom", obj);
          for (const b of actors)
            if (blastDistance(s, obj, location(b)) < 3.6)
              damage(s, b, 9, p, false, undefined, true);
          alarmBlast(s, obj);
        }
      }
      break;
    }
  }
  if (k < 5) emit(s, "impact", impact);
  if (target && k === 5) {
    // A repeat hit extends the hold or reverses growth without a sudden jump.
    const previous = target.tiny || 0;
    target.tiny = previous
      ? max(previous, tinyDuration - min(previous, transitionTime))
      : tinyDuration;
    target.squeak = 0;
    if (previous < transitionTime) emit(s, "shrink", target, target.type);
  } else if (target) damage(s, target, guns[k][3], p, false, zone);
  reportShot(s, p, start, k);
  if (!w.n && magazineIndex(p, w.k) >= 0) p.reload = w.k === 2 ? 2.08 : 1.35;
}
function reportShot(s, p, start, k) {
  for (const b of s.bots) {
    const source =
      start.f === -1 ? { x: start.x, z: landingZ[b.f], f: b.f } : start;
    const distance =
      start.f === -1 ? blastDistance(s, start, b) : dist(start, b);
    if (!b.hp || b.trip || b.type === "vip" || distance > 22) continue;
    if (b.weapon) {
      if (distance < audibleRange(s, b, source, k)) {
        investigate(s, b, p.id, source, "shot");
      }
    } else if (distance < (k === 0 ? 2 : 11))
      b.noise = { source: p.id, x: source.x, z: source.z, until: s.t + 3 };
  }
}
function audibleRange(s, guard, source, k) {
  const range = k === 0 ? 2 : k === 4 ? 22 : 17;
  const dx = source.x - guard.x,
    dz = source.z - guard.z;
  const hit = ray(s, guard, dx, dz, 1);
  if (hit >= 1) return range;
  // A garden hedge hides movement but muffles much less than masonry.
  const x = guard.x + hit * dx,
    z = guard.z + hit * dz;
  const leaves =
    !guard.f &&
    layouts[s.level].walls.some(
      ([a, b, w, d]) =>
        d === 1 &&
        b >= 5 &&
        b <= 10 &&
        abs(a - x) < w / 2 + 0.001 &&
        abs(b - z) < 0.501,
    );
  return range * (leaves ? 0.87 : 0.52);
}
// Fixed navigation points at the openings and intersections of each floor.
function detour(s, b, x, z) {
  const grid =
    b.type === 3
      ? [-9, -7.2, -6, -4.3, -1.7, 0, 1.7, 4.3, 6, 7.2, 9]
      : b.f
        ? [-6, 0, 6]
        : [-10.6, -6, 0, 6, 10.6];
  const rows =
    b.f >= 6
      ? [-8, -6, -3, -1.3, 1.3, 3, 6, 8].map((v) => centers[b.f] + v)
      : b.f === 5
        ? [-106, -104, -101, -99, -97, -95, -92, -90]
        : b.f === 4
          ? [-84, -81, -77, -75, -71, -68]
          : b.f === 3
            ? [-62, -56, -52, -46]
            : b.f === 1
              ? [-7.5, -20.9]
              : b.f === 2
                ? [-25, -38]
                : [12, 7, 3, -2, -8, -13, -18, -27, -32];
  const points = rows.flatMap((z) => grid.map((x) => ({ x, z })));
  if (!b.f && Math.max(abs(x), abs(b.x)) > 11) {
    const side = Math.sign(abs(x) > 11 ? x : b.x);
    for (const z of [12, -4, -17.5, -36]) points.push({ x: side * 12.5, z });
    for (const { x: u, z: v, side: sign } of hamlets[s.level].houses)
      if (side === sign) {
        for (const dz of [0, 7, -7])
          for (const dx of [-8, 0, 8]) points.push({ x: u + dx, z: v + dz });
      }
  }
  if (!b.f)
    for (const x of [-6, 0, 6]) for (const z of [-5, 1]) points.push({ x, z });
  const clear = (a, c) =>
    ray(s, a, c.x - a.x, c.z - a.z, 1, radius(b) + 0.001, true) >= 1;
  const queue = [{ x: b.x, z: b.z, f: b.f }];
  for (const p of queue) {
    if (p.first && clear(p, { x, z })) return { ...p.first, until: s.t + 2 };
    for (const q of points)
      if (!q.first && clear(p, q)) {
        q.first = p.first || { x: q.x, z: q.z };
        q.f = b.f;
        queue.push(q);
      }
  }
  return { x, z, until: s.t + 0.6 };
}
// One definition for actual line of sight, the minimap and the floor overlay.
export const sightAngle = (b) =>
  b.type === "tower" ? 0.48 : b.alert ? 0.95 : 0.63;
export const sightRange = (b, p) =>
  (b.type === "tower" ? 12 : b.unlit && !p.lamp ? 6.5 : 10) *
  (p.low && !p.lamp ? 0.72 : 1) *
  (sizeOf(p) < 0.5 ? 0.6 : 1);
function investigate(s, b, id, point, reason) {
  if (b.escort && reason === "shot" && s.players[id])
    b.contact = { x: point.x, z: point.z, f: b.f, id, at: s.t };
  const n = b.noise;
  if (n?.until > s.t && n.reason === "shot" && reason !== "shot") return;
  if (n?.reason === reason && n.until > s.t && n.source === id) {
    n.when = s.t;
    n.x = point.x;
    n.z = point.z;
    n.until = s.t + 3;
    return;
  }
  b.noise = {
    when: s.t,
    source: id,
    x: point.x,
    z: point.z,
    until: s.t + 3.7,
    reason,
    look: s.t + 0.88,
  };
  b.wait = 0;
  b.via = null;
}
// Light on a visible wall can betray a player hidden behind a corner.
function lightSpot(s, p) {
  if (!p.lamp || !p.hp || p.trip) return;
  const x = sin(p.a),
    z = -cos(p.a),
    eye = (p.low ? 1.02 : 1.62) * sizeOf(p);
  const slope = Math.tan(p.pitch);
  const height = slope > 0 ? eye : 3.4 - eye;
  const reach = min(10, height / (abs(slope) || 0.0001));
  const d = ray(s, p, x, z, reach, 0, false, { eye, slope: -slope });
  if (d >= 9.99 || (!p.f && slope < 0 && d >= reach)) return;
  return {
    spotY: eye - slope * d,
    x: p.x + x * (d - 0.09),
    z: p.z + z * (d - 0.09),
    f: p.f,
  };
}
function turn(b, x, z, dt) {
  const diff = atan2(x - b.x, b.z - z) - b.a;
  b.a += max(-dt * 3.1, min(dt * 3.1, atan2(sin(diff), cos(diff))));
}
export function sightStart(b, p, dx, dz) {
  return b.type === "tower"
    ? blindDistance(
        dx,
        dz,
        b.y + 1.6 * sizeOf(b),
        p.spotY ?? (p.low ? 1.02 : 1.62) * sizeOf(p),
      )
    : 0;
}
function unobstructed(s, b, p) {
  const dx = p.x - b.x,
    dz = p.z - b.z;
  // For the unnormalised segment the target is at parameter one.
  return sightStart(b, p, dx, dz) < 1 && ray(s, b, dx, dz, 1) >= 1;
}
function observe(s, b, players, dt) {
  const attention = (b.attention ||= {});
  let found = null,
    focus = null;
  for (const p of players) {
    const d = dist(b, p);
    const front = cos(atan2(p.x - b.x, b.z - p.z) - b.a);
    const clear = p.hp && !p.trip && d < 13 && unobstructed(s, b, p);
    const sees =
      clear &&
      d < sightRange(b, p) &&
      (front > cos(sightAngle(b)) || (d < 0.95 && front >= -0.06));
    let amount = attention[p.id] || 0;
    if (sees) {
      const rate =
        (p.low ? 0.46 : p.running ? 1.75 : 1) *
        (p.lamp ? 1.38 : 1) *
        (litStreet(s.level, p) ? 1.35 : 1) *
        (b.blastPlan ? 1.4 : b.wary ? 1.18 : 1) *
        (1.55 - d * 0.08) *
        [0.73, 1, 1.22][s.difficulty];
      amount = min(1, amount + dt * rate);
      if (d < 1.05) amount = 1;
      if (amount >= 0.26 && (!focus || amount > focus.amount))
        focus = { p, amount };
      if (amount >= 1 && (!found || d < dist(found, b))) found = p;
    } else amount = max(0, amount - dt * 0.72);
    if (amount) attention[p.id] = amount;
    else delete attention[p.id];
    if (!p.hp || p.trip || d > 20 || b.alert) continue;
    const spot = p.lightSpot;
    if (
      spot &&
      !beneathTower(b, p) &&
      dist(b, spot) < 9 &&
      cos(atan2(spot.x - b.x, b.z - spot.z) - b.a) > 0.05 &&
      unobstructed(s, b, spot)
    )
      investigate(s, b, p.id, spot, "light");
    else if (
      clear &&
      p.lamp &&
      d < 8 &&
      cos(atan2(b.x - p.x, p.z - b.z) - p.a) > 0.87 &&
      abs(p.pitch) < 0.66
    )
      investigate(s, b, p.id, p, "light");
    else if (
      p.moving &&
      !p.low &&
      d < (p.running ? 8 : 2.4) * (clear ? 1 : 0.45)
    )
      investigate(s, b, p.id, p, "step");
  }
  for (const id of Object.keys(attention))
    if (!s.players[id]) delete attention[id];
  if (found && b.aimingAt !== found.id && !(found.spottedUntil > s.t))
    found.detections = (found.detections || 0) + 1;
  if (found) found.spottedUntil = s.t + 4;
  // Once line of sight breaks, search the last observed spot.
  if (b.type !== "tower" && !b.escort) {
    if (focus && !found)
      b.glimpse = { x: focus.p.x, z: focus.p.z, id: focus.p.id, at: s.t };
    else if (b.glimpse) {
      const last = b.glimpse;
      if (!found && s.t - last.at < 0.5 && !(b.noise?.until > s.t))
        investigate(s, b, last.id, last, "glimpse");
      delete b.glimpse;
    }
  }
  b.watch = focus?.p.id;
  b.cue =
    b.noise?.until > s.t && b.noise.reason !== "glimpse"
      ? b.noise.reason
      : undefined;
  return found;
}
// A burst follows the last impact direction, never a hidden moving player.
function suppress(s, b, dt, players, opposition, leader) {
  const r = b.panic,
    w = b.weapon;
  b.alert = true;
  b.aimingAt = undefined;
  turn(b, r.x, r.z, dt * 2.6);
  const a = atan2(r.x - b.x, b.z - r.z);
  if (b.cd > 0 || cos(b.a - a) < 0.96) return;
  if (!w.n) {
    if (!b.clips) return;
    b.clips--;
    w.n = guns[w.k][1];
    b.cd = 1.35;
    emit(s, "reload", b, w.k);
    return;
  }
  const dir = a + (Math.random() - 0.5) * 0.84,
    dx = sin(dir),
    dz = -cos(dir);
  if (shields(leader, b, { x: b.x + dx * 18, z: b.z + dz * 18 })) return;
  w.n--;
  b.cd = w.k === 2 ? 1.12 : --r.left ? 0.13 : 0.64;
  if (!r.left) r.left = 3;
  const eye = (b.y || 0) + 1.08 * sizeOf(b);
  const slope =
    (1 - eye) / max(1, hypot(r.x - b.x, r.z - b.z)) +
    (Math.random() - 0.5) * 0.24;
  let d = ray(s, b, dx, dz, slope < 0 ? min(18, -eye / slope) : 18, 0, false, {
      eye,
      slope,
    }),
    victim,
    zone;
  for (const p of players.concat(opposition || [])) {
    if (!p.hp || p.trip || p.f !== b.f) continue;
    const x = p.x - b.x,
      z = p.z - b.z,
      t = x * dx + z * dz,
      h = eye + t * slope;
    if (
      t <= 0 ||
      t >= d ||
      abs(x * dz - z * dx) > 0.4 * sizeOf(p) ||
      h < 0 ||
      h > (p.low ? 1.35 : 1.9) * sizeOf(p) ||
      !unobstructed(s, b, p)
    )
      continue;
    const region = impactZone(
      p,
      h - (p.y || 0),
      x * dz - z * dx,
      dx,
      dz,
      slope,
    );
    if (!region) continue;
    d = t;
    victim = p;
    zone = region;
  }
  emit(s, "shot", b, w.k);
  emit(s, "impact", {
    f: b.f,
    x: b.x + dx * d,
    z: b.z + dz * d,
    y: eye + slope * d,
  });
  if (victim) damage(s, victim, 1, b, false, zone);
  for (const other of s.bots)
    if (
      other !== b &&
      other.hp &&
      other.weapon &&
      !other.alert &&
      other.f === b.f &&
      dist(other, b) < audibleRange(s, other, b, w.k)
    )
      investigate(s, other, b.id, b, "shot");
}
function escape(s, b, dt, players) {
  const threat = players.find(
    (p) =>
      p.hp &&
      !p.trip &&
      dist(p, b) < 10 &&
      (dist(p, b) < 1.6 || cos(atan2(p.x - b.x, b.z - p.z) - b.a) > 0.46) &&
      unobstructed(s, b, p),
  );
  if (threat) {
    if (!(b.fleeUntil > s.t)) {
      emit(s, "help", b);
      for (const g of s.bots)
        if (g.hp && g.weapon && dist(g, b) < 13 && !g.alert)
          investigate(s, g, threat.id, b, "help");
    }
    b.fleeUntil = s.t + 6;
    b.scare = { x: threat.x, z: threat.z };
  }
  b.fleeing = b.fleeUntil > s.t;
  if (!b.fleeing) return false;
  b.wait = 0;
  b.via = null;
  if (!(b.chooseAt > s.t)) {
    b.chooseAt = s.t + 0.34;
    let best = -Infinity;
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8,
        x = sin(a),
        z = -cos(a),
        length = ray(s, b, x, z, 5, 0.32, true);
      const score =
        hypot(b.x + x * length - b.scare.x, b.z + z * length - b.scare.z) +
        length * 0.83 +
        cos(a - b.a) * 0.55;
      if (score > best) {
        best = score;
        b.escapeAngle = a;
      }
    }
  }
  const x = sin(b.escapeAngle),
    z = -cos(b.escapeAngle);
  turn(b, b.x + x, b.z + z, dt * 3);
  move(s, b, x * dt * 3.48 * sizeOf(b), z * dt * 3.48 * sizeOf(b));
  return true;
}
// Patrols fire quickly up close, then take longer to line up distant shots.
// Keep the original profile for towers, bunker veterans and easy mode.
function attackProfile(b, difficulty, distance) {
  if (!b.weapon) return { interval: b.type === 1 ? 1.75 : 1.25, accuracy: 1 };
  if (b.weapon.k === 3) {
    b.volley = ((b.volley || 0) + 1) % 5;
    return {
      interval: b.volley ? 0.14 : 0.88,
      accuracy: max(0.19, (b.escort ? 0.77 : 0.46) - distance * 0.021),
    };
  }
  if (b.weapon.k === 2)
    return {
      interval: b.escort ? 0.88 : 1.33,
      accuracy: max(
        0.18,
        (b.escort ? 0.99 : 0.85) - distance * (b.escort ? 0.038 : 0.062),
      ),
    };
  if (b.type === "guard" && difficulty === 2) {
    const beyond = max(0, distance - 4);
    return {
      interval: 0.2 + beyond * 0.052,
      accuracy: max(0.28, 0.86 - beyond * 0.076),
    };
  }
  if (b.type === "guard" && difficulty === 1)
    return { interval: 0.72, accuracy: max(0.19, 0.56 - distance * 0.027) };
  return { interval: 0.83, accuracy: max(0.17, 0.5 - distance * 0.027) };
}

// Short, timestamped ground tracks. A dog can only acquire a trail after
// sensing that player. It advances point by point, never through a wall.
function leaveTrack(s, p) {
  if (!p.hp || p.trip) {
    delete p.track;
    return;
  }
  if (p.f) {
    delete p.track;
    return;
  }
  const track = (p.track ??= []);
  while (track.length && s.t - track[0].t > 7) track.shift();
  const last = track[track.length - 1];
  if (!last || dist(p, last) > 0.55)
    track.push({ x: p.x, z: p.z, f: p.f, t: s.t });
}
function followTrack(s, b) {
  if (!b.scent) return;
  const p = s.players[b.scent.id];
  if (!p?.hp || p.trip || p.f !== b.f || b.scent.until <= s.t) {
    delete b.scent;
    if (b.noise?.reason === "scent") b.noise = null;
    return;
  }
  for (const point of p.track || []) {
    if (point.t < b.scent.t) continue;
    const d = dist(point, b);
    if (d < 0.48) {
      b.scent.t = point.t + 0.0001;
      continue;
    }
    if (d > 5 || ray(s, b, point.x - b.x, point.z - b.z, 1, 0.28) < 1) break;
    b.noise = {
      source: p.id,
      x: point.x,
      z: point.z,
      reason: "scent",
      until: s.t + 0.55,
    };
    return;
  }
}

// Score several unobstructed escape directions instead of running straight
// backwards into the nearest wall.
function retreat(s, b, danger, hide) {
  const away = atan2(b.x - danger.x, danger.z - b.z);
  let best = -Infinity,
    goal;
  for (let i = 0; i < 16; i++) {
    const a = away + (i * PI) / 8,
      dx = sin(a),
      dz = -cos(a);
    const reach = ray(s, b, dx, dz, 6, radius(b) + 0.03) - 0.18;
    if (reach < 0.7) continue;
    const x = b.x + dx * reach,
      z = b.z + dz * reach;
    const behind = hide && ray(s, danger, x - danger.x, z - danger.z, 1) < 1;
    const score =
      hypot(x - danger.x, z - danger.z) + reach * 0.3 + (behind ? 9 : 0);
    if (score > best) {
      best = score;
      goal = { x, z };
    }
  }
  return goal;
}
function fearResponse(s, b, opposition, dt) {
  if (!b.f || !b.weapon) return false;
  if (!b.fear && !(b.braveUntil > s.t)) {
    const snake = opposition?.find(
      (o) =>
        o.hp &&
        o.type === 3 &&
        !o.trip &&
        !o.tiny &&
        dist(b, o) < 7 &&
        (dist(b, o) < 1.9 || cos(atan2(o.x - b.x, b.z - o.z) - b.a) > 0.6) &&
        ray(s, b, o.x - b.x, o.z - b.z, 1) >= 1,
    );
    if (
      !snake ||
      s.bots.some(
        (g) =>
          g !== b &&
          g.hp &&
          g.weapon &&
          !g.trip &&
          dist(g, b) < 8 &&
          ray(s, b, g.x - b.x, g.z - b.z, 1) >= 1,
      )
    )
      return false;
    delete b.plan;
    b.fleeing = true;
    b.fear = { x: snake.x, z: snake.z, f: b.f, until: s.t + 3.4 };
    b.braveUntil = s.t + 17;
    b.noise = b.via = b.panic = null;
    b.aimingAt = b.watch = b.cue = undefined;
    b.attention = {};
    b.low = b.alert = false;
    say(s, b, "fear");
  }
  const fear = b.fear;
  if (!fear) return false;
  if (s.t >= fear.until) {
    b.fleeing = false;
    delete b.fear;
    return false;
  }
  if (
    !fear.goal ||
    hypot(b.x - fear.goal.x, b.z - fear.goal.z) < 0.4 ||
    fear.choose < s.t
  ) {
    fear.goal = retreat(s, b, fear, false);
    fear.choose = s.t + 0.85;
  }
  if (fear.goal) {
    const dx = fear.goal.x - b.x,
      dz = fear.goal.z - b.z;
    turn(b, fear.goal.x, fear.goal.z, dt * 2);
    const scale = min(1, (dt * 3.9 * sizeOf(b)) / max(0.01, hypot(dx, dz)));
    move(s, b, dx * scale, dz * scale);
  }
  return true;
}

// A predator losing sight of a player can break contact, wait in cover
// and later revisit the last sighting. It never follows a player across floors.
function stalk(s, b, seen) {
  if (b.type !== 2 && b.type !== 3) return false;
  if (seen) {
    delete b.lair;
    return false;
  }
  if (!b.lair && b.alert && !(b.stalkAt > s.t)) {
    const p = s.players[b.aimingAt];
    if (p?.hp && p.f === b.f && !p.trip && b.noise && !b.noise.reason) {
      const site = { x: b.noise.x, z: b.noise.z, f: b.f };
      const cover = retreat(s, b, site, true);
      if (cover) {
        b.lair = {
          ...cover,
          site,
          id: p.id,
          until: s.t + 75 + Math.random() * 45,
          reachBy: s.t + 5,
        };
        b.stalkAt = s.t + 175;
        b.via = b.noise = b.roam = null;
      }
    }
  }
  const lair = b.lair;
  if (!lair) return false;
  const p = s.players[lair.id];
  if (!p?.hp || p.f !== b.f || (b.noise && b.noise.reason !== "hide")) {
    delete b.lair;
    if (b.noise?.reason === "hide") b.noise = null;
    return false;
  }
  if (s.t >= lair.until) {
    delete b.lair;
    b.noise = { ...lair.site, source: p.id, until: s.t + 10, reason: "return" };
    b.via = null;
    emit(s, "roar", b, b.type);
    return false;
  }
  if (s.t < lair.reachBy && hypot(b.x - lair.x, b.z - lair.z) > 0.3) {
    b.noise = {
      x: lair.x,
      z: lair.z,
      source: p.id,
      until: lair.reachBy,
      reason: "hide",
    };
    return false;
  }
  b.noise = null;
  b.chasing = false;
  b.resting = true;
  b.a = atan2(lair.site.x - b.x, b.z - lair.site.z) + 0.23 * sin(s.t * 0.7);
  return true;
}

function brain(s, b, dt, players, opposition, leader) {
  if (!b.hp) return;
  if (b.trip) return transit(s, b, dt);
  if (b.protection) return;
  if (b.blastPlan && s.t >= b.blastPlan.until) {
    delete b.blastPlan;
    if (!b.panic) b.low = false;
  }
  if (!b.duty && fearResponse(s, b, opposition, dt)) {
    vigilance.cancel(b);
    return;
  }
  if (b.weapon && !b.blastPlan) vigilance.area(s, b);
  if (
    !b.f &&
    !b.duty &&
    !b.probe &&
    !b.blastPlan &&
    !(
      b.noise?.until > s.t &&
      ["lure", "light", "step"].includes(b.noise.reason) &&
      !b.escort
    ) &&
    (b.weapon || b.fleeing) &&
    !(b.plan?.door && b.plan.until > s.t)
  ) {
    hamlets[s.level].leaves.forEach((d, i) => {
      if (s.doors[i] || dist(d, b) > 1.24) return;
      const dx = d.x - b.x,
        dz = d.z - b.z;
      if (
        dx * sin(b.a) - dz * cos(b.a) > 0.25 &&
        ray(s, b, dx, dz, 1, 0, true) >= 1
      )
        swing(s, i, true);
    });
  }
  if (b.type === "vip" && escape(s, b, dt, players)) return;
  const monster = typeof b.type === "number",
    tower = b.type === "tower";
  b.cd -= dt;
  if (b.panic) {
    vigilance.cancel(b);
    if (s.t < b.panic.until)
      return suppress(s, b, dt, players, opposition, leader);
    delete b.panic;
    b.low = false;
    b.cd = max(b.cd, 0.25);
    if (b.noise) b.noise.until = s.t + 3;
  }
  const visible = (p) =>
    dist(b, p) < (monster ? 1.2 : 1.9) ||
    b.alert ||
    Math.cos(atan2(p.x - b.x, b.z - p.z) - b.a) > 0.7;
  const detected = b.weapon ? observe(s, b, players, dt) : null;
  const people = b.weapon ? (detected ? [detected] : []) : players;
  const candidates = opposition ? people.concat(opposition) : people;
  const target = candidates
    .filter(
      (p) =>
        p.hp &&
        !p.trip &&
        b.f === p.f &&
        (monster || b.type === "elite" || !p.f) &&
        (p === detected ||
          (dist(b, p) <
            (b.handler ? (p.low ? 13 : 21) : 10 * (p.low ? 0.77 : 1)) &&
            visible(p))) &&
        ray(s, b, p.x - b.x, p.z - b.z, 1) >= 1,
    )
    .sort((a, c) => dist(a, b) - dist(c, b))[0];
  const seen = target && b.type !== "vip";
  const previousTarget = b.aimingAt;
  const waiting = monster && stalk(s, b, seen);
  b.aimingAt = seen ? target.id : undefined;
  if (waiting) {
    b.alert = false;
    return;
  }
  if (b.weapon) {
    if (seen) {
      vigilance.cancel(b);
      delete b.plan;
      b.quietUntil = s.t + 20;
      if (b.escort && target.inventory)
        b.contact = {
          id: target.id,
          at: s.t,
          x: target.x,
          z: target.z,
          f: b.f,
        };
      if (!b.alert && !(b.escort && target.inventory))
        say(
          s,
          b,
          target.inventory
            ? Math.random() < 0.5
              ? "contact"
              : "attack"
            : "monster",
        );
    } else if (
      !b.duty &&
      previousTarget &&
      s.players[previousTarget]?.hp &&
      !b.watch
    ) {
      say(s, b, "lost");
    } else if (!b.duty && !b.watch && b.cue && b.noise?.spoken !== true) {
      b.noise.spoken = true;
      const topic = {
        shot: "shot",
        step: "noise",
        lure: "noise",
        light: "light",
        bark: "dog",
      }[b.cue];
      if (
        topic &&
        (b.type === "tower" ||
          b.escort ||
          !["lure", "light", "step"].includes(b.cue)) &&
        (b.cue !== "shot" || b.noise.source in s.players) &&
        (b.cue !== "bark" ||
          s.bots.some((d) => d.id === b.noise.source && d.handler === b.id))
      ) {
        say(s, b, topic);
      }
    }
  }
  if (seen) {
    if (b.type === 1) {
      if (b.warnedId !== target.id || s.t > b.lastSeen + 3) {
        b.warnedId = target.id;
        b.biteAt = s.t + 3;
        b.holdUntil = s.t + 1.35;
        b.nextBark = b.holdUntil;
        emit(s, "warning", b, 1);
      }
      b.lastSeen = s.t;
      if (target.inventory) {
        if (b.handler)
          b.scent = { id: target.id, t: s.t - 0.45, until: s.t + 7 };
        bark(s, b);
      }
      if (!target.inventory && s.t >= b.nextBark) {
        emit(s, "charge", b, 1);
        b.nextBark = s.t + 2.6;
      }
    } else if (monster && !b.alert) emit(s, "charge", b, b.type);

    b.noise = { source: target.id, x: target.x, z: target.z, until: s.t + 3 };
    if (b.weapon && !b.weapon.n && b.clips && b.cd <= 0) {
      b.clips--;
      b.weapon.n = guns[b.weapon.k][1];
    }
    const canStrike =
      b.type === 1
        ? s.t >= b.biteAt && dist(b, target) < 1.16
        : monster
          ? dist(b, target) < 1.45
          : b.weapon?.n;
    if (b.cd <= 1e-8 && canStrike && !shields(leader, b, target)) {
      const k = b.weapon?.k;
      const distance = dist(b, target);
      const { interval, accuracy } = attackProfile(b, s.difficulty, distance);
      b.cd = interval;
      if (b.weapon) {
        b.weapon.n--;
        if (!b.weapon.n && b.clips) {
          b.cd = 2.4;
          emit(s, "reload", b, b.weapon.k);
        }
      }
      emit(s, monster ? "bite" : "shot", b, monster ? b.type : b.weapon.k);
      if (b.weapon)
        for (const other of s.bots) {
          if (
            other === b ||
            !other.hp ||
            other.alert ||
            !other.weapon ||
            other.trip ||
            dist(other, b) > 17
          )
            continue;
          if (dist(other, b) < audibleRange(s, other, b, b.weapon.k))
            investigate(s, other, b.id, b, "shot");
        }
      if (b.weapon && !target.inventory) {
        target.noise = { source: b.id, x: b.x, z: b.z, until: s.t + 3 };
      }
      if (monster || Math.random() < accuracy)
        damage(
          s,
          target,
          monster && b.type >= 2 ? 2 : k === 2 ? (distance < 4 ? 3 : 2) : 1,
          b,
          false,
          monster ? undefined : "body",
        );
      else if (target.inventory) emit(s, "miss", target);
    }
  }
  b.alert = !!seen;
  if (b.blastPlan && !seen) b.cue = "blast";
  if (b.duty && protection.guard(s, b, leader, dt, target)) return;
  if (b.blastPlan) return respondBlast(s, b, dt, target);
  if (b.weapon && !seen && vigilance.react(s, b, dt)) return;
  if (b.weapon && !seen && guardPlan(s, b, dt)) return;
  if (
    monster &&
    !seen &&
    !b.lair &&
    s.t > (b.cry ?? (s.bots.indexOf(b) % 7) * 1.6 + 1)
  ) {
    b.cry = s.t + 8 + (s.bots.indexOf(b) % 4) * 2;
    emit(s, "roar", b, b.type);
  }
  if (
    !seen &&
    b.weapon &&
    b.watch &&
    !(b.cue === "shot" && b.attention[b.watch] < 0.55)
  ) {
    const p = s.players[b.watch];
    turn(b, p.x, p.z, dt);
    return;
  }
  if (
    !seen &&
    b.weapon &&
    b.noise?.until > s.t &&
    (tower || b.noise.reason === "shot" || b.noise.look > s.t)
  ) {
    turn(b, b.noise.x, b.noise.z, dt);
    return;
  }
  if (tower) {
    if (seen) turn(b, target.x, target.z, dt);
    else {
      const sweep = -Math.sign(b.x) * (2.06 + 0.69 * sin(s.t * 0.65));
      turn(b, b.x + sin(sweep), b.z - cos(sweep), dt);
    }
    return;
  }
  if (!seen && monster) {
    const heard = players.find(
      (p) =>
        p.hp &&
        !p.trip &&
        p.moving &&
        !p.low &&
        dist(p, b) <
          (b.handler
            ? (p.running ? 19 : 12) *
              (ray(s, b, p.x - b.x, p.z - b.z, 1) < 1 ? 0.45 : 1)
            : p.running
              ? 10
              : b.type === 1
                ? 7
                : 4),
    );
    if (heard) {
      b.noise = { source: heard.id, x: heard.x, z: heard.z, until: s.t + 2 };
      if (b.handler) {
        b.scent = { id: heard.id, t: s.t - 0.45, until: s.t + 7 };
        bark(s, b);
      }
    } else if (b.handler) followTrack(s, b);
  }
  if (
    monster &&
    b.noise &&
    !s.players[b.noise.source]?.hp &&
    !opposition?.some((o) => o.id === b.noise.source && o.hp)
  ) {
    b.noise = null;
    b.via = null;
    b.wait = 0;
    b.holdUntil = 0;
    b.warnedId = null;
    b.roam = null;
  }
  const search = b.noise?.until > s.t;
  if (monster) {
    b.chasing = !!(seen || search);
    if (b.chasing) b.roam = null;
    else if (!b.handler && b.type !== 3 && !b.roam) {
      // Probe open directions on this side of closed doors, favouring long paths.
      let best = 0;
      b.turn = (b.turn || 0) + 1;
      for (let i = 0; i < 12; i++) {
        const angle = b.a + b.turn * 2.4 + (i * Math.PI) / 6,
          dx = sin(angle),
          dz = -cos(angle);
        const range = ray(s, b, dx, dz, [5, 6, 7][b.type], 0.31) - 0.15;
        const score = range * (1 - 0.055 * i);
        if (score > best) {
          b.roam = [b.x + dx * range, b.z + dz * range];
          best = score;
        }
      }
      if (!b.roam) return;
    }
    b.resting = !b.chasing && b.wait > 0;
  }
  const following = !search && leader?.hp && leader.f === b.f && !leader.trip;
  const [x, z] = search
    ? [b.noise.x, b.noise.z]
    : following
      ? station(s, b, leader)
      : b.roam || b.path[b.goal];
  if (following && hypot(x - b.x, z - b.z) < 0.25) {
    const a = b.handler
      ? leader.a
      : atan2(b.offset[0], -b.offset[1]) + 0.57 * sin(s.t * 1.25);
    turn(b, b.x + sin(a), b.z - cos(a), dt);
    return;
  }
  let dx = x - b.x,
    dz = z - b.z;
  const r = hypot(dx, dz);
  // Choose a reachable corner when a wall blocks the return to patrol or a noise.
  if (
    (!seen || b.type === 3) &&
    (!monster || b.handler || b.type >= 2) &&
    ray(s, b, dx, dz, 1, radius(b), true) < 1
  ) {
    if (
      !b.via ||
      b.via.until < s.t ||
      hypot(b.via.x - b.x, b.via.z - b.z) < 0.16
    ) {
      b.via = detour(s, b, x, z);
    }
    if (b.via) {
      dx = b.via.x - b.x;
      dz = b.via.z - b.z;
    }
  } else b.via = null;
  if (b.roam && ray(s, b, dx, dz, 1, 0.31) < 1) {
    b.roam = null;
    return;
  }
  if (!search && b.wait > 0) {
    b.wait -= dt;
    b.a += dt * 0.58;
    return;
  }
  if (r < 0.21) {
    if (search) {
      // Listen for the next bark instead of returning to patrol between calls.
      if (b.noise.reason === "bark") b.wait = 1.75;
      b.noise = null;
    } else if (b.roam) {
      b.roam = null;
      b.wait = [3.6, 1.2, 2.4][b.type] + (b.turn % 3) * 0.52;
      emit(s, "idle", b, b.type);
    } else {
      b.goal = (b.goal + 1) % b.path.length;
      b.wait = monster ? 0.28 : 1.22;
      if (
        b.type === 3 &&
        ((b.f === 1 && z === -20) || (b.f === 2 && z === -26))
      ) {
        b.noise = b.via = null;
        ride(s, b, 3);
      }
    }
    return;
  }
  const diff = atan2(dx, -dz) - b.a;
  b.a += max(-dt * 4, min(dt * 4, atan2(sin(diff), cos(diff))));
  if (b.type === 1 && s.t < b.holdUntil) return;
  if (seen && (!monster || r < 0.84)) return;
  const speed = following
    ? leader.fleeing
      ? 4.6
      : 2.1
    : monster
      ? b.chasing
        ? [4.4, 2.65, 4.2, 3.3][b.type]
        : 1.25
      : search
        ? 2
        : b.type === "vip"
          ? 1.1
          : 1.46;
  const len = hypot(dx, dz) || 1;
  const step = min(len, speed * dt * sizeOf(b)) * max(0, cos(diff));
  move(s, b, (dx / len) * step, (dz / len) * step);
}
function transit(s, p, dt) {
  const t = p.trip;
  if ((t.left -= dt) <= 0) {
    p.f = t.f;
    p.x = t.x;
    p.z = t.z;
    p.trip = null;
    emit(s, "lift", p);
  }
}
function fireWeapon(s, p, input, dt) {
  const w = p.inventory[0];
  if (!w || w.k === scanner) {
    input.fire = false;
    return;
  }
  if (!w.n && reserve(p, w.k) > 0 && !p.reload)
    p.reload = w.k === 2 ? 2.08 : 1.35;
  if (p.reload > 0) {
    p.reload = max(0, p.reload - dt);
    if (!p.reload) {
      const index = magazineIndex(p, w.k);
      if (index >= 0) {
        p.mags.splice(index, 1);
        w.n = guns[w.k][1];
      } else if (w.k === 4) {
        const i = p.inventory.findIndex((v) => v.k === 9);
        if (i >= 0) w.n = p.inventory.splice(i, 1)[0].n;
      }
    }
  }
  if (
    (input.fire || (w.k === 6 && input.held)) &&
    !p.reload &&
    p.cd <= 0 &&
    w.n
  ) {
    p.burst = w.k === 3 ? min(4, w.n) : 1;
    p.cd = guns[w.k][4];
    p.gap = 0;
    p.shield = 0;
  }
  input.fire = false;
  if (p.burst && (p.gap -= dt) <= 0) {
    p.burst--;
    p.gap = 0.09;
    shoot(s, p);
  }
}
// One shared performance per sector. Never use player proximity to cancel
// a tune: a hidden agent can listen without revealing their position.
function patrolTunes(s, players) {
  const guards = s.bots.filter((b) => b.hp && b.weapon);
  // A distant investigation should not silence an entire village.
  const quiet = (b) =>
    !b.trip &&
    !b.tiny &&
    !b.alert &&
    !b.cue &&
    !b.plan &&
    !b.duty &&
    !b.probe &&
    !b.blastPlan &&
    !b.wary &&
    !b.fear &&
    !(b.quietUntil > s.t) &&
    !(b.noise?.until > s.t) &&
    !Object.keys(b.attention || {}).length &&
    !guards.some((g) => g !== b && dist(g, b) < (g.alert ? 12 : 6));
  for (const b of s.bots)
    if (b.song && (!b.hp || !quiet(b) || s.t - b.song.start > 3.5))
      delete b.song;
  s.nextTune ??= {};
  for (const f of new Set(
    players.filter((p) => p.hp && !p.trip).map((p) => p.f),
  )) {
    const near = guards.filter(
      (g) =>
        g.f === f &&
        players.some((p) => p.hp && !p.trip && dist(g, p) < 12) &&
        quiet(g),
    );
    if (!near.length || guards.some((g) => g.f === f && g.song)) continue;
    s.nextTune[f] ??= s.t + 1 + Math.random() * 5;
    if (s.t < s.nextTune[f]) continue;
    const singer = near[Math.floor(Math.random() * near.length)];
    singer.song = {
      start: s.t,
      cue:
        (Math.random() < 0.54 ? "whistle" : "hum") +
        Math.floor(Math.random() * 4),
    };
    s.nextTune[f] = s.t + 10 + Math.random() * 23;
  }
}
export function step(s, inputs, dt) {
  if (s.winner) return;
  s.t += dt;
  const players = Object.values(s.players);
  for (const obj of s.props) {
    if (obj.tiny) {
      const before = obj.tiny;
      if (
        before <= 2.1 &&
        [...players, ...s.bots].some((p) => p.hp && dist(p, obj) < 1.95)
      )
        continue;
      obj.tiny = max(0, before - dt);
      if (before > transitionTime && obj.tiny <= transitionTime)
        emit(s, "restore", obj);
    }
    if (
      obj.kind === "vault" &&
      !obj.broken &&
      players.some((p) => p.f === 7 && p.hp && p.x < -11)
    ) {
      obj.broken = true;
      emit(s, "door", obj);
    }
    if (
      obj.kind === "duct" &&
      !obj.opened &&
      players.some((p) => p.hp && p.tiny && dist(p, obj) < 0.55)
    ) {
      obj.opened = true;
      emit(s, "door", obj);
      s.items.push(
        { uid: ++s.seq, kind: "gun", gun: gun(6), f: obj.f, x: -1, z: obj.z },
        {
          uid: ++s.seq,
          kind: "armor",
          points: 5,
          f: obj.f,
          x: -1,
          z: obj.z + 0.6,
        },
      );
    }
  }
  for (const b of [...players, ...s.bots]) {
    if (!b.hp || !b.tiny) continue;
    const before = b.tiny;
    if (
      b.inventory &&
      before <= 2.1 &&
      (lowSpace(b) ||
        (b.f === 7 && abs(b.x + 10.3) < 0.73 && abs(b.z + 134.5) < 1.02) ||
        s.props.some(
          (o) =>
            o.f === b.f &&
            !o.broken &&
            o.kind === "table" &&
            abs(o.x - b.x) < 1.56 &&
            abs(o.z - b.z) < 0.96,
        ) ||
        gates.some(
          ([x, z], i) =>
            gateFloor(i) === b.f && abs(x - b.x) < 2.36 && abs(z - b.z) < 0.55,
        ))
    )
      continue;
    b.tiny = max(0, Math.round((before - dt) * 1e6) / 1e6);
    if (before > transitionTime && b.tiny <= transitionTime)
      emit(s, "restore", b);
    else if (typeof b.type === "number" && (b.squeak -= dt) <= 0) {
      emit(s, "idle", b, b.type);
      b.squeak = 0.7 + Math.random() * 0.55;
    }
  }
  const occupants = {};
  for (const actor of [...players, ...s.bots])
    if (actor.hp && actor.f) (occupants[actor.f] ??= []).push(actor);
  for (const [i, [x, z]] of gates.entries()) {
    const was = s.open[i];
    const near = occupants[gateFloor(i)]?.some(
      (b) =>
        b.hp &&
        b.f === gateFloor(i) &&
        abs(b.z - z) < 1.8 &&
        abs(b.x - x) < 2.1 &&
        ((b.inventory && sizeOf(b) > 0.29) ||
          b.type === "elite" ||
          b.type >= 2 ||
          (was && abs(b.z - z) < 0.6)),
    );
    s.open[i] = near ? 1 : max(0, was - dt);
    s.lifted[i] = min(1, max(0, s.lifted[i] + (s.open[i] ? 1 : -1) * dt * 4));
    if (!!was !== !!s.open[i]) emit(s, "door", { x, z, f: gateFloor(i) });
  }
  for (const p of players) {
    const input = inputs[p.id] || {};
    if (p.limit && p.limitUntil < s.t) p.limit = "";
    if (!p.hp) {
      input.fire = false;
      input.key = "";
      if ((p.respawn -= dt) <= 0) spawn(p, s);
      continue;
    }
    if (p.trip) {
      p.running = false;
      p.moving = false;
    }
    if (p.trip?.stairs) {
      p.shield -= dt;
      p.cd -= dt;
      p.a = input.a || 0;
      p.pitch = input.pitch || 0;
      p.low = !!input.low;
      p.lamp = !!input.lamp;
      if (input.key === "swap") use(s, p, "swap");
      fireWeapon(s, p, input, dt);
      if (!p.hp) continue;
      input.key = "";
      const t = p.trip;
      p.x = max(-0.85, min(0.85, p.x + (input.x || 0) * dt * 1.9 * sizeOf(p)));
      t.progress -=
        max(-1, min(1, input.z || 0)) *
        dt *
        sizeOf(p) *
        (input.low ? 0.24 : 0.42);
      if (t.progress >= 1 || t.progress <= 0) {
        p.f = t.progress >= 1 ? 1 : 0;
        p.z = landingZ[p.f] + (p.f ? -0.01 : 0.01);
        p.trip = null;
      }
      continue;
    }
    if (p.trip) {
      input.fire = false;
      input.key = "";
      transit(s, p, dt);
      continue;
    }
    p.shield -= dt;
    p.cd -= dt;
    p.a = input.a || 0;
    p.pitch = input.pitch || 0;
    p.low = !!input.low;
    p.lamp = !!input.lamp;
    if (input.key) {
      use(s, p, input.key);
      input.key = "";
    }
    if (p.trip) continue;
    const w = p.inventory[0];
    const len = hypot(input.x || 0, input.z || 0);
    if (p.stamina > 0.3) p.tired = false;
    p.running = !!input.run && !p.low && !p.tired && len > 0.85;
    p.stamina = min(1, max(0, p.stamina + dt * (p.running ? -0.17 : 0.115)));
    if (!p.stamina) p.tired = true;
    const speed =
      (dt *
        sizeOf(p) *
        (1 - (0.46 * kg(p)) / maxKg) *
        (p.low ? 1.95 : p.running ? 6.25 : 3.85) *
        (w ? guns[w.k][2] : 1)) /
      max(1, len);
    p.moving = !!len;
    const beforeZ = p.z;
    if (len) move(s, p, input.x * speed, input.z * speed);
    if (
      abs(p.x) < 0.91 &&
      ((p.f === 0 && beforeZ >= landingZ[0] && p.z < landingZ[0]) ||
        (p.f === 1 && beforeZ <= landingZ[1] && p.z > landingZ[1]))
    ) {
      p.trip = { stairs: true, progress: p.f ? 0.999 : 0.001 };
    }
    fireWeapon(s, p, input, dt);
  }
  updateShells(s, players, dt);
  for (const p of players) {
    if (!p.hp || sizeOf(p) > 0.201 || (p.trip && !p.trip.stairs)) continue;
    for (const other of players) {
      if (!other.hp || other.tiny || (other.trip && !other.trip.stairs))
        continue;
      const a = location(p),
        b = location(other);
      if (
        dist(a, b) < 0.44 &&
        (a.f === -1 || ray(s, a, b.x - a.x, b.z - a.z, 1) >= 1)
      ) {
        if (p.shield <= 0) {
          p.crushed = true;
          damage(s, p, 20, other);
        }
        break;
      }
    }
  }
  for (const b of s.bots)
    if (b.hp && sizeOf(b) <= 0.201 && !b.trip) {
      const killer = [...players, ...s.bots].find(
        (o) =>
          o.hp &&
          !o.tiny &&
          !o.trip &&
          (o.inventory || (o.weapon && typeof b.type === "number")) &&
          dist(b, o) < 0.45,
      );
      if (killer) damage(s, b, 100, killer);
    }
  if (s.calls?.length) s.calls = s.calls.filter((c) => s.t - c.time < 2.6);
  for (const p of players) leaveTrack(s, p);
  landCasings(s);
  reportBodies(s);
  for (const p of players) p.lightSpot = lightSpot(s, p);
  // Enable local fights on first visit, then keep them alive even after the player leaves.
  for (const p of players) if (p.f) s.activeFloors[p.f] = true;
  const forces = {};
  for (const b of s.bots) {
    if (!b.hp || !s.activeFloors[b.f] || b.type === "vip") continue;
    const squads = forces[b.f] || (forces[b.f] = [[], []]);
    squads[Number(typeof b.type === "number")].push(b);
  }
  // Only inhabited neighbourhoods run at frame rate. Stagger distant patrols
  // and integrate elapsed time rather than freezing or respawning their actors.
  const hot = new Map(),
    leaders = new Map();
  for (const b of s.bots)
    if (b.type === "vip" || b.type === "guard") leaders.set(b.id, b);
  protection.update(s, dt, players, leaders);
  for (const [index, b] of s.bots.entries()) {
    if (!b.hp) continue;
    const x = Math.floor(b.x / 10) * 10 + 5,
      z = Math.floor(b.z / 10) * 10 + 5;
    const zone = b.f || (x + 100) * 1000 + z;
    if (!hot.has(zone))
      hot.set(
        zone,
        players.some(
          (p) =>
            p.hp &&
            ((p.trip?.stairs && b.f <= 1) ||
              (p.f === b.f &&
                (b.f ||
                  hypot(max(0, abs(p.x - x) - 5), max(0, abs(p.z - z) - 5)) <=
                    22))),
        ),
      );
    const full =
      hot.get(zone) ||
      b.probe ||
      (b.blastPlan && s.t - b.blastPlan.at < 2) ||
      (b.duty && leaders.get(b.escort)?.protection?.phase !== "hold") ||
      b.trip ||
      b.tiny ||
      b.panic ||
      b.fear ||
      b.plan ||
      b.alert ||
      b.noise?.until > s.t;
    if (!full && s.t < (b.nextThink ?? (index % 10) * 0.04)) continue;
    const elapsed = full ? dt : min(0.45, s.t - (b.lastThink || 0));
    b.lastThink = s.t;
    b.nextThink = full ? 0 : s.t + 0.39;
    brain(
      s,
      b,
      elapsed,
      full ? players : [],
      forces[b.f]?.[Number(typeof b.type !== "number")],
      leaders.get(b.handler || b.escort),
    );
  }
  patrolTunes(s, players);
  if (
    !s.winner &&
    s.mode !== "combat" &&
    s.taken &&
    players.length &&
    players.every(atAnnex)
  )
    s.winner = "coop";
}
