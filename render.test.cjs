const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const T = require("three");
const rendering = { exports: {} };
const bundle = buildSync({
  stdin: {
    contents: `
 export * from "./visibility.js";
 export * from "./detail.js";
 export {panel, near} from "./models.js";
 export * from "./quality.js";
 export * from "./fixtures.js";
 export * from "./lighting.js";
 export * from "./instances.js";
 export {centers} from "./sim.js";
`,
    resolveDir: process.cwd(),
  },
  external: ["three"],
  platform: "node",
  bundle: true,
  write: false,
});
new Function("module", "require", bundle.outputFiles[0].text)(
  rendering,
  require,
);
const {
  collectCells,
  near,
  panel,
  batchRigid,
  throughPortals,
  centers,
  behindWall,
  wall,
  visibility,
  detailLevel,
  rig,
  renderBudget,
  shadowSize,
  bakeLights,
  instanceDoors,
} = rendering.exports;
const point = (...args) => new T.Vector3(...args);
const box = (x, y, z, half = 0.1) =>
  new T.Box3(
    point(x - half, y - half, z - half),
    point(x + half, y + half, z + half),
  );
const eye = point(0, 1.6, 2);
assert(behindWall(eye, box(0, 1, -2), wall(0, 0, 2, 0.4, 3)));
assert(!behindWall(eye, box(2, 1, -2), wall(0, 0, 2, 0.4, 3)));
assert(!behindWall(eye, box(0, 3, -2), wall(0, 0, 2, 0.4, 1.84)));
assert(!behindWall(eye, box(0, 1, 0), wall(0, 0, 2, 0.4, 3)));
assert(behindWall(point(-2, 1, 0), box(3, 1, 0), wall(0, 0, 0.4, 2, 3)));
for (let f = 1; f <= 9; f++) {
  const z = centers[f];
  for (const sign of [-1, 1])
    for (const x of [-6, 0, 6]) {
      const viewer = point(x, 1.62, z + sign * 3);
      const gates = Array(27).fill(0);
      const beyond = box(x, 1, z - sign * 3);
      assert(!throughPortals(viewer, beyond, f, gates));
      assert(throughPortals(viewer, box(x, 1, z), f, gates));
      assert(
        throughPortals(
          point(x, 0.25, viewer.z),
          box(x, 0.12, z - sign * 2),
          f,
          gates,
        ),
      );
      gates[(f - 1) * 3 + 1 + x / 6] = 0.55;
      assert(throughPortals(viewer, beyond, f, gates));
      assert(!throughPortals(viewer, box(x, 3.2, z - sign * 3), f, gates));
    }
  assert(
    !throughPortals(point(3, 1, z + 2), box(3, 1, z - 2), f, Array(27).fill(1)),
  );
}
const pass = visibility(),
  cam = new T.PerspectiveCamera(60, 2, 0.01, 95);
cam.position.copy(eye);
pass.surface.push(wall(0, 0, 3, 0.4, 3));
const npc = new T.Group();
npc.position.set(0, 0, -2);
pass.begin(cam, 0, [], []);
pass.object(npc, 0.35, 1.9);
assert(!npc.visible);
pass.end();
assert(npc.visible);
assert.equal(detailLevel(5.9, 2, 0), 0);
assert.equal(detailLevel(6.1, 2, 0), 1);
assert.equal(detailLevel(5.8, 2, 1), 1);
assert.equal(detailLevel(5, 2, 1), 0);
assert.equal(detailLevel(16, 2, 1), 2);
assert.equal(detailLevel(31, 2, 2), 3);
const mat = new T.MeshLambertMaterial();
function testRig() {
  const parts = rig("test", mat);
  const joint = new T.Group();
  joint.add(new T.Mesh(new T.SphereGeometry(0.5, 12, 9), mat));
  parts.batch(joint);
  return { parts, mesh: joint.children[0] };
}
const a = testRig(),
  b = testRig();
const full = a.mesh.geometry;
assert.equal(full, b.mesh.geometry);
let count = Infinity;
for (const d of [1, 8, 18, 40]) {
  a.parts.select(d, 2);
  const next = a.mesh.geometry.index.count;
  assert(next < count);
  count = next;
  assert.equal(b.mesh.geometry, full);
}
a.parts.select(1, 2);
assert.equal(a.mesh.geometry, full);
// Nearby bolt-on parts may be larger than the normal size threshold.
const kit = rig(null, mat);
const joint = new T.Group();
const fixture = new T.Mesh(panel, mat);
joint.add(fixture);
near((parent) => {
  const attachment = new T.Mesh(panel, mat);
  parent.add(attachment);
  return attachment;
})(joint);
kit.batch(joint);
const body = joint.children[0];
assert.equal(body.geometry.index.count, panel.index.count * 2);
for (const label of ["position", "normal", "uv", "color"]) {
  const values = body.geometry.getAttribute(label).array;
  assert(values.every(Number.isFinite));
}
kit.select(9, 2);
assert.equal(body.geometry.index.count, 36);
kit.select(3, 2);
assert.equal(body.geometry.index.count, panel.index.count * 2);
kit.dispose();
const blade = new T.Group(),
  tip = new T.CylinderGeometry(0, 0.5, 1, 4);
const pointy = new T.Mesh(tip, mat);
pointy.scale.setScalar(0.05);
blade.add(pointy);
batchRigid(blade, mat);
assert.equal(blade.children[0].geometry.index.count, tip.index.count);

// Trim follows the nearest part of the facade, with hysteresis on return.
const trim = new T.Mesh(new T.BoxGeometry(15, 1, 1), mat);
trim.position.set(7, 1, -10);
trim.userData.range = 14;
const cells = collectCells([trim]);
const view = visibility();
for (const [z, visible] of [
  [4, true],
  [5, false],
  [4, false],
  [1, true],
]) {
  cam.position.set(0, 1, z);
  view.begin(cam, 0, [], cells);
  assert.equal(trim.visible, visible);
  view.end();
  assert(trim.visible);
}
const q = renderBudget();
for (let i = 0; i < 800; i++) q.sample(-1, false, 0.05);
assert.equal(q.level, 2);
for (let i = 0; i < 160; i++) q.sample(-1, true, 0.04);
assert.equal(q.level, 0);
for (let i = 0; i < 110; i++) q.sample(-1, true, 1 / 60);
assert.equal(q.level, 0);
for (let i = 0; i < 1900; i++) q.sample(-1, true, 1 / 60);
assert.equal(q.scale, 1);
for (const i of [3, 0, 1, 2]) {
  for (let j = 0; j < 90; j++) q.sample(i, true, 0.04);
  assert.equal(q.level, i);
}
const light = new T.DirectionalLight();
light.shadow.map = new T.WebGLRenderTarget(512, 512);
shadowSize(light, 1024);
assert.equal(light.shadow.map.width, 1024);
assert(light.shadow.needsUpdate);
const g = new T.BoxGeometry();
bakeLights(g, [{ x: 0, y: 2, z: 0, color: new T.Color(0xffffff) }]);
const irradiance = g.attributes.bakedLight;
for (let i = 0; i < irradiance.count; i++) {
  assert.equal(irradiance.getX(i) > 0, g.attributes.normal.getY(i) === 1);
}
const stage = new T.Group();
const doors = [0, 1].map((x) => {
  const jamb = new T.Group();
  stage.add(jamb);
  jamb.position.x = x * 4;
  const wings = [new T.Group(), new T.Group()];
  jamb.add(...wings);
  for (const n of [jamb, ...wings]) n.add(new T.Mesh(new T.BoxGeometry(), mat));
  return { jamb, wings, width: 2 };
});
const submit = instanceDoors(stage, doors);
submit();
const batches = stage.children.filter((n) => n.isInstancedMesh);
assert.equal(batches.length, 3);
assert(batches.every((m) => m.count === 2));
doors[0].jamb.visible = false;
doors[1].wings[0].rotation.y = Math.PI / 2;
submit();
assert(batches.every((m) => m.count === 1));
const transform = new T.Matrix4();
batches[1].getMatrixAt(0, transform);
assert.equal(transform.elements[12], 4);
assert(Math.abs(transform.elements[0]) < 1e-6);
console.log("Visibilité, portes, LoD, profils, ombres et éclairage OK");

// A floor switch or a change of preset must never leave two lamps superimposed.
{
  const stage = new T.Group();
  const kit = rendering.exports.fixtures(stage);
  for (const kind of ["street", "table", "porch", "wall", "path", "pendant"]) {
    kit.place(kind, 0, 0);
    const variants = stage.children.at(-1).children;
    const counts = variants.map(({ geometry: g }) => {
      for (const attr of Object.values(g.attributes))
        assert(attr.array.every(Number.isFinite));
      assert(g.attributes.emission.array.some((v) => v === 1));
      assert(g.index.array.every((i) => i < g.attributes.position.count));
      return g.index.count / 3;
    });
    assert(counts[0] < counts[1] && counts[1] < counts[2]);
    console.log(kind, counts);
  }
  kit.place("street", 0, 0, Math.PI);
  assert.equal(
    stage.children[0].children[1].geometry,
    stage.children.at(-1).children[1].geometry,
  );
  for (const [quality, z, tier] of [
    [3, 1, 2],
    [2, 1, 1],
    [1, 1, 0],
    [0, 1, 0],
    [3, 80, 0],
    [3, 11, 2],
    [3, 13, 2],
    [3, 14, 1],
    [3, 12.9, 1],
    [2, 21, 0],
  ]) {
    kit.update({ x: 0, z }, quality);
    for (const group of stage.children)
      assert.equal(group.children.filter((m) => m.visible).length, 1);
    assert(stage.children[0].children[tier].visible);
  }
  console.log("Luminaires, géométries partagées et transitions LoD OK");
}
