import * as T from "three";
import { ray, sightRange, sightAngle } from "./sim.js";

// Build each fan once; the HUD draws the same perimeter that WebGL uses.
const segments = 40,
  stride = (segments + 2) * 3;
const palette = ["#68dec6", "#ffbc49", "#ff573e"];
export function vision() {
  const fans = [];
  let stamp = -1,
    previous;
  function allocate() {
    const geometry = new T.BufferGeometry(),
      points = new Float32Array(stride);
    geometry.setAttribute("position", new T.BufferAttribute(points, 3));
    const indices = [];
    for (let i = 1; i <= segments; i++) indices.push(0, i, i + 1);
    geometry.setIndex(indices);
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    mesh.frustumCulled = false;
    const outline = new T.LineLoop(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    );
    // Only the perimeter, not the triangles of the fan.

    outline.geometry.setAttribute("position", geometry.attributes.position);
    outline.frustumCulled = false;
    mesh.add(outline);
    const fan = { mesh, points, outline };
    fans.push(fan);
    return fan;
  }
  return {
    update(state, p, time, parent) {
      if (time - stamp < 0.062 && time >= stamp && previous === parent) return;
      previous = parent;
      stamp = time;
      let count = 0;
      if (!p.trip)
        for (const b of state.bots) {
          if (
            !b.hp ||
            b.trip ||
            b.f !== p.f ||
            !["guard", "elite", "tower"].includes(b.type) ||
            Math.hypot(p.x - b.x, p.z - b.z) > 21
          )
            continue;
          const fan = fans[count++] || allocate();
          const { mesh, points } = fan;
          if (mesh.parent !== parent) parent.add(mesh);
          const tint = b.alert
            ? 2
            : b.cue || b.watch || (b.attention?.[p.id] || 0) > 0.02
              ? 1
              : 0;
          fan.color = palette[tint];
          fan.b = b;
          fan.outline.material.color.set(fan.color);
          mesh.material.color.set(fan.color);
          mesh.material.opacity = [0.145, 0.24, 0.31][tint];
          mesh.visible = true;
          const angle = sightAngle(b),
            range = sightRange(b, p);
          points.set([b.x, 0.091, b.z]);
          for (let i = 0; i <= segments; i++) {
            const a = b.a - angle + (2 * angle * i) / segments,
              x = Math.sin(a),
              z = -Math.cos(a);
            const r = Math.max(0, ray(state, b, x, z, range) - 0.035);
            points.set([b.x + x * r, 0.091, b.z + z * r], (i + 1) * 3);
          }
          mesh.geometry.attributes.position.needsUpdate = true;
        }
      for (let i = count; i < fans.length; i++) fans[i].mesh.visible = false;
    },
    draw(c, zoom) {
      for (const { mesh, points, b, color } of fans) {
        if (!mesh.visible) continue;
        c.fillStyle = color;
        c.strokeStyle = color;
        c.beginPath();
        c.moveTo(points[0], points[2]);
        for (let j = 3; j < stride; j += 3) c.lineTo(points[j], points[j + 2]);
        c.closePath();
        c.globalAlpha = 0.31;
        c.fill();
        c.globalAlpha = 0.84;
        c.lineWidth = 1.45 / zoom;
        c.stroke();
        c.globalAlpha = 1;
        c.beginPath();
        c.arc(points[0], points[2], 4 / zoom, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 2 / zoom;
        c.beginPath();
        c.moveTo(points[0], points[2]);
        c.lineTo(
          points[0] + Math.sin(b.a) * 1.8,
          points[2] - Math.cos(b.a) * 1.8,
        );
        c.stroke();
      }
    },
  };
}
