import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// A rigid part stays attached to the same animated joint at all distances.
const proxy = [
  {},
  {
    CapsuleGeometry: new T.CapsuleGeometry(0.5, 0.52, 2, 7).scale(
      1,
      1 / 1.52,
      1,
    ),
    SphereGeometry: new T.SphereGeometry(0.5, 7, 5),
    CylinderGeometry: new T.CylinderGeometry(0.5, 0.5, 1, 7),
  },
  {
    CapsuleGeometry: new T.CapsuleGeometry(0.5, 0.52, 1, 5).scale(
      1,
      1 / 1.52,
      1,
    ),
    SphereGeometry: new T.SphereGeometry(0.5, 5, 4),
    CylinderGeometry: new T.CylinderGeometry(0.5, 0.5, 1, 5),
  },
  {
    CapsuleGeometry: new T.BoxGeometry(),
    SphereGeometry: new T.SphereGeometry(0.5, 4, 3),
    CylinderGeometry: new T.CylinderGeometry(0.5, 0.5, 1, 4),
  },
];
function combine(parts, tier) {
  const pieces = parts.map((m) => {
    m.updateMatrix();
    const g = (proxy[tier][m.geometry.type] || m.geometry)
      .clone()
      .applyMatrix4(m.matrix);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < colors.length; j += 3)
      m.material.color.toArray(colors, j);
    return g.setAttribute("color", new T.BufferAttribute(colors, 3));
  });
  const combined = mergeGeometries(pieces);
  for (const g of pieces) g.dispose();
  return combined;
}
export function batchRigid(node, material) {
  const parts = node.children.filter(
    (m) => m.isMesh && m.material.isMeshLambertMaterial,
  );
  if (!parts.length) return;
  node.remove(...parts);
  node.add(new T.Mesh(combine(parts, 0), material));
}

// Share geometry across guards of the same type. Each player owns their
// coloured rig so a succession of network joins cannot grow the cache.
const library = new Map();
export function rig(key, material) {
  const template = library.get(key) || [];
  if (key) library.set(key, template);
  const joints = [];
  function batch(node) {
    const parts = node.children.filter(
      (m) => m.isMesh && m.material.isMeshLambertMaterial,
    );
    if (!parts.length) return;
    node.remove(...parts);
    const variants = (template[joints.length] ??= [0, 0.055, 0.15, 0.25].map(
      (threshold, tier) => {
        const selected = parts.filter(
          (m) => Math.max(m.scale.x, m.scale.y, m.scale.z) >= threshold,
        );
        return combine(selected.length ? selected : parts, tier);
      },
    ));
    const mesh = new T.Mesh(variants[0], material);
    node.add(mesh);
    joints.push({ mesh, variants });
  }
  let level = -1;
  return {
    batch,
    select(distance, quality) {
      const next = detailLevel(distance, quality, level);
      if (next !== level) {
        for (const j of joints) j.mesh.geometry = j.variants[next];
        level = next;
      }
      return level;
    },
    dispose() {
      if (!key)
        for (const variants of template) for (const g of variants) g.dispose();
    },
  };
}
export function detailLevel(distance, quality, previous) {
  const near = [4, 5, 6, 9][quality],
    far = [11, 13, 15, 21][quality];
  // Overlap the two switching distances to avoid flicker during idle sway.
  if (distance > [23, 26, 30, 39][quality] - (previous === 3 ? 2 : 0)) return 3;
  return distance > far + (previous === 2 ? -1 : 0)
    ? 2
    : distance > near + (previous > 0 ? -0.55 : 0)
      ? 1
      : 0;
}
