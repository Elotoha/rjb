import * as T from "three";
import { ray, sightStart, sightRange, sightAngle } from "./sim.js";

// Build each fan once; the HUD draws the same perimeter that WebGL uses.
const segments = 40,
  stride = (segments + 1) * 6;
const palette = ["#68dec6", "#ffbc49", "#ff573e"];
export const torchColor = "#ffe1aa";
export function vision() {
  // Local coordinates keep the falloff independent of walls clipping the beam.
  const torch = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(torchColor) } },
    vertexShader: `
      varying vec2 beam;
      void main(){
        beam=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec2 beam;
      void main(){
        float d=length(beam);
        float side=abs(beam.x)/max(.001,d);
        float edge=1.-smoothstep(.72,1.,side);
        float core=exp(-6.*side*side);
        float light=(.13+.28*core)*edge*(1.-smoothstep(.42,1.04,d));
        gl_FragColor=vec4(tint,light);
        #include <colorspace_fragment>
      }`,
  });
  torch.forceSinglePass = true;
  const fans = [];
  let stamp = -1,
    previous,
    previousMode,
    previousMap,
    active = 0;
  function allocate() {
    const geometry = new T.BufferGeometry(),
      points = new Float32Array(stride);
    geometry.setAttribute("position", new T.BufferAttribute(points, 3));
    geometry.setAttribute(
      "uv",
      new T.BufferAttribute(new Float32Array((segments + 1) * 4), 2),
    );
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(segments * 6), 1));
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
    const outline = new T.LineSegments(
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
    mesh.material.userData.beacon = outline.material.userData.beacon = true;
    mesh.add(outline);
    outline.geometry.setIndex(
      new T.BufferAttribute(new Uint16Array(segments * 8), 1),
    );
    const fan = { detailed: mesh.material, mesh, points, outline, runs: [] };
    fans.push(fan);
    return fan;
  }
  return {
    update(state, p, time, parent, mode = 0, map = true) {
      if (
        time - stamp < 0.062 &&
        time >= stamp &&
        previous === parent &&
        mode === previousMode &&
        map === previousMap
      )
        return;
      previous = parent;
      previousMode = mode;
      previousMap = map;
      stamp = time;
      let count = 0;
      if (!p.trip && (mode !== 2 || map))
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
          fan.detailed.color.set(fan.color);
          fan.detailed.opacity = [0.145, 0.24, 0.31][tint];
          mesh.visible = mode !== 2 && !(mode === 1 && b.unlit);
          mesh.material = mode === 1 ? torch : fan.detailed;
          fan.outline.visible = mode === 0;
          const angle = sightAngle(b),
            range = sightRange(b, p);

          const { runs, outline } = fan;
          runs.length = 0;
          let first = -1,
            tri = 0,
            edge = 0;
          const last = segments * 2 + 1,
            geometryUV = mesh.geometry.attributes.uv;
          for (let i = 0; i <= segments; i++) {
            const a = b.a - angle + (2 * angle * i) / segments,
              x = Math.sin(a),
              z = -Math.cos(a);
            const r = Math.max(0, ray(state, b, x, z, range) - 0.035);
            const near = sightStart(b, p, x, z);
            if (near < r) {
              if (first < 0) first = i;
              if (mode === 1) {
                const u = Math.sin(a - b.a);
                // Normalize angular width without distorting radial distance.
                const lateral = u / Math.sin(angle),
                  forward = Math.sqrt(Math.max(0, 1 - lateral * lateral));
                geometryUV.setXY(
                  i,
                  (lateral * r) / range,
                  (forward * r) / range,
                );
                geometryUV.setXY(
                  last - i,
                  (lateral * near) / range,
                  (forward * near) / range,
                );
              }
              points.set([b.x + x * r, 0.091, b.z + z * r], i * 3);
              points.set(
                [b.x + x * near, 0.091, b.z + z * near],
                stride - 3 - i * 3,
              );
            }
            // Split at occlusions so no triangle or outline bridges the blind spot.
            if (first >= 0 && (near >= r || i === segments)) {
              const end = near >= r ? i - 1 : i;
              if (end > first) {
                runs.push([first, end]);
                const lines = outline.geometry.index.array;
                lines.set([first, last - first, end, last - end], edge);
                edge += 4;
                for (let k = first; k < end; k++) {
                  const j = last - k;
                  mesh.geometry.index.array.set(
                    [k, k + 1, j, j, k + 1, j - 1],
                    tri,
                  );
                  tri += 6;
                  lines.set([k, k + 1, j, j - 1], edge);
                  edge += 4;
                }
              }
              first = -1;
            }
          }
          if (mode === 1) geometryUV.needsUpdate = true;
          mesh.geometry.setDrawRange(0, tri);
          outline.geometry.setDrawRange(0, edge);
          mesh.geometry.index.needsUpdate =
            outline.geometry.index.needsUpdate = true;
          mesh.geometry.attributes.position.needsUpdate = true;
        }
      active = map ? count : 0;
      for (let i = count; i < fans.length; i++) fans[i].mesh.visible = false;
    },
    draw(c, zoom) {
      for (let i = 0; i < active; i++) {
        const { points, b, color, runs } = fans[i];
        c.fillStyle = color;
        c.strokeStyle = color;
        c.beginPath();
        for (const [start, end] of runs) {
          c.moveTo(points[start * 3], points[start * 3 + 2]);
          for (let i = start + 1; i <= end; i++)
            c.lineTo(points[i * 3], points[i * 3 + 2]);
          for (let i = end; i >= start; i--)
            c.lineTo(points[stride - i * 3 - 3], points[stride - i * 3 - 1]);
          c.closePath();
        }
        c.globalAlpha = 0.31;
        c.fill();
        c.globalAlpha = 0.84;
        c.lineWidth = 1.45 / zoom;
        c.stroke();
        c.globalAlpha = 1;
        c.beginPath();
        c.arc(b.x, b.z, 4 / zoom, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 2 / zoom;
        c.beginPath();
        c.moveTo(b.x, b.z);
        c.lineTo(b.x + Math.sin(b.a) * 1.8, b.z - Math.cos(b.a) * 1.8);
        c.stroke();
      }
    },
  };
}
