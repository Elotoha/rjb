const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const sim = { exports: {} };
const bundle = buildSync({
  entryPoints: ["sim.js"],
  bundle: true,
  platform: "node",
  write: false,
});
new Function("module", bundle.outputFiles[0].text)(sim);
const { world, join, step, context, ray } = sim.exports;
const wait = (s, n) => {
  for (let i = 0; i < n; i++) step(s, {}, 0.04);
};
const play = (s, a) => step(s, { a }, 0.04);
for (let i = 0; i < 3; i++) {
  const s = world(i, "combat");
  for (let j = 0; j < 6; j++) join(s, "p" + j);
  for (const p of [...Object.values(s.players), ...s.bots, ...s.items])
    assert(ray(s, p, 1, 1, 1, 0.31) > 0);
  s.players = {};
  const count = s.bots.length;
  wait(s, 1000);
  assert.equal(s.bots.length, count);
  assert(
    s.bots
      .filter((b) => typeof b.type === "number")
      .every((b) => b.f > 0 || ((b.den || b.handler) && b.type <= 1)),
  );
  assert(s.events.some((e) => e.kind === "door"));
  assert(
    s.events.some(
      (e) => e.kind === "lift" && s.bots.find((b) => b.id === e.id).type === 3,
    ),
  );
  s.bots = [];
  const p = join(s, "a");
  for (const z of [-1, 1, -1]) {
    Object.assign(p, { x: 0, z: p.f ? -8.1 : -9.4 });
    for (let j = 0; j < 65; j++) play(s, { z, x: 0 });
    assert.equal(p.f, z < 0 ? 1 : 0);
    assert(!p.trip);
  }
  for (const [x, z, f] of [
    [-6, -20, 2],
    [0, -36, 0],
  ]) {
    Object.assign(p, { x, z });
    assert(context(s, p).startsWith("lift"));
    play(s, { key: "use" });
    wait(s, 43);
    assert.equal(p.f, f);
  }
}
{
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  p.x = 3;
  p.z = 12;
  play(s, { key: "use" });
  assert.equal(p.inventory.length, 2);
  play(s, { fire: true });
  wait(s, 13);
  assert.equal(p.inventory[0].n, 32);
  const gun = p.inventory[0];
  play(s, { key: "drop" });
  p.x = -3;
  wait(s, 300);
  assert(s.items.some((i) => i.gun === gun && i.x === 3 && i.z === 12));
  play(s, { key: "use" });
  assert.equal(p.inventory[0].k, 4);
  p.z = 14;
  play(s, { fire: true, a: Math.PI });
  wait(s, 6);
  assert.equal(p.hp, 0);
  wait(s, 65);
  assert.equal(p.hp, 5);
  assert(s.events.some((e) => e.kind === "boom"));
}
for (const mode of ["coop", "combat"]) {
  const s = world(0, mode);
  s.bots = [];
  const a = join(s, "a", "Iris"),
    b = join(s, "b", "Atlas");
  for (let i = 0; i < (mode === "combat" ? 10 : 1); i++) {
    Object.assign(b, { x: 0, z: 10, shield: 0 });
    a.inventory[0].n = 8;
    for (let j = 0; j < 3; j++) {
      play(s, { fire: true });
      wait(s, 8);
    }
    assert.equal(b.hp, 0);
    if (i === 9) break;
    wait(s, 65);
    assert.equal(b.hp, 5);
    assert.equal(s.winner, "");
  }
  if (mode === "combat") assert.equal(s.winner, "Iris");
  else {
    s.taken = true;
    a.z = -35;
    wait(s, 1);
    assert.equal(s.winner, "");
    b.z = -32;
    wait(s, 1);
    assert.equal(s.winner, "coop");
  }
}
for (const [f, x, z, other] of [
  [0, 2, 2, 0],
  [1, 0, -12, -16],
  [1, 0, -13, -15],
  [1, -1.7, -11, -12.1],
]) {
  const s = world(0, "coop"),
    p = join(s, "a");
  Object.assign(p, { f, x, z, shield: 0 });
  const b = s.bots.find((b) => b.type === (f ? 1 : "guard"));
  Object.assign(b, { f, x, z: other, a: Math.PI });
  s.bots = [b];
  step(s, {}, 0.04);
  assert(
    !s.events.some((e) => ["charge", "shot", "bite", "hit"].includes(e.kind)),
  );
  assert(ray(s, p, 0, other - z, 1) < 1);
}
for (const type of [0, 1, 2, 3]) {
  const s = world(0, "solo"),
    p = join(s, "a");
  Object.assign(p, { f: 1, x: 0, z: -9, shield: 0 });
  const b = s.bots.find((b) => b.type === type);
  Object.assign(b, { f: 1, x: 0, z: -10 });
  s.bots = [b];
  step(s, {}, 0.04);
  if (type === 1) {
    assert(s.events.some((e) => e.kind === "warning"));
    wait(s, 74);
    assert.equal(p.hp, 5);
    wait(s, 2);
    assert.equal(p.hp, 4);
  }
  for (const kind of [type === 1 ? "bark" : "charge", "bite", "hit"])
    assert(s.events.some((e) => e.kind === kind && e.k === type));
  assert(!s.events.some((e) => e.kind === "shot"));
}
{
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { x: 0, z: -9.45 });
  for (let i = 0; i < 28; i++) play(s, { x: 0, z: -1 });
  assert(p.trip.stairs && p.trip.progress > 0.4);
  for (let i = 0; i < 31; i++) play(s, { x: 0, z: 1 });
  assert(!p.trip && p.f === 0);
}
for (let level = 0; level < 3; level++) {
  const s = world(level, "solo"),
    vip = s.bots.find((b) => b.type === "vip");
  for (const b of s.bots.filter((b) => b.f)) {
    for (const [x, z, a, f, end] of sim.exports.exits) {
      if (b.f === a || b.f === f)
        assert(Math.hypot(b.x - x, b.z - (b.f === f ? (end ?? z) : z)) >= 4);
    }
  }
  const start = vip.x;
  wait(s, 75);
  assert(vip.f === 4 && vip.z < -36 && vip.x > start + 1);
}
for (const level of [0, 1, 2]) {
  const counts = [0, 1, 2].map(
    (n) =>
      world(level, "solo", n).bots.filter((b) =>
        ["guard", "elite", "tower"].includes(b.type),
      ).length,
  );
  assert(counts[0] < counts[1] && counts[1] < counts[2]);
  for (const sign of [-1, 1]) {
    const s = world(level, "solo"),
      p = join(s, "a");
    const target = s.bots.find(
      (b) => b.type === "tower" && Math.sign(b.x) === sign,
    );
    play(s, {
      a: Math.atan2(target.x, p.z - target.z),
      pitch: -0.19,
      fire: true,
    });
    assert.equal(target.hp, 0);
    const loot = s.items.filter(
      (v) => Math.hypot(v.x - target.x, v.z - target.z) < 0.7,
    );
    assert.deepEqual(
      loot.map((v) => v.kind),
      ["gun", "armor", "ammo", "ammo"],
    );
    Object.assign(p, { x: target.x, z: target.z });
    const caseId = loot[0].caseId;
    assert(Number.isInteger(caseId));
    assert.equal(new Set(loot.map((v) => v.uid)).size, 4);
    for (const [i, item] of loot.entries()) {
      assert(
        item.caseId === caseId && item.x === loot[0].x && item.z === loot[0].z,
      );
      sim.exports.interact(s, p, "take" + item.uid);
      assert.equal(s.items.filter((v) => v.caseId === caseId).length, 3 - i);
    }
    assert.equal(p.armor, 2);
    assert.equal(p.inventory.length, 2);
    assert.equal(p.mags.length, 5);
  }
}
{
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  for (let i = 0; i < 165; i++) play(s, { x: 1, z: 0, run: true });
  assert(p.tired && !p.running);
  wait(s, 100);
  assert(!p.tired);
  function take(f, x, z) {
    Object.assign(p, { f, x, z });
    play(s, { key: "use" });
    wait(s, 44);
  }
  take(2, 6, -37);
  assert.equal(p.f, 2);
  take(1, -6, -17);
  assert(s.power);
  take(2, 6, -37);
  assert.equal(p.f, 3);
  take(3, 6, -61);
  assert.equal(p.f, 3);
  take(3, 6, -57);
  assert(s.card);
  take(3, 6, -61);
  assert.equal(p.f, 4);
  take(4, 6, -69);
  assert.equal(p.f, 3);
  take(3, 0, -60);
  assert.equal(p.f, 4);
  take(4, 0, -80);
  assert.equal(p.f, 3);
  take(3, 0, -48);
  assert.equal(p.f, 1);
}
{
  const s = world(0, "coop"),
    a = join(s, "a"),
    b = join(s, "b");
  s.bots = [];
  const { interact } = sim.exports;
  for (const key of ["kit", "ammo1"]) {
    interact(s, a, key);
    const id = s.items.at(-1).uid;
    interact(s, b, "take" + id);
    interact(s, b, "take" + id);
  }
  assert.equal(b.kits, 2);
  assert.equal(a.kits, 0);
  assert.equal(sim.exports.reserve(a, 1), 16);
  assert.equal(sim.exports.reserve(b, 1), 32);
  const vest = s.items.find((v) => v.kind === "armor");
  interact(s, a, "take" + vest.uid);
  assert(!a.armor);
  a.z = vest.z;
  interact(s, a, "take" + vest.uid);
  assert.equal(a.armor, 5);
}
{
  const s = world(0, "solo"),
    a = join(s, "a");
  s.bots = [];
  s.power = true;
  a.x = -3;
  a.z = 12;
  play(s, { key: "use" });
  a.z = 14;
  play(s, { a: Math.PI, fire: true });
  wait(s, 70);
  assert.equal(a.inventory.length, 0);
  assert.equal(a.kits, 0);
  assert(s.power);
  const pack = s.items.find((v) => v.kind === "pack");
  assert(pack.x === -3 && pack.z === 14 && pack.weapons.length === 2);
  a.x = -3;
  a.z = 14;
  play(s, { key: "use" });
  assert.equal(a.inventory.length, 2);
  assert.equal(a.kits, 1);
}
{
  const s = world(0, "solo"),
    a = join(s, "a");
  const b = s.bots.find((b) => b.type === 0 && b.f === 1);
  s.bots = [b];
  Object.assign(a, { x: -6, z: -7, f: 1 });
  b.a = 0;
  wait(s, 1);
  assert(!b.chasing);
  play(s, { x: 0.9, z: 0 });
  assert(b.chasing);
}
{
  const { slots, kg, interact } = sim.exports;
  const s = world(0, "solo"),
    p = join(s, "a");
  const take = (v) => {
    Object.assign(p, { x: v.x, z: v.z, f: v.f });
    interact(s, p, "take" + v.uid);
  };
  const heavy = s.items.filter((i) => i.gun?.k === 3);
  take(heavy[0]);
  interact(s, p, "gun1");
  take(heavy[1]);
  assert.equal(p.inventory.length, 1);
  assert.equal(p.limit, "Trop lourd");
  assert(kg(p) < 18);
  const empty = world(0, "solo"),
    q = join(empty, "b");
  q.kits = 8;
  assert.equal(slots(q), 12);
  const med = empty.items.find((i) => i.kind === "med");
  Object.assign(q, { x: med.x, z: med.z, f: med.f });
  interact(empty, q, "take" + med.uid);
  assert.equal(slots(q), 12);
  assert(empty.items.includes(med));
}
for (const type of ["guard", "elite"]) {
  const s = world(0, "coop"),
    p = join(s, "a"),
    b = s.bots.find((b) => b.type === type);
  Object.assign(b, { f: 0, x: 0, z: 10, a: Math.PI, hp: 2, wait: 2 });
  Object.assign(p, { x: 0, z: 12, shield: 0, armor: 1 });
  s.bots = [b];
  const start = s.items.length;
  wait(s, 20);
  assert.equal(b.weapon.n, 7);
  play(s, { a: 0, fire: true });
  assert.equal(b.hp, 0);
  const drops = s.items.slice(start);
  assert.equal(drops.length, 4);
  assert.equal(drops[0].gun.n, 7);
  Object.assign(p, { z: 10, armor: 1 });
  sim.exports.interact(s, p, "take" + drops[1].uid);
  assert.equal(p.armor, type === "elite" ? 3 : 2);
  assert.equal(drops[1].points, 1);
  wait(s, 80);
  assert.deepEqual(s.items.slice(start), drops);
}
for (const mode of ["solo", "coop"]) {
  const s = world(0, mode),
    p = join(s, "a");
  const { interact, kg, cache } = sim.exports;
  s.bots = [];
  for (const k of [0, 2, 4]) {
    const item = s.items.find((i) => i.gun?.k === k);
    Object.assign(p, { x: item.x, z: item.z, f: item.f });
    interact(s, p, "take" + item.uid);
  }
  assert.deepEqual(
    p.inventory.map((g) => g.k),
    [4, 2, 0, 1],
  );
  assert(kg(p) < 18);
  interact(s, p, "equip2");
  assert.equal(p.inventory[0].k, 0);
  interact(s, p, "gun3");
  assert.equal(s.items.at(-1).gun.k, 1);
  interact(s, p, "swap");
  assert.equal(p.inventory[0].k, 4);
  while (p.inventory.length) interact(s, p, "drop");
  Object.assign(p, { x: cache.x, z: cache.z - 0.76 });
  assert.equal(context(s, p), "cache");
  interact(s, p, "use");
  assert.deepEqual(p.inventory, [{ k: 1, n: 8 }]);
  assert.notEqual(context(s, p), "cache");
}
for (const type of [0, 1, 2, 3]) {
  const s = world(0, "solo"),
    p = join(s, "a"),
    b = s.bots.find((b) => b.type === type);
  s.bots = [b];
  Object.assign(p, { f: b.f, x: 0, z: b.f === 2 ? -28 : -9, hp: 1, shield: 0 });
  Object.assign(b, { x: 0, z: p.z - 1, a: Math.PI });
  wait(s, type === 1 ? 80 : 2);
  assert.equal(p.hp, 0);
  const origin = { x: p.x, z: p.z };
  wait(s, 100);
  assert.equal(p.hp, 5);
  assert(!b.chasing && !b.alert);
  assert(
    Math.hypot(b.x - origin.x, b.z - origin.z) > 1.5,
    "camping monster " + type,
  );
}
// Crossing the threshold is mandatory, including behind the house and in the annex.
for (const [f, z, direction] of [
  [0, -32, -1],
  [0, -12, -1],
  [1, -7.65, 1],
  [2, -29, -1],
  [3, -55, -1],
  [4, -72, 1],
]) {
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { x: 0, z, f });
  for (let i = 0; i < 60; i++) {
    const prev = p.z;
    play(s, { z: direction, x: 0 });
    assert(!p.trip && p.f === f && Math.abs(p.z - prev) < 0.26);
  }
}
{
  const s = world(0, "coop"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { x: 6, z: -20, f: 1 });
  play(s, { key: "take9876" });
  assert(!p.trip);
  play(s, { key: "lift2" });
  assert(!p.trip);
  play(s, { key: "lift3" });
  assert.equal(p.trip.f, 2);
}
for (const [f, z, a, pitch, blocked] of [
  [1, -10, 0, 0, false],
  [0, -7, Math.PI, 0.08, false],
  [1, -16, 0, -0.14, true],
  [1, -10, 0, 0.8, true],
  [1, -10, Math.PI / 2, 0, true],
]) {
  const s = world(0, "coop"),
    p = join(s, "a"),
    b = join(s, "b");
  s.bots = [];
  Object.assign(p, { x: 0, z: -9.48, trip: { stairs: true, progress: 0.5 } });
  Object.assign(b, { f, x: 0, z, shield: 0 });
  play(s, { fire: true, a, pitch });
  assert.equal(p.inventory[0].n, 7);
  // Looking up the stairs aligns with the unprotected head.
  assert.equal(
    b.hp,
    blocked ? 5 : f === 0 ? 0 : 3,
    JSON.stringify({ f, z, a, pitch }),
  );
  assert(s.events.some((e) => e.kind === "impact" && (blocked || e.f === f)));
}
{
  const s = world(0, "coop"),
    p = join(s, "a"),
    b = join(s, "b");
  s.bots = [];
  Object.assign(p, { x: 0, z: -9.48, trip: { stairs: true, progress: 0.2 } });
  Object.assign(b, {
    x: 0,
    f: 1,
    z: -8,
    trip: { stairs: true, progress: 0.7 },
    shield: 0,
  });
  play(s, { fire: true, a: 0, pitch: 0.15 });
  assert.equal(b.hp, 3);
  p.inventory = [{ k: 3, n: 3 }];
  p.cd = 0;
  p.mags = [3];
  play(s, { fire: true, a: Math.PI / 2 });
  wait(s, 45);
  assert.equal(p.inventory[0].n, 36);
  assert.equal(p.mags.length, 0);
  p.inventory = [{ k: 4, n: 1 }];
  play(s, { fire: true, a: Math.PI / 2 });
  wait(s, 10);
  assert.equal(p.hp, 0);
  wait(s, 65);
  assert(p.hp === 5 && !p.trip);
}
// Shared Shrinker, battery and floor logic runs locally and in the room Worker.
{
  const s = world(0, "combat"),
    p = join(s, "a"),
    q = join(s, "b");
  s.bots = [];
  Object.assign(p, { x: 0, z: 12, shield: 0, inventory: [{ k: 5, n: 6 }] });
  Object.assign(q, { x: 0, z: 10, shield: 0 });
  play(s, { fire: true });
  assert.equal(q.tiny, sim.exports.tinyDuration);
  assert.equal(q.hp, 5);
  const { sizeOf, interact } = sim.exports;
  assert.equal(sizeOf(q), 1);
  const before = JSON.stringify(q.inventory),
    count = s.items.length;
  for (const key of ["gun0", "drop", "kit", "ammo1"]) interact(s, q, key);
  assert.equal(JSON.stringify(q.inventory), before);
  assert.equal(count, s.items.length);
  const gun = s.items.find((i) => i.gun);
  Object.assign(q, { x: gun.x, z: gun.z });
  interact(s, q, "take" + gun.uid);
  assert(s.items.includes(gun));
  Object.assign(q, { x: 0, z: 10 });
  wait(s, 25);
  assert(Math.abs(sizeOf(q) - 0.6) < 0.00001);
  wait(s, 25);
  assert(Math.abs(sizeOf(q) - 0.2) < 0.00001);
  assert(s.events.some((e) => e.kind === "beam" && e.k === 5));
  step(s, { a: { x: 1, z: 0 }, b: { x: 1, z: 0 } }, 0.04);
  assert(q.x > 0 && q.x < p.x * 0.25);
  step(s, { b: { fire: true, a: Math.PI } }, 0.04);
  assert.equal(p.hp, 4.8); // A miniature shooter hits the legs at 20% power.
  wait(s, 298);
  assert.equal(q.tiny, 2);
  assert.equal(s.events.filter((e) => e.kind === "restore").length, 1);
  wait(s, 25);
  assert(Math.abs(sizeOf(q) - 0.6) < 0.00001);
  interact(s, q, "drop");
  assert.equal(q.inventory.length, 1);
  wait(s, 25);
  assert.equal(q.tiny, 0);
  interact(s, q, "drop");
  assert.equal(q.inventory.length, 0);
  assert(s.events.some((e) => e.kind === "restore"));
  Object.assign(q, { x: p.x, z: p.z + 0.18, tiny: 4 });
  step(s, {}, 0.04);
  assert(q.crushed && !q.hp && p.score === 1);
  wait(s, 65);
  assert(q.hp === 5 && !q.tiny && !q.crushed);
}
for (const type of ["guard", 0, 1, 2, 3]) {
  const s = world(0, "solo"),
    p = join(s, "a");
  const b = s.bots.find((b) => b.type === type);
  s.bots = [b];
  Object.assign(b, { f: 1, x: 0, z: -10, a: Math.PI });
  Object.assign(p, {
    f: 1,
    x: 0,
    z: -9,
    shield: 0,
    inventory: [{ k: 5, n: 6 }],
  });
  play(s, { fire: true });
  assert(b.tiny > 0);
  if (type === 3) assert.equal(p.hp, 3);
  wait(s, 3);
  if (type !== "guard")
    assert(s.events.some((e) => e.kind === "idle" && e.tiny));
}
{
  const s = world(1, "solo"),
    p = join(s, "a");
  const snakes = s.bots.filter((b) => b.f === 5 && b.type === 3);
  assert.equal(snakes.length, 6);
  s.bots = [];
  Object.assign(p, { x: -6, z: -32, f: 2 });
  play(s, { key: "use" });
  assert(!p.trip);
  s.power = true;
  play(s, { key: "use" });
  wait(s, 44);
  assert.equal(p.f, 5);
  assert.equal(p.z, -90);
  play(s, { key: "use" });
  wait(s, 44);
  assert.equal(p.f, 2);
  assert.equal(p.z, -32);
  const b = snakes[0];
  Object.assign(b, { f: 5, x: 0, z: -96, a: Math.PI });
  s.bots = [b];
  Object.assign(p, {
    f: 5,
    x: 0,
    z: -92,
    inventory: [{ k: 6, n: 50 }],
    mags: [6],
  });
  play(s, { fire: true, held: true });
  assert.equal(b.hp, 28);
  Object.assign(p, { x: -2 });
  Object.assign(b, { x: -2 });
  for (let i = 0; i < 32; i++) play(s, { held: true });
  assert.equal(b.hp, 0);
  const n = p.inventory[0].n;
  assert(n < 40);
  wait(s, 5);
  assert.equal(p.inventory[0].n, n);
  p.inventory[0].n = 1;
  play(s, { held: true });
  wait(s, 36);
  assert.equal(p.inventory[0].n, 50);
  assert(!p.mags.length);
}
{
  const s = world(0, "coop"),
    p = join(s, "a");
  Object.assign(p, { x: 6, z: -90, f: 5 });
  const g = s.bots.find((b) => b.f === 5 && b.type === "elite");
  const snake = s.bots.find((b) => b.f === 5 && b.type === 3);
  // A veteran who has already recovered stands their ground.
  Object.assign(g, { x: 0, z: -95, a: 0, braveUntil: 17 });
  Object.assign(snake, { x: 0, z: -96, a: Math.PI });
  s.bots = [g, snake];
  wait(s, 1);
  assert.equal(g.aimingAt, snake.id);
  assert.equal(snake.aimingAt, g.id);
  assert.equal(g.hp, 1);
  for (const kind of ["shot", "bite", "cry"])
    assert(s.events.some((e) => e.kind === kind));
  wait(s, 35);
  assert(!g.hp);
  assert(!s.taken);
}
{
  const s = world(0, "solo"),
    p = join(s, "a");
  Object.assign(p, { f: 1, x: 0, z: -9, shield: 0 });
  const b = s.bots.find((b) => b.type === 2);
  Object.assign(b, { f: 1, x: 0, z: -10, a: Math.PI, tiny: 15.04 });
  s.bots = [b];
  wait(s, 1);
  assert.equal(p.hp, 3.8);
  b.cd = 0;
  b.tiny = 5;
  wait(s, 1);
  assert.equal(p.hp, 3.4);
}
console.log("Simulation OK");

// Miniature passages, return to full height and the one-way shortcut.
{
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { x: 0, z: -160.5, f: 8, inventory: [{ k: 5, n: 6 }] });
  const walk = (x, z, n) => {
    for (let i = 0; i < n; i++) play(s, { x, z });
  };
  walk(-1, 0, 24);
  assert(p.x > -1.82);
  play(s, { key: "reduce" });
  assert.equal(p.inventory[0].n, 5);
  wait(s, 52);
  walk(-1, 0, 64);
  assert(sim.exports.lowSpace(p));
  assert(s.props.find((o) => o.kind === "duct" && o.f === 8).opened);
  wait(s, 400);
  assert(sim.exports.sizeOf(p) < 0.21);
  walk(1, 0, 72);
  wait(s, 60);
  assert.equal(p.tiny, 0);
  Object.assign(p, { f: 7, x: -9, z: -134.5 });
  walk(-1, 0, 10);
  assert(p.x > -10);
  play(s, { key: "reduce" });
  wait(s, 52);
  walk(-1, 0, 116);
  assert(p.x < -11);
  assert(s.props.some((o) => o.kind === "vault" && o.broken));
  wait(s, 420);
  assert.equal(p.tiny, 0);
  walk(1, 0, 40);
  assert(p.x > -10);
  s.power = true;
  for (const [x, z, f, dest, end] of sim.exports.exits.slice(11)) {
    Object.assign(p, { x, z, f });
    play(s, { key: "use" });
    wait(s, 45);
    assert.equal(p.f, dest);
    assert.equal(p.z, end);
    assert(ray(s, p, 1, 1, 1, 0.31) > 0);
  }
  assert(!context(s, p).startsWith("lift"));
}
{
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { f: 2, x: -6, z: -32, inventory: [{ k: 1, n: 7 }] });
  play(s, { fire: true });
  assert(s.props.some((o) => o.kind === "glass" && o.broken));
  Object.assign(p, { f: 8, x: 0, z: -166, cd: 0, inventory: [{ k: 5, n: 6 }] });
  play(s, { fire: true, pitch: 0.34 });
  assert(s.props.some((o) => o.kind === "drum" && o.tiny));
  Object.assign(p, {
    f: 3,
    x: 1,
    z: -56.7,
    cd: 0,
    inventory: [{ k: 1, n: 6 }],
  });
  play(s, { fire: true, a: Math.PI / 2 });
  assert(s.props.some((o) => o.kind === "fuse" && o.broken));
  const copy = JSON.parse(JSON.stringify(s));
  wait(copy, 430);
  assert(!copy.props.some((o) => o.tiny));
  assert(copy.props.some((o) => o.kind === "fuse" && o.broken));
}
{
  const s = world(0, "solo");
  const serpent = s.bots.find((b) => b.type === 3 && b.f === 2);
  s.bots = [serpent];
  for (let i = 0; i < 2000; i++) {
    step(s, {}, 0.04);
    assert(ray(s, serpent, 1, 1, 1, 0.775) > 0);
  }
  assert(
    s.events.filter((e) => e.kind === "lift" && e.id === serpent.id).length >=
      8,
  );
}
console.log("Veille 3.0 OK");
// Sweep both ends of all links, even the hidden ones. No furniture on landings.
{
  const s = world(0, "solo");
  for (const [x, z, f, g, end] of sim.exports.exits) {
    for (const p of [
      { x, f, z },
      { x, f: g, z: end ?? z },
    ]) {
      assert(ray(s, p, 1, 1, 1, 0.31) > 0, JSON.stringify(p));
    }
  }
  // Reach every underground landing from every other one on that floor.
  s.lifted.fill(1);
  for (let f = 1; f <= 9; f++) {
    const pads = sim.exports.exits
      .filter((e) => e[2] === f || e[3] === f)
      .map(([x, z, a, b, end]) => [x, b === f ? (end ?? z) : z]);
    const queue = [pads[0]],
      known = new Set([String(pads[0])]);
    for (const [x, z] of queue)
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const q = [x + dx, z + dz];
        if (known.has(String(q))) continue;
        if (ray(s, { x, z, f }, dx, dz, 1, 0.31) === 1) {
          queue.push(q);
          known.add(String(q));
        }
        assert(queue.length < 1000);
      }
    for (const pad of pads)
      assert(known.has(String(pad)), f + " inaccessible " + pad);
  }
}

// Village guard hearing, beams, cover and suspicion.
function patrol31() {
  const s = world(0, "solo"),
    p = join(s, "a"),
    b = s.bots.find((b) => b.type === "guard");
  s.bots = [b];
  Object.assign(b, { x: 0, z: -17, a: Math.PI, wait: 2 });
  Object.assign(p, { x: 6, z: -17, shield: 0 });
  return { s, p, b };
}
{
  const { s, p, b } = patrol31();
  play(s, { a: 0, fire: true });
  assert.equal(b.cue, "shot");
  wait(s, 54);
  assert.equal(b.x, 0);
  assert.equal(b.z, -17);
  assert(Math.abs(b.a - Math.PI / 2) < 0.01);
}
{
  const { s, p, b } = patrol31();
  p.inventory = [{ k: 0, n: 10 }];
  play(s, { a: 0, fire: true });
  assert(!b.cue);
  p.x = 1.6;
  p.cd = 0;
  play(s, { a: 0, fire: true });
  assert.equal(b.cue, "shot");
}
{
  const { s, p, b } = patrol31();
  // The barricade hides the player, but the beam hits the next wall.
  Object.assign(p, { x: -2.4, z: -17 });
  Object.assign(b, { x: -4, z: -23, a: 2.2 });
  assert(ray(s, b, 1.6, 6, 1) < 1);
  const a = Math.atan2(4.4, 7);
  play(s, { lamp: true, a, pitch: 0.18 });
  assert(p.lightSpot);
  assert.equal(b.cue, "light");
  assert(!b.alert && !b.attention.a);
  assert(b.a < 2.2);
}
{
  const { s, p, b } = patrol31();
  b.a = Math.PI / 2;
  for (let i = 0; i < 24; i++) play(s, { low: true });
  assert(b.attention.a > 0 && !b.alert);
  const fraction = b.attention.a;
  Object.assign(p, { x: -4, z: -20.9 });
  wait(s, 18);
  assert(!b.attention.a);
  Object.assign(p, { x: 6, z: -17 });
  b.a = Math.PI / 2;
  b.wait = 4;
  for (let i = 0; i < 24; i++) play(s, { lamp: true });
  assert(b.alert && b.attention.a > fraction);
}
for (let level = 0; level < 3; level++) {
  const s = world(level, "coop"),
    p = join(s, "a"),
    q = join(s, "b");
  const targets = s.bots.filter((b) => b.type === "vip");
  assert.equal(targets.length, 4);
  assert.equal(targets.filter((b) => b.f === 0).length, 3);
  s.bots = targets;
  for (const [i, b] of targets.entries()) {
    Object.assign(p, { x: b.x, z: b.z + 1, f: b.f, a: 0, cd: 0 });
    play(s, { fire: true, a: 0 });
    assert(!b.hp);
    assert(!s.taken);
    const item = s.items.find((v) => v.owner === b.id);
    assert(item?.kind === "fragment");
    play(s, { key: "take" + item.uid });
    assert.equal(s.fragments.length, i + 1);
    assert.equal(!!s.taken, i === 3);
  }
  Object.assign(p, { x: 0, z: -32, f: 0 });
  wait(s, 1);
  assert(!s.winner);
  Object.assign(q, { x: 0, z: -35 });
  wait(s, 1);
  assert.equal(s.winner, "coop");
}
console.log("Village OK");
for (const level of [0, 1, 2]) {
  const s = world(level, "solo", 2),
    p = join(s, "a");
  // Both flanks, every occupied room, the stair and the annexe can be reached.
  s.doors.fill(1);
  const queue = [[0, 12]],
    visited = new Set(["0,12"]);
  for (const [x, z] of queue)
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const q = [x + dx, z + dz];
      if (visited.has(String(q))) continue;
      if (ray(s, { x, z, f: 0 }, dx, dz, 1, 0.31) === 1) {
        visited.add(String(q));
        queue.push(q);
      }
      assert(queue.length < 7300);
    }
  for (const side of [-1, 1])
    for (const z of [5, -12, -30])
      assert(visited.has([25 * side, z].join(",")));
  assert(visited.has("0,-36") && visited.has("0,-9"));
  for (const name of ["0,-60", "-26,-54", "26,-63", "0,-76"])
    assert(visited.has(name), name);
  // Unlit, crouched approach to the alleys from the spawn point.
  for (let i = 0; i < 220; i++) play(s, { x: -1, z: 0, low: true });
  assert(p.x < -13);
  assert(!s.events.some((e) => e.kind === "shot" && !e.f));
}
{
  const { s, b, p } = patrol31();
  const q = join(s, "other");
  Object.assign(q, { x: 0, z: -12, shield: 0 });
  for (let i = 0; i < 18; i++) step(s, { other: { lamp: true } }, 0.04);
  assert(b.attention.other > 0);
  assert(!b.attention.a);
}
console.log("Accès, discrétion et suivi individuel OK");

// A sentry can't see through its own deck, even at point blank range.
for (const level of [0, 1, 2])
  for (const side of [-1, 1]) {
    const s = world(level, "coop"),
      p = join(s, "a");
    const b = s.bots.find((n) => n.type === "tower" && Math.sign(n.x) === side);
    s.bots = [b];
    const watch = (delta, low = false) => {
      Object.assign(p, { x: b.x, z: b.z + delta, shield: 0 });
      for (let i = 0; i < 45; i++) {
        b.a = delta < 0 ? 0 : Math.PI;
        play(s, { low, lamp: true, pitch: 0.94, a: b.a });
      }
    };
    watch(0.5);
    watch(-4);
    watch(2.2);
    watch(2.7, true);
    assert.equal(p.hp, 5);
    assert(
      !b.alert && !b.attention.a && !s.events.some((e) => e.kind === "shot"),
    );
    assert(ray(s, b, 0, -4, 1) === 1); // the old planar check missed the rear wall
    watch(4);
    assert(b.alert && s.events.some((e) => e.kind === "shot"));
    s.events = [];
    watch(0.5);
    assert(
      !b.alert && !b.attention.a && !s.events.some((e) => e.kind === "shot"),
    );
    assert(
      ray(s, { x: b.x, z: b.z + 1, f: 0 }, 0, -1, 2, 0, false, {
        eye: 1.6,
        slope: 2,
      }) < 1,
    );
    assert(
      ray(s, { x: b.x, z: b.z - 4, f: 0 }, 0, 1, 4, 0, false, {
        eye: 1.6,
        slope: 0.73,
      }) < 4,
    );
  }
console.log("Tours OK");
{
  const s = world(0, "solo"),
    p = join(s, "a"),
    b = s.bots.find((n) => n.type === "tower");
  s.bots = [b];
  Object.assign(p, { x: b.x, z: b.z + 0.6 });
  b.a = Math.PI;
  play(s, { a: Math.PI, lamp: true, pitch: 0.36 });
  assert(p.lightSpot.z > b.z + 4);
  assert(!b.cue && !b.attention.a);
  play(s, { fire: true, pitch: 0, a: Math.PI });
  assert.equal(b.cue, "shot");
  wait(s, 35);
  assert(!b.alert && !s.events.some((e) => e.kind === "shot" && e.id === b.id));
}
{
  const { s, p, b } = patrol31();
  s.nextTune = { 0: 0 };
  wait(s, 1);
  assert(b.song && /^(hum|whistle)/.test(b.song.cue));
  play(s, { fire: true });
  assert(!b.song);
  const mate = { ...b, id: "mate", x: b.x + 2, attention: {} };
  s.bots.push(mate);
  wait(s, 150);
  Object.assign(b, { x: 0, z: -17, a: Math.PI, noise: null, wait: 2 });
  Object.assign(mate, { x: 1, z: -17, a: Math.PI, noise: null, wait: 2 });
  s.nextTune[0] = 0;
  wait(s, 1);
  assert(!mate.song && !b.song);
}

// Silent takedowns require a clear approach from behind.
for (const [heading, range, success] of [
  [Math.PI, 1.3, true],
  [0, 1.3, false],
  [Math.PI, 2, false],
]) {
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 0, z: b.z - range, inventory: [{ k: 7, n: 1 }] });
  b.a = heading;
  play(s, { a: Math.PI, fire: true });
  assert.equal(!b.hp, success);
  assert.equal(p.inventory[0].n, 1);
  assert(
    !s.events.some(
      (e) =>
        ["cry", "fall", "hit"].includes(e.kind) ||
        (e.kind === "shot" && e.id === p.id),
    ),
  );
  if (success) assert(s.items.some((i) => i.kind === "armor" && i.z === b.z));
}
{
  const { s, p, b } = patrol31();
  p.inventory = [{ k: 0, n: 10 }];
  play(s, { a: -Math.PI / 2, pitch: 0.07, fire: true });
  assert(b.hp === 1 && b.low && b.alert);
  p.x = -6; // running to the opposite side must not redirect the burst
  wait(s, 60);
  assert(Math.abs(b.a - Math.PI / 2) < 0.01);
  assert.equal(b.x, 0);
  assert.equal(b.z, -17);
  const shots = s.events.filter((e) => e.kind === "shot" && e.id === b.id);
  assert(shots.length >= 3 && shots.length <= 8);
  assert.equal(b.weapon.n + b.clips * 8, 24 - shots.length);
  wait(s, 22);
  assert(!b.low && !b.panic);
}
for (let level = 0; level < 3; level++) {
  const s = world(level, "coop"),
    p = join(s, "a");
  const item = s.items.find((v) => v.gun?.k === 7);
  sim.exports.interact(s, p, "take" + item.uid);
  assert.equal(p.inventory[0].k, 7);
  const box = { uid: ++s.seq, kind: "ammo", x: p.x, z: p.z, f: 0 };
  s.items.push(box);
  sim.exports.interact(s, p, "take" + box.uid);
  assert.equal(p.mags.at(-1), 1);
  assert.equal(p.mags.length, 4);
  assert(Number.isFinite(sim.exports.kg(p)));
}
console.log("Veille 3.3 OK");

// Both displays share occlusion geometry but can be switched independently.
{
  const view = { exports: {} };
  const bundle = buildSync({
    entryPoints: ["awareness.js"],
    bundle: true,
    platform: "node",
    write: false,
  });
  new Function("module", bundle.outputFiles[0].text)(view);
  const fans = view.exports.vision(),
    { s, p, b } = patrol31();
  const parent = {
    add(mesh) {
      this.mesh = mesh;
      mesh.parent = this;
    },
  };
  let dots;
  const canvas = {
    arc() {
      dots++;
    },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    fill() {},
  };
  for (const map of [true, false]) {
    for (const mode of [0, 1, 2]) {
      for (const [i, tint] of ["#68dec6", "#ffbc49", "#ff573e"].entries()) {
        b.alert = i === 2;
        b.cue = i === 1 ? "shot" : undefined;
        fans.update(s, p, i, parent, mode, map);
        dots = 0;
        fans.draw(canvas, 1);
        assert.equal(dots, Number(map));
        if (map) assert.equal(canvas.fillStyle, tint);
        assert.equal(parent.mesh.visible, mode !== 2);
        if (mode === 1) assert(parent.mesh.material.isShaderMaterial);
        if (mode !== 2)
          assert.equal(parent.mesh.children[0].visible, mode === 0);
      }
    }
  }
  b.unlit = true;
  fans.update(s, p, 3, parent, 1, true);
  dots = 0;
  fans.draw(canvas, 1);
  assert(!parent.mesh.visible && dots === 1);
  fans.update(s, p, 3.5, parent, 0, true);
  assert(parent.mesh.visible);
  b.hp = 0;
  fans.update(s, p, 4, parent, 1, true);
  dots = 0;
  fans.draw(canvas, 1);
  assert.equal(dots, 0);
  assert(!parent.mesh.visible);
}
console.log("Veille 3.4 OK");
// The nave door blocks movement, sight and fire for both clients.
for (let level = 0; level < 3; level++) {
  const s = world(level, "coop"),
    p = join(s, "a"),
    q = join(s, "q");
  Object.assign(p, { x: 0, z: -45, shield: 0 });
  Object.assign(q, { x: 0, z: -47, shield: 0 });
  assert.equal(s.bots.filter((b) => b.den).length, 4);
  const pairs = s.bots.filter((b) => b.id.startsWith("abbey"));
  assert.equal(pairs.length, 4);
  assert(pairs.some((b) => b.weapon.k === 3 && b.armor >= 4));
  const key = context(s, p);
  assert(key.startsWith("door"));
  assert.equal(context(s, q), key);
  assert(ray(s, p, 0, -1, 2) < 1);
  play(s, { fire: true });
  assert.equal(q.hp, 5);
  sim.exports.interact(s, p, key);
  assert.equal(ray(s, p, 0, -1, 2), 2);
  p.cd = 0;
  play(s, { fire: true, pitch: 0.18 });
  assert.equal(q.hp, 3);
  q.z = -46;
  sim.exports.interact(s, p, key);
  assert.equal(ray(s, p, 0, -1, 2), 2);
  q.z = -47;
  sim.exports.interact(s, q, key);
  assert(ray(s, p, 0, -1, 2) < 1);
  wait(s, 80);
  assert(s.bots.find((b) => b.id === "sexton").x > -16);
  for (const side of [-1, 1]) {
    const [a, b] = pairs.filter((b) => Math.sign(b.x) === side);
    assert(Math.hypot(a.x - b.x, a.z - b.z) < 2);
  }
}
{
  const s = world(0, "solo"),
    p = join(s, "a"),
    b = s.bots.find((b) => b.f === 0 && b.type === "vip");
  s.bots = [b];
  Object.assign(b, { x: 0, z: -47, a: Math.PI, wait: 2 });
  Object.assign(p, { x: 0, z: -45 });
  wait(s, 1);
  assert(!b.fleeing);
  sim.exports.interact(s, p, context(s, p));
  wait(s, 20);
  assert(b.fleeing && b.z < -49);
  assert.equal(s.events.filter((e) => e.kind === "help").length, 1);
}
{
  const s = world(0, "solo"),
    p = join(s, "a"),
    b = s.bots.find((b) => b.loadout === 3 && !b.f);
  s.bots = [b];
  Object.assign(p, { x: b.x, z: b.z + 4, shield: 60 });
  b.attention = { a: 1 };
  b.a = Math.PI;
  wait(s, 20);
  assert.equal(b.weapon.n, 31);
  p.inventory = [{ k: 2, n: 1 }];
  p.mags = [2];
  play(s, { fire: true, pitch: 0.12 });
  assert(p.reload > 2);
  assert(b.armor === 0 && b.hp === 5);
  wait(s, 54);
  assert.equal(p.inventory[0].n, 5);
  assert(!p.mags.length);
}
{
  const { s, b } = patrol31();
  b.wait = 10;
  b.a = 0;
  s.players.a.x = -6;
  s.bots.push({
    ...b,
    id: "distant",
    x: 26,
    z: -54,
    noise: { until: 10, x: 26, z: -54, reason: "shot" },
  });
  for (let i = 0; i < 165 && !b.song; i++) wait(s, 1);
  assert(b.song);
}
console.log("Veille 3.5 OK");

// A close approach from behind must not make the guard turn instantly.
for (const range of [0.56, 1.88]) {
  const { s, p, b } = patrol31();
  Object.assign(b, { type: "elite", armor: 5, hp: 5 });
  Object.assign(p, {
    x: 0,
    z: b.z - range,
    a: Math.PI,
    inventory: [{ k: 7, n: 1 }],
  });
  play(s, { a: Math.PI, low: true });
  assert(!b.alert);
  assert.equal(sim.exports.knifeTarget(s, p, Math.PI + 1.05), b);
  play(s, { a: Math.PI + 1.05, fire: true });
  assert.equal(b.hp, 0);
  assert(
    !s.events.some((e) => ["hit", "cry", "shot", "fall"].includes(e.kind)),
  );
}
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 0, z: 0.35, a: Math.PI });
  Object.assign(b, { x: 0, z: 1.65, a: Math.PI });
  assert(!sim.exports.knifeTarget(s, p));
  s.doors[0] = 1;
  assert.equal(sim.exports.knifeTarget(s, p), b);
}
for (const k of [0, 1]) {
  const { s, p } = patrol31();
  s.bots = [];
  p.mags = [2, 1 - k];
  p.inventory = [
    { k, n: 1 },
    { k: 1 - k, n: 4 },
  ];
  for (const gun of [0, 1]) assert.equal(sim.exports.reserve(p, gun), 8);
  play(s, { fire: true, a: 0 });
  wait(s, 40);
  assert.equal(p.inventory[0].n, 8);
  assert.equal(p.inventory[1].n, 4);
  assert.deepEqual(p.mags, [2]);
  for (const gun of [0, 1]) assert.equal(sim.exports.reserve(p, gun), 0);
}
console.log("Veille 3.7 OK");

// A closed door hides a casualty. Reports propagate locally, once per body.
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 7, z: -17 });
  Object.assign(b, { x: 0, z: 0.35, a: Math.PI });
  const body = { id: "casualty", x: 0, z: 1.75, hp: 0, type: "guard", f: 0 };
  const mate = { ...b, x: 3, z: -2, id: "mate", a: 0 };
  const far = { ...b, x: 0, z: -17, id: "far", a: 0 };
  s.bots.push(body, mate, far);
  // Hold the door shut by staying beyond the automatic patrol reach.
  b.z = -0.6;
  wait(s, 2);
  assert(!body.reported);
  s.doors[0] = 1;
  wait(s, 7);
  assert(body.reported);
  assert.equal(mate.cue, "body");
  assert(!far.cue);
  assert.equal(mate.noise.x, body.x);
  assert(!mate.aimingAt);
  wait(s, 60);
  assert.equal(s.events.filter((e) => e.kind === "report").length, 1);
}
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 0, z: -15 });
  Object.assign(b, { x: 2, z: -20, a: 0 });
  play(s, { a: 0, key: "lure" });
  assert(!b.cue);
  play(s, { a: 0, key: "lure" });
  assert.equal(s.casings.length, 1);
  wait(s, 16);
  const sound = s.events.find((e) => e.kind === "clink");
  assert(sound && sound.z < -23);
  assert.equal(b.cue, "lure");
  assert.equal(b.noise.z, sound.z);
  assert(!b.aimingAt);
  assert.equal(p.inventory[0].n, 8);
}
{
  const { s, p } = patrol31();
  s.bots = [];
  Object.assign(p, { x: 0, z: -1 });
  play(s, { key: "lure", a: Math.PI });
  wait(s, 18);
  assert(s.events.find((e) => e.kind === "clink").z < 1);
}
console.log("Veille 3.8 OK");

// A single, alerted patrol, facing an exposed player at three metres.
function duel41(difficulty, mode = "solo") {
  const s = world(0, mode, difficulty);
  const p = join(s, "a");
  const b = s.bots.find((bot) => bot.type === "guard" && bot.weapon.k === 1);
  s.bots = [b];
  Object.assign(b, { x: 0, z: -17, a: Math.PI / 2, attention: { a: 1 } });
  Object.assign(p, { x: 3, z: -17, shield: 0, armor: 0 });
  return { s, p, b };
}
{
  const random = Math.random;
  try {
    Math.random = () => 0.45;
    for (const [level, hp] of [
      [0, 5],
      [1, 3],
      [2, 0],
    ]) {
      const { s, p } = duel41(level);
      wait(s, 22);
      assert.equal(p.hp, hp);
    }
    Math.random = () => 0.8;
    for (const mode of ["solo", "coop", "combat"]) {
      const { s, p } = duel41(2, mode);
      wait(s, 20);
      assert.equal(p.hp, 1);
      wait(s, 1);
      assert.equal(p.hp, 0);
    }
    const { s, p, b } = duel41(2);
    p.armor = 5;
    wait(s, 21);
    assert.equal(p.armor, 0);
    assert.equal(p.hp, 5);
    // Move behind the villa's solid north wall after five hits.
    Object.assign(p, { x: 0, z: -10 });
    const rounds = b.weapon.n;
    wait(s, 15);
    assert.equal(b.weapon.n, rounds);
    assert.equal(p.hp, 5);
    const far = duel41(2);
    far.p.x = 8;
    wait(far.s, 21);
    assert.equal(far.p.hp, 5);
    assert(far.b.weapon.n < 8 && far.b.weapon.n > rounds);
  } finally {
    Math.random = random;
  }
}
console.log("Cadence, précision, armure et couvert OK");

// Shot height at the target, accounting for distance and the shooter eye.
function aim41(type, height, overrides = {}, gun = 1) {
  const s = world(0, "coop"),
    p = join(s, "a");
  const t =
    type === "player" ? join(s, "b") : s.bots.find((b) => b.type === type);
  s.bots = t.inventory ? [] : [t];
  Object.assign(p, { x: 0, z: -13, inventory: [{ k: gun, n: 5 }] });
  Object.assign(t, {
    x: 0,
    z: -17,
    f: 0,
    a: Math.PI,
    shield: 0,
    armor: 0,
    hp: 5,
    resting: false,
    chasing: true,
    ...overrides,
  });
  play(s, {
    fire: true,
    held: gun === 6,
    pitch: Math.atan((1.6 - height) / 4),
  });
  const hit = s.events.find((e) => e.kind === "hit" && e.id === t.id);
  return [hit?.zone, t.hp];
}
for (const k of [0, 1, 2, 3, 6])
  assert.deepEqual(aim41("player", 1.68, { armor: 5 }, k), ["head", 0]);
assert.deepEqual(aim41("vip", 1.68), ["head", 0]);
assert.deepEqual(aim41("player", 1.68, { low: true }), [undefined, 5]);
assert.deepEqual(aim41("player", 1.12, { low: true }), ["head", 0]);
assert.deepEqual(aim41("player", 0.33, { tiny: 6 }), ["head", 0]);
assert.deepEqual(aim41("player", 1.19), ["body", 3]);
assert.deepEqual(aim41("player", 0.45), ["limb", 4]);
assert.deepEqual(aim41("guard", 1.66), ["helmet", 2]);
assert.deepEqual(aim41("guard", 1.24, { low: true }), ["helmet", 2]);
for (const [type, h] of [
  [0, 1.49],
  [1, 0.8],
  [2, 2],
  [3, 2.6],
])
  assert.deepEqual(aim41(type, h), ["head", 1]);
assert.deepEqual(aim41(1, 1.6), [undefined, 5]);
assert.deepEqual(aim41(3, 0.4), ["limb", 4]);
console.log("Impacts localisés OK");

// 4.2 — fresh worlds, checkpoints, all actors and pickups.
for (const level of [0, 1, 2]) {
  let count = 0;
  for (const difficulty of [0, 1, 2]) {
    const s = world(level, "solo", difficulty);
    const armed = s.bots.filter((b) => b.weapon).length;
    assert(armed > count);
    count = armed;
    const targets = s.bots.filter((b) => b.type === "vip");
    for (const v of targets) {
      const squad = s.bots.filter((b) => b.escort === v.id);
      assert.equal(squad.length, 4);
      assert(squad.every((g) => g.armor >= 5 && g.hp >= 5 && g.f === v.f));
      assert.deepEqual(squad.map((b) => b.weapon.k).sort(), [2, 2, 3, 3]);
    }
    assert.equal(s.bots.filter((b) => b.handler).length, [1, 4, 6][difficulty]);
    assert.equal(new Set(s.bots.map((b) => b.id)).size, s.bots.length);
    for (const b of [...s.bots, ...s.items])
      assert(ray(s, b, 1, 1, 1, 0.31) > 0, b.id || b.uid);
    const ammo = s.items.slice(-16);
    assert(ammo.every((v) => v.kind === "ammo" && !v.f));
    for (const b of s.bots.filter((b) => b.handler)) {
      const g = s.bots.find((g) => g.id === b.handler);
      assert(g.weapon && Math.hypot(g.x - b.x, g.z - b.z) < 1.5);
    }
    const size = s.bots.length,
      items = s.items.length;
    sim.exports.addVillage(s);
    assert.equal(size, s.bots.length);
    assert.equal(items, s.items.length);
  }
  const s = world(level, "solo", 2),
    p = join(s, "a");
  const distant = s.bots.find((b) => b.type === "vip" && b.f === 4);
  const start = distant.x;
  let countUpdates = 0;
  for (let i = 0; i < 100; i++) {
    step(s, {}, 0.04);
    countUpdates += s.bots.filter((b) => b.lastThink === s.t).length;
  }
  assert(countUpdates < 50 * s.bots.length);
  assert(Math.abs(start - distant.x) > 1);
  console.log(
    "Zone",
    level,
    "PNJ par pas",
    countUpdates / 100,
    "sur",
    s.bots.length,
  );
}
{
  const s = world(0, "solo", 2),
    p = join(s, "a");
  const b = s.bots.find((b) => b.handler),
    g = s.bots.find((g) => g.id === b.handler);
  s.bots = [g, b];
  Object.assign(p, { x: 35, z: -11 });
  Object.assign(b, { x: 35, z: 6, a: 0 });
  Object.assign(g, { x: 34, z: 6, a: Math.PI });
  wait(s, 1);
  assert(b.alert && !g.alert);
  assert.equal(g.noise.reason, "bark");
  assert.equal(g.noise.source, b.id);
  assert.equal(g.noise.z, 6);
  wait(s, 89);
  assert(
    s.events.filter((e) => e.kind === "bark" && e.bark >= 0 && e.bark <= 5)
      .length >= 3,
  );
  assert(g.x > 34.3);
  assert(!s.events.some((e) => e.kind === "shot"));
}
{
  const s = world(0, "solo", 2),
    p = join(s, "a");
  const b = s.bots.find((b) => b.handler),
    g = s.bots.find((g) => g.id === b.handler);
  s.bots = [g, b];
  // A stone cottage wall shields the guard. The sound carries through it.
  Object.assign(p, { x: 35, z: 5 });
  Object.assign(b, { x: 32, z: 5, a: Math.PI / 2 });
  Object.assign(g, { x: 28, z: 5, a: Math.PI / 2 });
  assert(ray(s, g, 7, 0, 1) < 1);
  wait(s, 1);
  assert.equal(g.noise.reason, "bark");
  assert.equal(g.noise.x, 32);
  assert(!g.alert && !g.aimingAt);
}
{
  const tracker = { exports: {} };
  new Function(
    "module",
    buildSync({
      entryPoints: ["tracker.js"],
      bundle: true,
      platform: "node",
      write: false,
    }).outputFiles[0].text,
  )(tracker);
  const { signals, relative } = tracker.exports;
  const s = world(0, "coop", 1),
    p = join(s, "a"),
    q = join(s, "b");
  const targets = s.bots.filter((b) => b.type === "vip");
  const b = targets[0];
  s.bots = targets;
  assert.equal(signals(s).length, 4);
  Object.assign(p, { x: b.x, z: b.z + 1, f: b.f, a: 0, cd: 0 });
  play(s, { fire: true, a: 0 });
  assert.equal(signals(s).length, 4);
  const chip = s.items.find((v) => v.kind === "fragment"),
    unit = s.items.find((v) => v.gun?.k === sim.exports.scanner);
  assert(chip && unit);
  Object.assign(q, { x: chip.x, z: chip.z, f: chip.f });
  const action = "take" + chip.uid;
  step(s, { a: { key: action }, b: { key: action } }, 0.04);
  assert.deepEqual(s.fragments, [b.id]);
  assert.equal(signals(s).length, 3);
  sim.exports.interact(s, p, "take" + unit.uid);
  assert.equal(p.inventory[0].k, sim.exports.scanner);
  assert(Number.isFinite(sim.exports.kg(p)));
  const shots = s.events.filter((e) => e.kind === "shot").length;
  for (let i = 0; i < 40; i++) play(s, { fire: true, held: true });
  assert.equal(s.events.filter((e) => e.kind === "shot").length, shots);
  sim.exports.interact(s, p, "drop");
  assert(s.items.some((v) => v.gun?.k === sim.exports.scanner));
  const origin = { x: 0, z: 0, f: 2 };
  assert.deepEqual(relative({ x: 1, z: -2, f: 0 }, origin, 0), {
    x: 1,
    y: -2,
    vertical: -1,
  });
  const below = relative({ x: 3, z: 0, f: 4 }, origin, Math.PI / 2);
  assert(Math.abs(below.x) < 1e-6 && below.y === -3 && below.vertical === 1);
  assert.equal(relative(origin, origin, 0).vertical, 0);
}
console.log("Escortes, aboiements, fragments et radar OK");
// A witness coordinates the search. The partner watches a doorway, then
// returns to patrol. A second team does not learn where the player is.
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 7, z: -17 });
  Object.assign(b, { x: 0, z: -0.6, a: Math.PI });
  const body = { id: "casualty", x: 0, z: 1.75, hp: 0, type: "guard", f: 0 };
  const mate = { ...b, x: 3, z: -2, id: "mate", a: 0 };
  s.bots.push(mate, body);
  s.doors[0] = 1;
  wait(s, 1);
  assert(mate.plan.door && !b.plan.door);
  wait(s, 105);
  const lines = s.events.filter((e) => e.kind === "speech");
  assert.equal(lines.length, 2);
  assert(lines[0].line.startsWith("split") && lines[0].id === b.id);
  assert(lines[1].line.startsWith("door") && lines[1].id === mate.id);
  assert(b.z > 2 && mate.z < 1);
  const x = mate.x,
    z = mate.z;
  s.doors[0] = 0;
  wait(s, 100);
  assert.equal(mate.x, x);
  assert.equal(mate.z, z);
  assert(!s.doors[0] && !mate.song);
  wait(s, 260);
  assert(!mate.plan);
}
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 7, z: -17 });
  Object.assign(b, { x: 0, z: -0.6, a: Math.PI });
  const mate = { ...b, x: 3, z: -2, id: "mate", a: 0 };
  s.bots.push(mate, { id: "body", x: 0, z: 1.75, hp: 0, type: "vip", f: 0 });
  s.doors[0] = 1;
  wait(s, 1);
  mate.hp = 0;
  wait(s, 120);
  const lines = s.events.filter((e) => e.kind === "speech");
  assert(lines[0].line.startsWith("vip"));
  assert(!lines.some((e) => e.id === mate.id));
}
// Only a visible, full-sized serpent can rout an isolated guard.
for (const situation of ["alone", "pair", "wall", "tiny"]) {
  const s = world(0, "solo"),
    p = join(s, "a"),
    g = s.bots.find((b) => b.f === 5 && b.type === "elite"),
    snake = s.bots.find((b) => b.f === 5 && b.type === 3);
  s.bots = [g, snake];
  Object.assign(p, { x: 6, z: -90, f: 5 });
  const x = situation === "wall" ? 0 : 1.65;
  Object.assign(g, { x, z: -96, a: Math.PI, alert: true, aimingAt: "a" });
  Object.assign(snake, { x, z: -93.7, a: 0 });
  if (situation === "tiny") snake.tiny = 8;
  if (situation === "pair") s.bots.push({ ...g, x: 0.55, id: "ally" });
  wait(s, 3);
  assert.equal(!!g.fear, situation === "alone");
  if (g.fear) {
    assert(!g.aimingAt && !g.alert && g.fleeing);
    assert(Math.hypot(g.x - x, g.z + 96) > 0.3);
    assert(!s.events.some((e) => e.kind === "shot" && e.id === g.id));
    assert(
      s.events.some((e) => e.kind === "speech" && e.line.startsWith("fear")),
    );
  }
}
// After losing sight, a predator waits under cover then checks the old
// sighting, not the current coordinates of the player.
{
  const s = world(0, "solo"),
    p = join(s, "a"),
    b = s.bots.find((b) => b.type === 2);
  s.bots = [b];
  Object.assign(b, { x: 0, z: -10, f: 1, a: Math.PI });
  Object.assign(p, { x: 0, z: -9, f: 1 });
  wait(s, 1);
  p.x = 6;
  p.z = -16;
  wait(s, 156);
  assert(b.lair && b.resting);
  assert(b.lair.until > 75 && b.lair.until < 121);
  s.t = b.lair.until;
  wait(s, 1);
  assert.equal(b.noise.reason, "return");
  assert.equal(b.noise.x, 0);
  assert.equal(b.noise.z, -9);
}
// A dog follows a short track without having a direct view of the player.
{
  const s = world(0, "solo"),
    p = join(s, "a"),
    dog = s.bots.find((b) => b.handler);
  s.bots = [dog];
  Object.assign(dog, { x: 0, z: 2.4, a: 0 });
  Object.assign(p, { x: 0, z: 1.75 });
  wait(s, 1);
  assert(dog.scent);
  Object.assign(p, { x: 0, z: 1.3 });
  wait(s, 1);
  p.z = -0.4;
  wait(s, 3);
  assert(!dog.alert);
  assert(dog.noise.z > 1 && dog.noise.reason === "scent");
  wait(s, 180);
  assert(!dog.scent);
  assert(dog.z > 1 && !s.doors[0]);
}
{
  const cues = require("./sound/squad.json"),
    lines = require("./sound/dialogue.json");
  for (const [key, options] of Object.entries(lines)) {
    for (const [i, line] of options.entries()) {
      assert(!/calme|rien à signaler/i.test(line));
      for (const v of ["bruno", "marc"]) assert(cues[v + key + i][1] > 0.2);
    }
  }
}
console.log("Recherches, dialogues, panique, traque et embuscades OK");
// Protection teams use only heard/reported contacts. Verify physical travel,
// not just the destination field, including distant simulation and saves.
function detail(level = 0, difficulty = 1, index = 1) {
  const s = world(level, "coop", difficulty),
    p = join(s, "a");
  const v = s.bots.filter((b) => b.type === "vip")[index];
  const team = s.bots.filter((b) => b.escort === v.id);
  s.bots = [v, ...team];
  Object.assign(p, { x: v.x + 1, z: v.z, f: v.f, shield: 100 });
  return { s, p, v, team };
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const speech = (s, line) =>
  s.events.some((e) => e.kind === "speech" && e.line.startsWith(line));
for (let level = 0; level < 3; level++)
  for (let index = 0; index < 4; index++) {
    const { s, p, v, team } = detail(level, (level + index) % 3, index);
    const start = { ...v };
    wait(s, 1);
    assert.equal(v.protection.phase, "down");
    assert(speech(s, "down"));
    assert.deepEqual(team.map((b) => b.duty.role).sort(), [
      "cover",
      "flank",
      "guide",
      "screen",
    ]);
    Object.assign(p, { x: 0, z: 10, f: 0 });
    const flank = team.find((b) => b.duty.role === "flank");
    const home = v.protection.home;
    let exterior = false;
    for (let n = 0; n < 600; n++) {
      const prev = { ...v };
      wait(s, 1);
      assert(gap(prev, v) < 0.15);
      assert(s.bots.every((b) => ray(s, b, 1, 1, 0.001, 0.31) > 0));
      if (n === 18) assert.equal(v.duck, 1);
      if (n === 100) {
        assert(v.fleeing && !v.duck);
        if (!level && !index) {
          const copy = JSON.parse(JSON.stringify(s));
          wait(copy, 480);
          assert.equal(copy.bots[0].protection.phase, "hold");
        }
      }
      if (
        home &&
        Math.abs(flank.x - home.x) > 6.2 &&
        Math.abs(flank.z - home.z) > 5.2
      )
        exterior = true;
    }
    assert.equal(v.protection.phase, "hold");
    assert.equal(v.duck, 1);
    assert.equal(v.f, start.f);
    assert(v.hp && gap(v, start) > 8 && gap(v, v.protection.goal) < 0.12);
    assert(speech(s, "escort") && speech(s, "hold") && !speech(s, "reroute"));
    if (home) {
      assert(exterior && speech(s, "flank"), v.id);
      assert(v.protection.entry.done && !s.doors[v.protection.entry.i]);
    }
  }
{
  const { s, p, v, team } = detail();
  Object.assign(p, { x: v.x, z: v.z - 3 });
  const other = join(s, "b");
  Object.assign(other, { x: v.x, z: v.z + 1, f: v.f, shield: 40 });
  wait(s, 1);
  assert(v.protection.cross);
  Object.assign(other, { x: 0, z: 10 });
  Object.assign(p, { x: 0, z: 10 });
  wait(s, 43);
  assert(speech(s, "crossfire"));
  const screen = team.find((g) => g.duty.role === "screen");
  screen.hp = 0;
  wait(s, 1);
  assert(team.some((g) => g.hp && g.duty.role === "screen"));
  wait(s, 55);
  assert(!v.protection.cross);
  assert(v.protection.threats.every((p) => p.x !== 0));
  v.hp = 0;
  wait(s, 1);
  assert(team.every((g) => !g.hp || !g.duty));
}
{
  const { s, p, v, team } = detail();
  Object.assign(p, { x: v.x, z: v.z - 3 });
  wait(s, 1);
  const [before] = v.protection.route;
  Object.assign(p, { x: 0, z: 10 });
  wait(s, 66);
  team[0].contact = { x: before.x, z: before.z + 0.5, f: 0, at: s.t, id: "b" };
  wait(s, 4);
  assert(gap(before, v.protection.route[0]) > 1);
  wait(s, 12);
  assert(speech(s, "reroute"));
  wait(s, 510);
  assert.equal(v.protection.phase, "hold");
}
{
  const { s, p, v } = detail();
  Object.assign(p, { x: -24, z: -1.5, inventory: [{ k: 1, n: 5 }] });
  wait(s, 4);
  assert(!v.protection, "a closed door hid the player");
  play(s, { a: 0, fire: true });
  assert(v.protection, "audible shot behind door");
  assert(!s.events.some((e) => e.kind === "shot" && e.id !== p.id));
}
for (const k of [1, 2]) {
  const { s, p, v, team } = detail();
  Object.assign(p, { x: v.x, z: v.z - 3, inventory: [{ k, n: 5 }] });
  const g = team[0];
  Object.assign(g, { x: v.x, z: v.z - 1 });
  play(s, { a: Math.PI, fire: true });
  assert(v.hp && g.armor < 5, "a guard intercepts incoming fire");
}
{
  const { s, p, v } = detail();
  Object.assign(p, { x: v.x, z: v.z - 3, inventory: [{ k: 1, n: 5 }] });
  wait(s, 13);
  assert.equal(v.duck, 1);
  s.bots = [v];
  play(s, { a: Math.PI, fire: true });
  assert(v.hp, "a standing shot passes above the prone target");
  wait(s, 9);
  play(s, { a: Math.PI, fire: true, pitch: Math.atan((1.6 - 0.235) / 3) });
  assert(!v.hp);
  assert(s.items.some((i) => i.kind === "fragment" && gap(i, v) < 1));
}
console.log(
  "Protection, contournement, tirs croisés, relais, portes et cible au sol OK",
);

// A casing behind a shut door produces a search, not a free detection.
function pair46() {
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 7, z: -17 });
  Object.assign(b, {
    x: 0,
    z: -0.6,
    a: Math.PI,
    song: { start: 0, cue: "hum0" },
  });
  const mate = { ...b, x: 3, z: -2, id: "cover", a: 0 };
  s.bots.push(mate);
  s.casings = [{ x: 0, z: 1.75, dx: 0, dz: 1, d: 0, f: 0, at: 0 }];
  wait(s, 1);
  return { s, p, b, mate };
}
{
  const { s, p, b, mate } = pair46();
  assert(!b.song && !mate.song);
  assert(b.probe && mate.probe.post.door);
  assert(!b.unlit && speech(s, "listen"));
  const delay = b.probe.resume - b.probe.off;
  assert(delay >= 2 && delay <= 4);
  wait(s, 50);
  assert(b.listening && b.unlit && b.z === -0.6);
  assert(!s.doors[0] && speech(s, "answer"));
  const copy = JSON.parse(JSON.stringify(s));
  // Stop before the randomized listening delay can expire.
  const ticks = Math.floor((b.probe.resume - s.t) / 0.04) - 1;
  wait(copy, ticks);
  wait(s, ticks);
  assert.deepEqual(
    copy.bots.map((g) => [g.x, g.z, g.unlit]),
    s.bots.map((g) => [g.x, g.z, g.unlit]),
  );
  while (s.t < 7 && !s.events.some((e) => e.kind === "handle")) wait(s, 1);
  assert(s.events.some((e) => e.kind === "handle") && !s.doors[0]);
  wait(s, 12);
  assert(!s.doors[0]);
  wait(s, 10);
  assert(s.doors[0] && !b.unlit);
  wait(s, 220);
  assert(!b.probe && mate.probe && mate.unlit);
  assert(!b.aimingAt && !mate.aimingAt);
  wait(s, 260);
  assert(!mate.probe && !mate.unlit);
}
{
  const { s, p, b, mate } = pair46();
  mate.hp = 0;
  wait(s, 50);
  assert(!speech(s, "answer"));
  Object.assign(p, { x: 0, z: -1.35, shield: 10 });
  b.a = 0;
  wait(s, 1);
  assert(!b.unlit && !b.probe && b.aimingAt === p.id);
}
{
  const { s, p, b } = pair46();
  wait(s, 43);
  Object.assign(p, { x: 0, z: 2 });
  play(s, { a: Math.PI, fire: true });
  assert(!b.probe && !b.unlit && !b.alert && b.noise.reason === "shot");
  assert(!s.events.some((e) => e.kind === "shot" && e.id === b.id));
}
{
  const { s, p, b } = patrol31();
  Object.assign(b, { x: 0, z: -0.6, a: Math.PI });
  const body = { id: "lost", x: 0, z: 1.75, hp: 0, type: "guard", f: 0 };
  s.bots.push(body);
  wait(s, 1);
  assert(!s.incidents?.length);
  s.doors[0] = 1;
  wait(s, 8);
  assert(s.incidents.length === 1);
  const until = s.incidents[0].until;
  const other = {
    ...b,
    id: "patrol",
    x: 1,
    z: -2,
    plan: null,
    noise: null,
    attention: {},
    speakAt: 0,
    areaScan: 0,
  };
  s.bots = [other];
  s.t = until - 80;
  wait(s, 1);
  assert(other.wary && other.checkSite && speech(s, "missing"));
  s.t = until + 1;
  wait(s, 1);
  assert(!other.wary && !s.incidents.length);
}
{
  const { s, p, b } = patrol31();
  b.a = Math.PI / 2;
  wait(s, 10);
  assert(b.watch && !b.alert);
  const last = { x: p.x, z: p.z };
  Object.assign(p, { x: -5, z: -12 });
  wait(s, 2);
  assert(b.probe && b.probe.spot.x === last.x && b.probe.spot.z === last.z);
}
console.log(
  "Écoute, dialogue, embuscade, poignée, interruption, sauvegarde et mémoire locale OK",
);
// The same red rounds can be thrown, dropped, picked up and reloaded.
for (const k of [4, 9]) {
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { x: 35, z: 9, inventory: [{ k: 4, n: 3 }], mags: [4] });
  if (k === 9) play(s, { key: "hand" });
  play(s, { fire: true, pitch: k === 4 ? -0.44 : -0.52 });
  assert.equal(p.inventory[0].n, 2);
  assert.equal(s.shells.length, 1);
  assert(!s.events.some((e) => e.kind === "boom"));
  wait(s, 6);
  const saved = JSON.parse(JSON.stringify(s));
  assert(s.shells[0].y > 2);
  wait(saved, 50);
  wait(s, 50);
  assert.equal(s.shells.length, 0);
  const impacts = s.events.filter((e) => e.kind === "boom");
  assert.equal(impacts.length, 1);
  assert(Math.abs(9 - impacts[0].z - (k === 4 ? 30 : 8)) < 0.25);
  assert.deepEqual(saved.events.find((e) => e.kind === "boom").z, impacts[0].z);
  if (k === 9) {
    play(s, { key: "drop" });
    const item = s.items.find((v) => v.gun?.k === 9);
    assert.equal(item.gun.n, 2);
    play(s, { key: "take" + item.uid });
    play(s, { key: "swap" });
    p.inventory[0].n = 0;
    wait(s, 40);
    assert.deepEqual(p.inventory, [{ k: 4, n: 2 }]);
  }
}
{
  const s = world(0, "coop"),
    p = join(s, "a"),
    q = join(s, "b");
  s.bots = [];
  Object.assign(p, { x: 0, z: 2, inventory: [{ k: 4, n: 1 }] });
  Object.assign(q, { x: 0, z: 0, shield: 0 });
  play(s, { fire: true });
  wait(s, 5);
  assert.equal(p.hp, 0);
  assert.equal(q.hp, 5);
  assert(s.events.find((e) => e.kind === "boom").z > 1);
}
{
  const s = world(0, "solo"),
    p = join(s, "a");
  s.bots = [];
  Object.assign(p, { x: 0, z: -2, inventory: [{ k: 4, n: 1 }] });
  play(s, { fire: true, pitch: -0.72 });
  wait(s, 12);
  const e = s.events.find((e) => e.kind === "boom");
  assert(e.y > 3 && e.y < 3.23);
}
console.log("Grenades, vol, reprise, portée, plafond, porte et munitions OK");
// Shots start on the camera axis. The first physics tick already includes gravity.
for (const k of [4, 9])
  for (const pitch of [0, 0.28, -0.28]) {
    const s = world(0, "solo"),
      p = join(s, "a");
    s.bots = [];
    Object.assign(p, { x: 35, z: 9, inventory: [{ k, n: 3 }] });
    play(s, { a: 0.16, fire: true, pitch });
    const g = s.shells[0];
    assert(Math.abs(Math.atan2(g.vy + 9.81 * g.age, g.speed) + pitch) < 1e-6);
    assert(Math.abs(Math.atan2(g.dx, -g.dz) - 0.16) < 1e-6);
    if (!pitch) {
      wait(s, 18);
      const e = s.events.find((e) => e.kind === "boom");
      assert(Math.abs(9 - e.z - (k === 4 ? 10.4 : 4.65)) < 0.2);
    }
  }
function blast48(s, x, z) {
  s.shells = [
    {
      x,
      z,
      y: 0.01,
      f: 0,
      dx: 0,
      dz: -1,
      speed: 1,
      vy: -2,
      age: 1,
      owner: "a",
    },
  ];
  wait(s, 1);
}
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 0, z: 13 });
  Object.assign(b, { x: 34.1, z: -3, a: 0, song: { start: 0, cue: "hum0" } });
  const far = { ...b, x: 35, z: -33, id: "far", a: Math.PI };
  const back = { ...far, id: "back", a: 0 };
  const below = { ...b, id: "below", f: 1 };
  s.bots.push(far, back, below);
  blast48(s, 35, 8);
  assert(b.blastPlan && !b.song && !b.aimingAt);
  assert(far.blastPlan && !back.blastPlan && !below.blastPlan);
  wait(s, 47);
  assert(b.low && b.cue === "blast" && gap(b, b.blastPlan.post) < 0.3);
  assert(ray(s, b, 35 - b.x, 8 - b.z, 1) < 1, "wall between blast and sentry");
  assert(speech(s, "blast") && !s.events.some((e) => e.kind === "shot"));
  wait(s, 215);
  assert(b.blastPlan.checked && !b.aimingAt);
  assert(back.blastPlan && !below.blastPlan && !back.aimingAt);
  assert(speech(s, "south") && speech(s, "copy"));
  assert.equal(back.blastPlan.point.x, 35);
  wait(s, 510);
  assert(b.blastPlan);
  wait(s, 760);
  assert(!b.blastPlan && !b.low);
}
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 0, z: 4 });
  Object.assign(b, { x: 0, z: -0.6, a: Math.PI });
  blast48(s, 0, 2);
  wait(s, 55);
  assert(b.blastPlan && b.low && !b.aimingAt && !s.doors[0]);
  assert(!s.events.some((e) => e.kind === "shot"));
}
{
  const { s, p, b } = patrol31();
  Object.assign(p, { x: 0, z: 12 });
  Object.assign(b, { x: 35, z: 5, a: 0, hp: 6, armor: 0 });
  blast48(s, 35, 8);
  assert.equal(b.hp, 3);
  assert(!b.panic && !b.aimingAt && b.blastPlan);
  assert.equal(b.blastPlan.point.x, 35);
}
console.log("Visée, gravité, flash, son étouffé, abri et fin d'alerte OK");

{
  const s = world(0, "coop");
  const a = join(s, "a"),
    b = join(s, "b");
  const old = { hp: 0, clips: 0, x: 35, z: 5, f: 0 };
  s.bots = [old];
  delete s.cases;
  const items = [
    { kind: "gun", gun: { k: 1, n: 5 }, x: 35.54 },
    { kind: "armor", points: 2, x: 34.46 },
    { kind: "ammo", caliber: 1, z: 4.45 },
    { kind: "ammo", caliber: 1, z: 5.55 },
    { kind: "med", x: 35.1 },
  ];
  s.items = items.map((v) => ({ x: 35, z: 5, f: 0, uid: ++s.seq, ...v }));
  sim.exports.restoreCases(s);
  const caseId = s.items[0].caseId;
  assert(caseId && s.items.slice(0, 4).every((v) => v.caseId === caseId));
  assert(!s.items[4].caseId);
  for (const p of [a, b]) Object.assign(p, { x: 35, z: 6, f: 0 });
  const take = "take" + s.items[0].uid;
  sim.exports.interact(s, a, take);
  sim.exports.interact(s, b, take);
  assert.equal(a.inventory.length, 2);
  assert.equal(b.inventory.length, 1);
  const resumed = JSON.parse(JSON.stringify(s));
  sim.exports.interact(
    resumed,
    resumed.players.b,
    "take" + resumed.items[0].uid,
  );
  assert.equal(resumed.players.b.armor, 2);
  assert.equal(resumed.items.filter((v) => v.caseId === caseId).length, 2);
  console.log("Caisses, sauvegarde et partage du butin OK");
}

{
  const dogs = require("./sound/wildlife.json"),
    calls = require("./sound/abbey.json");
  for (const name of [
    "wolf_growl",
    "snarl",
    ...Array.from({ length: 6 }, (_, i) => "k9" + i),
  ])
    assert(dogs[name][1] > 0.3);
  assert(
    calls.helpA[1] > 2 &&
      calls.helpB[1] > 2 &&
      calls.helpA[0] !== calls.helpB[0],
  );
}
