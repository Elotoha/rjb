import layouts from "./layout.json";
export const guns = [
  ["Silencieux", 10, 0.96, 1, 0.29],
  ["Pistolet", 8, 1, 2, 0.26],
  ["Chasse", 5, 0.78, 2, 0.71],
  ["Mitrailleuse", 36, 0.48, 1, 0.47],
  ["Grenade", 3, 0.67, 5, 1.1],
];
export const species = ["Chauve-souris", "Chien", "Loup-garou", "Serpent"];
export const exits = [
  [0, -9, 0, 1],
  [0, -36, 0, 2],
  [-6, -20, 1, 2],
  [6, -20, 1, 2],
];
export const annex = [
  [-12.5, -29, 1, 28],
  [12.5, -29, 1, 28],
  [0, -42, 25, 1],
  [0, -40, 15, 0.5],
  [-7.5, -35, 0.5, 10],
  [7.5, -35, 0.5, 10],
  [-4.5, -30, 6, 0.45],
  [4.5, -30, 6, 0.45],
  [-4, -20, 5, 2],
  [4, -25, 6, 2],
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
export const walls = [
  ...layouts.map((l) => l.walls.filter((_, i) => i !== 2).concat(annex)),
  rooms,
  rooms,
];
const { sin, cos, hypot, abs, min, max, atan2, PI } = Math;
const dist = (a, b) => (a.f === b.f ? hypot(a.x - b.x, a.z - b.z) : Infinity);
export function ray(s, p, dx, dz, maxD = 40, r = 0, ignoreDoors = false) {
  const ix = 1 / (dx || 1e-8),
    iz = 1 / (dz || 1e-8);
  const blocks = walls[p.f ? 3 : s.level];
  for (let i = 0; i < blocks.length + (p.f && !ignoreDoors ? 6 : 0); i++) {
    if (i >= blocks.length && s.lifted[i - blocks.length] >= 1) continue;
    const [x, z, w, d] =
      i < blocks.length ? blocks[i] : gates[i - blocks.length];
    const u = (x - p.x) * ix,
      v = (z - p.z) * iz,
      a = (w / 2 + r) * abs(ix),
      b = (d / 2 + r) * abs(iz);
    const t = max(0, u - a, v - b);
    if (t <= min(u + a, v + b)) maxD = min(t, maxD);
  }
  return maxD;
}
function move(s, p, x, z) {
  if (x)
    p.x +=
      Math.sign(x) * max(0, ray(s, p, Math.sign(x), 0, abs(x), 0.31) - 0.00001);
  if (z)
    p.z +=
      Math.sign(z) * max(0, ray(s, p, 0, Math.sign(z), abs(z), 0.31) - 0.00001);
}
export const atAnnex = (p) =>
  p.hp && !p.f && p.z < -30.4 && p.z > -40 && abs(p.x) < 7;
const gun = (k) => ({ k, n: guns[k][1], reserve: guns[k][1] * 3 });
export function world(level, mode) {
  const s = {
    level,
    mode,
    t: 0,
    players: {},
    items: [],
    bots: [],
    events: [],
    lifted: gates.map(() => 0),
    open: gates.map(() => 0),
    winner: "",
    seq: 0,
  };
  const bot = (type, f, path, hp, y = 0) =>
    s.bots.push({
      type,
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
  for (const [x, z, b, d] of layouts[level].routes)
    bot(
      "guard",
      0,
      [
        [x, z],
        [b, d],
      ],
      2,
    );
  for (const x of [-10.48, 10.48]) bot("tower", 0, [[x, 2.05]], 2, 3);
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
    2,
    [
      [-8, -37.4],
      [-4.3, -37.4],
      [-4.3, -38.7],
      [-8, -38.7],
    ],
    1,
  );
  for (const [k, f, x, z] of [
    [0, 1, -6, -10],
    [0, 2, 6, -36],
    [1, 1, 0, -18],
    [1, 2, -6, -30.4],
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
      [6, -33],
      [6, -26],
      [6, -9],
      [6, -20],
    ],
    28,
  );
  for (const [f, x, z, k] of [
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
  ])
    s.items.push({
      x,
      z,
      f,
      kind: typeof k === "number" ? "gun" : k,
      gun: typeof k === "number" ? gun(k) : null,
    });
  return s;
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
    const d = hypot(p.x - x, p.z - (a === 1 && p.f === 2 ? -26 : z));
    if ((p.f === a || p.f === b) && d < best) {
      best = d;
      choice = "lift" + i;
    }
  });
  s.items.forEach((v, i) => {
    const d = dist(p, v);
    if (d < best && ray(s, p, v.x - p.x, v.z - p.z, 1) >= 1) {
      best = d;
      choice = "item" + i;
    }
  });
  return choice;
}
function emit(s, kind, p, k) {
  s.events.push({ kind, x: p.x, z: p.z, f: p.f, y: p.y || 0, id: p.id, k });
}
function ride(s, p, i) {
  const [x, z, a, b] = exits[i];
  p.trip = {
    f: p.f === a ? b : a,
    left: 1.65,
    x,
    z: a === 1 && p.f === 1 ? -26 : z,
  };
  emit(s, "lift", p, i);
}
function use(s, p, key) {
  if (p.reload || p.burst || p.trip) return;
  const inv = p.inventory;
  if (key === "swap" && inv.length === 2) inv.reverse();
  if (key === "drop" && inv.length) {
    inv[0].starter = false;
    s.items.push({ x: p.x, z: p.z, f: p.f, kind: "gun", gun: inv.shift() });
  }
  if (key !== "use") return;
  const c = context(s, p);
  if (c.startsWith("lift")) return ride(s, p, +c.slice(4));
  if (!c) return;
  const i = +c.slice(4),
    v = s.items[i];
  if (v.kind === "med") {
    if (p.hp >= 5) return;
    p.hp = 5;
  }
  if (v.kind === "ammo") {
    if (!inv.length) return;
    for (const w of inv) w.reserve += guns[w.k][1] * 2;
  }
  if (v.kind === "gun") {
    const old = inv.length === 2 ? inv.shift() : null;
    inv.unshift(v.gun);
    if (old) {
      old.starter = false;
      v.gun = old;
      return;
    }
  }
  s.items.splice(i, 1);
}
function damage(s, p, n, by) {
  if (s.winner || !p.hp || p.trip || (p.shield > 0 && by !== p)) return;
  p.hp = max(0, p.hp - n);
  emit(s, "hit", p, typeof by?.type === "number" ? by.type : -1);
  if (p.hp) return;
  emit(s, "fall", p);
  if (p.type === "vip") s.taken = true;
  if (p.inventory) {
    if (s.mode === "solo") s.winner = "dead";
    else p.respawn = 2.5;
    if (s.mode === "combat" && by?.inventory && by !== p && ++by.score >= 10)
      s.winner = by.name;
  }
}
function shoot(s, p) {
  const w = p.inventory[0],
    k = w.k,
    dx = sin(p.a),
    dz = -cos(p.a);
  w.n--;
  emit(s, "shot", p, k);
  const actors = [...s.bots, ...Object.values(s.players)];
  let d = ray(s, p, dx, dz, 22),
    target = null;
  const eye = p.low ? 1.05 : 1.6;
  if (p.pitch > 0) d = min(d, eye / Math.tan(p.pitch));
  for (const b of actors) {
    if (b === p || b.f !== p.f || !b.hp || b.trip) continue;
    const x = b.x - p.x,
      z = b.z - p.z,
      t = x * dx + z * dz,
      h = eye - Math.tan(p.pitch) * t - (b.y || 0);
    if (
      t < 0 ||
      t > d ||
      abs(x * dz - z * dx) > 0.45 + t * (k === 2 ? 0.116 : 0.02) ||
      h < -0.2 ||
      h > (b.type === 3 ? 3 : 2.1) ||
      ray(s, p, x, z, 1) < 1
    )
      continue;
    if (k === 2) {
      damage(s, b, t < 5 ? 5 : 2, p);
      continue;
    }
    d = t;
    target = b;
  }
  const impact = {
    x: p.x + dx * max(0, d - 0.07),
    z: p.z + dz * max(0, d - 0.07),
    f: p.f,
    y: max(0.1, min(3, eye - Math.tan(p.pitch) * d)),
  };
  emit(s, k === 4 ? "boom" : "impact", impact);
  if (k === 4) {
    for (const b of actors)
      if (
        dist(impact, b) < 4 &&
        ray(s, impact, b.x - impact.x, b.z - impact.z, 1) >= 1
      )
        damage(s, b, dist(impact, b) < 2.65 ? 10 : 3, p);
  } else if (target) damage(s, target, guns[k][3], p);
  for (const b of s.bots)
    if (b.type === "guard" && dist(b, p) < (k === 0 ? 2 : 11))
      b.noise = { x: p.x, z: p.z, until: s.t + 3 };
  if (!w.n && w.reserve) p.reload = 1.35;
}
// Fixed navigation points at the openings and intersections of each floor.
function detour(s, b, x, z) {
  const grid = b.f ? [-6, 0, 6] : [-10.6, -6, 0, 6, 10.6];
  const rows =
    b.f === 1
      ? [-7.5, -20.9]
      : b.f === 2
        ? [-25, -38]
        : [12, 7, 3, -2, -8, -13, -18, -27, -32];
  const points = rows.flatMap((z) => grid.map((x) => ({ x, z })));
  if (!b.f)
    for (const x of [-6, 0, 6]) for (const z of [-5, 1]) points.push({ x, z });
  const clear = (a, c) => ray(s, a, c.x - a.x, c.z - a.z, 1, 0.313, true) >= 1;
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
function brain(s, b, dt, players) {
  if (!b.hp) return;
  if (b.trip) return transit(s, b, dt);
  const monster = typeof b.type === "number",
    tower = b.type === "tower";
  b.cd -= dt;
  const visible = (p) =>
    monster ||
    dist(b, p) < 1.9 ||
    b.alert ||
    Math.cos(atan2(p.x - b.x, b.z - p.z) - b.a) > 0.7;
  const target = players
    .filter(
      (p) =>
        p.hp &&
        !p.trip &&
        b.f === p.f &&
        (monster || !p.f) &&
        dist(b, p) < (tower ? 12 : 10) * (p.low ? 0.77 : 1) &&
        visible(p) &&
        ray(s, b, p.x - b.x, p.z - b.z, 1) >= 1,
    )
    .sort((a, c) => dist(a, b) - dist(c, b))[0];
  const seen = target && b.type !== "vip";
  if (seen) {
    if (!b.alert) emit(s, monster ? "charge" : "alert", b, b.type);
    b.noise = { x: target.x, z: target.z, until: s.t + 3 };
    if (b.cd <= 0 && (!monster || dist(b, target) < 1.45)) {
      b.cd = monster ? 1.25 : 1.1;
      emit(s, monster ? "bite" : "shot", b, monster ? b.type : 1);
      if (monster || Math.random() < max(0.14, 0.42 - dist(b, target) * 0.025))
        damage(s, target, monster && b.type >= 2 ? 2 : 1, b);
      else emit(s, "miss", target);
    }
  }
  b.alert = !!seen;
  if (monster && !seen && s.t > (b.cry ?? (s.bots.indexOf(b) % 7) * 1.6 + 1)) {
    b.cry = s.t + 8 + (s.bots.indexOf(b) % 4) * 2;
    emit(s, "roar", b, b.type);
  }
  if (tower) {
    b.a = seen
      ? atan2(target.x - b.x, b.z - target.z)
      : -Math.sign(b.x) * (2.06 + 0.54 * sin(s.t * 0.65));
    return;
  }
  if (!seen && b.type === "guard") {
    const heard = players.find(
      (p) => p.hp && p.moving && !p.low && dist(p, b) < 4,
    );
    if (heard) b.noise = { x: heard.x, z: heard.z, until: s.t + 2 };
  }
  const search = b.noise?.until > s.t;
  const [x, z] = search ? [b.noise.x, b.noise.z] : b.path[b.goal];
  let dx = x - b.x,
    dz = z - b.z;
  const r = hypot(dx, dz);
  // Choose a reachable corner when a wall blocks the return to patrol or a noise.
  if (
    !seen &&
    (!monster || b.type >= 2) &&
    ray(s, b, dx, dz, 1, 0.31, true) < 1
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
  if (!search && b.wait > 0) {
    b.wait -= dt;
    b.a += dt * 0.58;
    return;
  }
  if (r < 0.21) {
    if (search) b.noise = null;
    else {
      b.goal = (b.goal + 1) % b.path.length;
      b.wait = monster ? 0.28 : 1.22;
      if (b.type === 3 && (z === -20 || z === -26)) ride(s, b, 3);
    }
    return;
  }
  const diff = atan2(dx, -dz) - b.a;
  b.a += max(-dt * 4, min(dt * 4, atan2(sin(diff), cos(diff))));
  if (seen && (!monster || r < 0.84)) return;
  const speed = monster
    ? [2.4, 2.7, 1.9, 1.48][b.type]
    : search
      ? 2
      : b.type === "vip"
        ? 1.1
        : 1.46;
  const len = hypot(dx, dz) || 1;
  const step = min(len, speed * dt) * max(0, cos(diff));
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
export function step(s, inputs, dt) {
  if (s.winner) return;
  s.t += dt;
  const players = Object.values(s.players);
  for (const [i, [x, z]] of gates.entries()) {
    const was = s.open[i];
    const near = [...players, ...s.bots].some(
      (b) =>
        b.hp &&
        b.f &&
        abs(b.z - z) < 1.8 &&
        abs(b.x - x) < 2.1 &&
        (b.inventory || b.type >= 2 || (was && abs(b.z - z) < 0.6)),
    );
    s.open[i] = near ? 1 : max(0, was - dt);
    s.lifted[i] = min(1, max(0, s.lifted[i] + (s.open[i] ? 1 : -1) * dt * 4));
    if (!!was !== !!s.open[i]) emit(s, "door", { x, z, f: i < 3 ? 1 : 2 });
  }
  for (const p of players) {
    const input = inputs[p.id] || {};
    if (!p.hp) {
      input.fire = false;
      input.key = "";
      if ((p.respawn -= dt) <= 0 && s.mode !== "solo") spawn(p, s);
      continue;
    }
    if (p.trip?.stairs) {
      input.fire = false;
      input.key = "";
      const t = p.trip;
      t.progress -=
        max(-1, min(1, input.z || 0)) * dt * (input.low ? 0.24 : 0.42);
      if (t.progress >= 1 || t.progress <= 0) {
        p.f = t.progress >= 1 ? 1 : 0;
        p.x = 0;
        p.z = p.f ? -8.5 : -9;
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
    if (input.key) {
      use(s, p, input.key);
      input.key = "";
    }
    if (p.trip) continue;
    const w = p.inventory[0];
    const len = hypot(input.x || 0, input.z || 0);
    const speed =
      (dt * (p.low ? 1.95 : 3.85) * (w ? guns[w.k][2] : 1)) / max(1, len);
    p.moving = !!len;
    if (len) move(s, p, input.x * speed, input.z * speed);
    if (
      abs(p.x) < 0.91 &&
      ((p.f === 0 && p.z < -9.48 && input.z < 0) ||
        (p.f === 1 && p.z > -8 && input.z > 0))
    ) {
      p.trip = { stairs: true, progress: p.f ? 0.999 : 0.001 };
      input.fire = false;
      continue;
    }
    if (!w) {
      input.fire = false;
      continue;
    }
    if (!w.n && w.reserve && !p.reload) p.reload = 1.35;
    if (p.reload > 0) {
      p.reload = max(0, p.reload - dt);
      if (!p.reload) {
        w.n = min(w.reserve, guns[w.k][1]);
        w.reserve -= w.n;
      }
    }
    if (input.fire && !p.reload && p.cd <= 0 && w.n) {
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
  for (const b of s.bots) brain(s, b, dt, players);
  if (
    !s.winner &&
    s.mode !== "combat" &&
    s.taken &&
    players.length &&
    players.every(atAnnex)
  )
    s.winner = "coop";
}
