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
  for (const [x, z, f] of [
    [0, -9, 1],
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
console.log("Simulation OK");
