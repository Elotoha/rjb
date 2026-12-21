// Conservative visibility tests for the renderer only. All bounds are in
// world space. If any part might be visible we keep the whole object.
import * as T from "three";
import { centers, rooms, gates } from "./sim.js";

export function wall(x, z, w, d, height) {
  const vertical = d > w;
  return {
    vertical,
    plane: vertical ? x : z,
    along: vertical ? z : x,
    half: Math.max(w, d) / 2,
    height,
  };
}
const partitions = centers.map((z, f) =>
  f
    ? rooms
        .filter((r) => Math.abs(r[1] - z) <= 10 + r[3] / 2)
        .map(([x, y, w, d]) => wall(x, y, w, d, 3.46))
    : [],
);

// The two extreme depths and lateral edges bound all eight projected
// corners of an axis-aligned box. Test against the solid mid-plane.
export function behindWall(eye, box, w) {
  const { min: a, max: b } = box;
  const offset = w.plane - (w.vertical ? eye.x : eye.z);
  const near = w.vertical ? a.x - eye.x : a.z - eye.z;
  const far = w.vertical ? b.x - eye.x : b.z - eye.z;
  if (offset > 0 ? near <= offset : far >= offset) return false;
  const u = w.vertical ? eye.z : eye.x;
  const lo = (w.vertical ? a.z : a.x) - u,
    hi = (w.vertical ? b.z : b.x) - u;
  const t = offset / near,
    s = offset / far;
  return (
    u + Math.min(lo * t, lo * s) > w.along - w.half &&
    u + Math.max(hi * t, hi * s) < w.along + w.half &&
    eye.y + (b.y - eye.y) * Math.max(t, s) < w.height &&
    eye.y + (a.y - eye.y) * Math.max(t, s) >= 0
  );
}

// At each sector divider only three rectangular openings can transmit
// light. Preserve the 39 cm crawl gap, the slit above a door, and the
// growing opening under a rising gate. Never clip a straddling object.
export function throughPortals(eye, box, f, lifted) {
  const z = centers[f],
    offset = z - eye.z,
    a = box.min,
    b = box.max;
  if (Math.abs(offset) < 0.01 || (offset > 0 ? a.z <= z : b.z >= z))
    return true;
  const t = offset / (a.z - eye.z),
    s = offset / (b.z - eye.z);
  const left = eye.x + Math.min((a.x - eye.x) * t, (a.x - eye.x) * s);
  const right = eye.x + Math.max((b.x - eye.x) * t, (b.x - eye.x) * s);
  if (left < -10 || right > 10) return true;
  const top = eye.y + Math.max((b.y - eye.y) * t, (b.y - eye.y) * s);
  const bottom = eye.y + Math.min((a.y - eye.y) * t, (a.y - eye.y) * s);
  if (top >= 3.35) return true;
  const start = (f - 1) * 3;
  for (let i = start; i < start + 3; i++) {
    const [x, , width] = gates[i];
    if (
      left <= x + width / 2 &&
      right >= x - width / 2 &&
      bottom <= 0.39 + 3.42 * lifted[i]
    )
      return true;
  }
  return false;
}
export function collectCells(nodes) {
  const cells = [];
  for (const node of nodes) {
    if (
      node.isLight ||
      node.isLine ||
      node.isInstancedMesh ||
      node.material?.isShaderMaterial
    )
      continue;
    const box = new T.Box3();
    if (node.isSprite || node.userData.doorRadius) {
      const r =
        node.userData.doorRadius ||
        Math.hypot(node.scale.x, node.scale.y) * 0.5;
      box.set(node.position, node.position).expandByScalar(r);
      if (node.userData.doorRadius) {
        box.min.y = 0;
        box.max.y = 2.6;
      }
    } else box.setFromObject(node);
    if (
      box.isEmpty() ||
      box.max.z - box.min.z > 26 ||
      box.max.x - box.min.x > 26
    )
      continue;
    cells.push({ node, box });
  }
  return cells;
}
export function visibility() {
  const restored = [],
    surface = [],
    candidate = [],
    bounds = new T.Box3(),
    frustum = new T.Frustum(),
    projection = new T.Matrix4();
  let eye, floor, lifts;
  function hide(node) {
    node.visible = false;
    restored.push(node);
  }
  function hidden(box) {
    if (floor && !throughPortals(eye, box, floor, lifts)) return true;
    for (const w of candidate) if (behindWall(eye, box, w)) return true;
    return false;
  }
  return {
    surface,
    begin(camera, f, lifted, cells) {
      floor = f;
      eye = camera.position;
      lifts = lifted;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      candidate.length = 0;
      for (const w of f ? partitions[f] : surface) {
        if (w.open?.()) continue;
        if (Math.abs(w.plane - (w.vertical ? eye.x : eye.z)) > 0.02)
          candidate.push(w);
      }
      for (const cell of cells) {
        const { node, box } = cell;
        if (!node.visible) continue;
        // Measure from the nearest point of a long facade. Keep a two-metre
        // overlap so minor movement at the boundary cannot flash the trim.
        if (node.userData.range) {
          cell.far =
            box.distanceToPoint(eye) > node.userData.range - (cell.far ? 2 : 0);
          if (cell.far) {
            hide(node);
            continue;
          }
        }
        if (node.userData.sector && node.userData.sector !== f) {
          hide(node);
          continue;
        }
        if (!frustum.intersectsBox(box)) {
          if (!node.castShadow) hide(node);
        } else if (!node.castShadow && hidden(box)) hide(node);
      }
    },
    object(node, r, h, shadowRadius = 0, lamp) {
      if (!node.visible) return;
      const { x, y, z } = node.position;
      bounds.min.set(x, y, z).addScalar(-r);
      bounds.min.y = y;
      bounds.max.set(x + r, y + h, z + r);
      const nearby = (x - eye.x) ** 2 + (z - eye.z) ** 2 < shadowRadius ** 2;
      if ((!nearby && !frustum.intersectsBox(bounds)) || hidden(bounds)) {
        // A torch can extend around a corner when the owner is out of sight.
        if (lamp?.torch.visible && lamp.mist.visible) {
          lamp.mist.updateWorldMatrix(true, false);
          bounds.setFromObject(lamp.mist);
          if (frustum.intersectsBox(bounds) && !hidden(bounds)) return;
        }
        hide(node);
      }
    },
    end() {
      for (const node of restored) node.visible = true;
      restored.length = 0;
    },
  };
}
