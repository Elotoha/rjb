import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const iron = 0x293535,
  brass = 0xb78445,
  enamel = 0x203833,
  rim = 0xe6b671;
const tau = Math.PI * 2;

// One indexed draw per fitting. Glass and shade radiance is interpolated
// independently of the polished metal's response to the player's torch.
function finish() {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 35,
    specular: 0x493a2a,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    const varying = "varying float radiance;\n";
    shader.vertexShader =
      varying +
      "attribute float emission;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nradiance=emission;",
      );
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "outgoingLight=mix(outgoingLight,diffuseColor.rgb,radiance);\n#include <opaque_fragment>",
      );
  };
  return mat;
}

export function fixtureGeometry(kind, tier) {
  const pieces = [],
    n = [8, 16, 32][tier],
    detail = tier > 0,
    fine = tier === 2;
  function add(g, color, light = 0) {
    const count = g.attributes.position.count,
      rgb = new Float32Array(count * 3),
      power = new Float32Array(count);
    const c = new T.Color(color);
    for (let i = 0; i < count; i++) {
      c.toArray(rgb, 3 * i);
      power[i] = light;
    }
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    g.setAttribute("emission", new T.BufferAttribute(power, 1));
    pieces.push(g);
    return g;
  }
  function turn(x, y, z, profile, color, segments = n) {
    const points = profile.map(([h, r]) => new T.Vector2(r, h));
    const g = new T.LatheGeometry(points, segments).translate(x, y, z);
    return add(g, color);
  }
  function band(x, y, z, r, h, c) {
    return add(
      new T.CylinderGeometry(
        r,
        r,
        h,
        r < 0.02 ? 6 : r < 0.1 ? Math.min(n, 14) : n,
      ).translate(x, y, z),
      c,
    );
  }
  function arc(coords, r, c) {
    const path = new T.CatmullRomCurve3(
      coords.map(([x, y, z = 0]) => new T.Vector3(x, y, z)),
    );
    add(
      new T.TubeGeometry(
        path,
        r < 0.014 ? 4 : detail ? coords.length * (fine ? 4 : 2) : coords.length,
        r,
        r < 0.014 ? 5 : fine ? 8 : 5,
        false,
      ),
      c,
    );
  }
  function diffuser(x, y, z, profile, folds = false) {
    const count = folds && detail ? n * 2 : n;
    const g = turn(x, y, z, profile, 0xffffff, count);
    const { color, position, emission } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const j = i % profile.length,
        k = Math.floor(i / profile.length),
        phase = (k * tau) / count;
      const crease = folds && detail && k % 2;
      if (crease) {
        const amt = profile[j][1] * 0.047;
        position.setX(i, position.getX(i) - amt * Math.sin(phase));
        position.setZ(i, position.getZ(i) - amt * Math.cos(phase));
      }
      const c = new T.Color(profile[j][2]).multiplyScalar(
        crease ? 0.68 : 0.96 + 0.04 * Math.cos(phase * 4),
      );
      color.setXYZ(i, c.r, c.g, c.b);
      emission.setX(i, 1);
    }
    if (folds) g.computeVertexNormals();
  }
  function cage(x, y, z, r, h) {
    diffuser(
      x,
      y,
      z,
      [
        [0, 0, 0xffe6af],
        [0, r * 0.78, 0xe68843],
        [h * 0.26, r * 0.92, 0xffcf78],
        [h * 0.57, r, 0xfff6d5],
        [h, r, 0xf5a34d],
      ],
      false,
    );
    if (detail)
      for (let i = 0; i < (fine ? 8 : 4); i++) {
        const a = (tau * i) / (fine ? 8 : 4);
        const p = (u, v) => [
          x + r * u * Math.cos(a),
          y + v * h,
          z + r * u * Math.sin(a),
        ];
        arc([p(0.8, 0), p(1, 0.53), p(1.02, 1)], r * 0.052, iron);
      }
    band(x, y, z, r * 0.9, 0.033, brass);
    band(x, y + h, z, r * 1.1, 0.035, iron);
  }
  if (kind === "street") {
    turn(
      0,
      0,
      0,
      detail
        ? [
            [0, 0.19],
            [0.08, 0.19],
            [0.12, 0.15],
            [0.19, 0.14],
            [0.25, 0.12],
            [0.59, 0.117],
            [0.72, 0.083],
            [0.78, 0.09],
            [0.83, 0.08],
            [3.1, 0.059],
            [3.21, 0.074],
            [3.28, 0.061],
            [4.36, 0.055],
            [4.43, 0.087],
            [4.49, 0.045],
            [4.56, 0],
          ]
        : [
            [0, 0.16],
            [0.7, 0.12],
            [0.8, 0.08],
            [4.5, 0.055],
            [4.54, 0],
          ],
      iron,
    );
    arc(
      [
        [0, 3.54],
        [0.3, 3.71],
        [0.68, 3.79],
        [0.87, 3.7],
        [0.9, 3.51],
      ],
      0.044,
      iron,
    );
    if (detail) {
      arc(
        [
          [0, 3.04],
          [0.18, 3.21],
          [0.4, 3.55],
          [0.55, 3.76],
        ],
        0.025,
        iron,
      );
      arc(
        [
          [0.37, 3.52],
          [0.24, 3.55],
          [0.16, 3.48],
          [0.2, 3.4],
          [0.27, 3.44],
        ],
        0.016,
        brass,
      );
      for (const [h, r] of [
        [0.14, 0.152],
        [0.67, 0.108],
        [0.8, 0.094],
        [3.04, 0.083],
        [3.56, 0.092],
        [4.39, 0.088],
      ])
        band(0, h, 0, r, 0.032, brass);
      if (fine)
        for (let i = 0; i < 12; i++)
          band(
            0.112 * Math.sin((tau * i) / 12),
            0.42,
            0.112 * Math.cos((tau * i) / 12),
            0.011,
            0.38,
            iron,
          );
    }
    cage(0.9, 2.91, 0, 0.197, 0.395);
    turn(
      0.9,
      3.31,
      0,
      [
        [0, 0.29],
        [0.037, 0.29],
        [0.06, 0.22],
        [0.14, 0.125],
        [0.16, 0.09],
        [0.23, 0.06],
        [0.24, 0],
      ],
      enamel,
    );
    if (detail) {
      band(0.9, 3.32, 0, 0.295, 0.018, rim);
      turn(
        0.9,
        2.8,
        0,
        [
          [0, 0],
          [0.045, 0.04],
          [0.09, 0.165],
          [0.11, 0.175],
        ],
        iron,
      );
    }
  }
  if (kind === "path") {
    turn(
      0,
      0,
      0,
      [
        [0, 0.123],
        [0.062, 0.123],
        [0.105, 0.084],
        [0.48, 0.074],
        [0.54, 0.11],
      ],
      iron,
    );
    cage(0, 0.54, 0, 0.109, 0.177);
    turn(
      0,
      0.717,
      0,
      [
        [0, 0.153],
        [0.025, 0.156],
        [0.075, 0.07],
        [0.082, 0],
      ],
      enamel,
    );
    if (detail) band(0, 0.105, 0, 0.094, 0.024, brass);
  }
  if (kind === "porch" || kind === "wall") {
    const wall = kind === "wall",
      y = wall ? 1.57 : 2.49,
      r = wall ? 0.123 : 0.203,
      h = wall ? 0.415 : 0.25;
    cage(0, y, 0, r, h);
    turn(
      0,
      y + h,
      0,
      [
        [0, r * 1.35],
        [0.025, r * 1.35],
        [0.07, r * 0.62],
        [0.1, 0],
      ],
      iron,
    );
    if (wall)
      arc(
        [
          [0, 2.04, -0.24],
          [0, 2.1, -0.08],
          [0, 2.04, 0],
        ],
        0.028,
        brass,
      );
    else band(0, 2.798, 0, 0.09, 0.092, brass);
  }
  function linen(x, y, r, h) {
    diffuser(
      x,
      y,
      0,
      [
        [0, r, 0xf3b171],
        [h * 0.18, r * 0.936, 0xffd692],
        [h * 0.44, r * 0.846, 0xffefbf],
        [h * 0.85, r * 0.702, 0xffca79],
        [h, r * 0.65, 0xaf6133],
      ],
      true,
    );
    for (const [v, w] of [
      [y, r],
      [y + h, r * 0.65],
    ])
      turn(
        x,
        v,
        0,
        [
          [-0.009, w + 0.002],
          [0.009, w + 0.002],
        ],
        brass,
      );
    diffuser(x, y + 0.012, 0, [
      [0, 0, 0xfff9db],
      [0, r * 0.98, 0xffbf70],
    ]);
    if (detail) band(x, y + h + 0.012, 0, 0.034, 0.045, brass);
  }
  if (kind === "table") {
    turn(
      0,
      0.924,
      0,
      [
        [0, 0.162],
        [0.026, 0.167],
        [0.05, 0.132],
        [0.061, 0.09],
        [0.096, 0.074],
        [0.142, 0.034],
        [0.36, 0.023],
        [0.45, 0.063],
      ],
      brass,
    );
    if (detail) {
      turn(
        0,
        1.005,
        0,
        [
          [0, 0.056],
          [0.033, 0.088],
          [0.09, 0.095],
          [0.153, 0.068],
          [0.21, 0.035],
        ],
        enamel,
      );
      band(0, 1.213, 0, 0.048, 0.024, rim);
      if (fine)
        arc(
          [
            [0.107, 1.31],
            [0.107, 1.18],
            [0.107, 1.11],
          ],
          0.004,
          brass,
        );
    }
    linen(0, 1.285, 0.273, 0.365);
  }
  if (kind === "pendant") {
    band(0, 3.175, 0, 0.188, 0.09, brass);
    band(0, 2.93, 0, 0.023, 0.47, brass);
    for (const side of [-1, 1]) {
      arc(
        [
          [0, 2.755],
          [side * 0.31, 2.69],
          [side * 0.59, 2.77],
          [side * 0.59, 2.89],
        ],
        0.022,
        brass,
      );
      linen(side * 0.59, 2.54, 0.184, 0.26);
    }
    linen(0, 2.46, 0.236, 0.3);
  }
  const g = mergeGeometries(pieces);
  pieces.forEach((p) => p.dispose());
  return g;
}

// The geometry library belongs to this stage. All variants are attached so
// the normal stage teardown also releases buffers from inactive levels.
export function fixtures(stage) {
  const material = finish(),
    library = new Map(),
    placed = [];
  function place(kind, x, z, yaw = 0) {
    if (!library.has(kind))
      library.set(
        kind,
        [0, 1, 2].map((t) => fixtureGeometry(kind, t)),
      );
    const node = new T.Group();
    node.position.set(x, 0, z);
    node.rotation.y = yaw;
    for (const g of library.get(kind)) {
      const mesh = new T.Mesh(g, material);
      mesh.visible = !node.children.length;
      node.add(mesh);
    }
    stage.add(node);
    placed.push({
      node,
      tier: 0,
      range: kind === "street" ? 18 : kind === "pendant" ? 10 : 7,
    });
  }
  function update(eye, quality) {
    for (const f of placed) {
      const { x, z } = f.node.position;
      const d = (x - eye.x) ** 2 + (z - eye.z) ** 2;
      const high = f.range * (quality === 3 ? 1.42 : 1) + (f.tier ? 1 : 0);
      const ultra = f.range * 0.69 + (f.tier === 2 ? 0.75 : 0);
      const next =
        quality === 3 && d < ultra * ultra
          ? 2
          : quality >= 2 && d < high * high
            ? 1
            : 0;
      if (next === f.tier) continue;
      f.node.children[f.tier].visible = false;
      f.node.children[next].visible = true;
      f.tier = next;
    }
  }
  return { place, update };
}
