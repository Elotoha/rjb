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
    s.bots.filter((b) => typeof b.type === "number").every((b) => b.f > 0),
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
  assert.equal(s.winner, "dead");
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
  for (const kind of ["charge", "bite", "hit"])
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
    for (const [x, z, a, f] of sim.exports.exits) {
      if (b.f === a || b.f === f)
        assert(
          Math.hypot(b.x - x, b.z - (a === 1 && b.f === 2 ? -26 : z)) >= 4,
        );
    }
  }
  const start = vip.x;
  wait(s, 75);
  assert(vip.f === 2 && vip.z < -36 && vip.x > start + 1);
}
console.log("Simulation OK");
