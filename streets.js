import { streetLightMap } from "./lighting.js";
import { instanceDoors, instanceStatic } from "./instances.js";
import { wall } from "./visibility.js";
import * as T from "three";
import { hamlets } from "./village.js";
import { shaft } from "./atmosphere.js";

export function streets({
  index,
  plaza,
  screens,
  stage,
  box,
  part,
  group,
  glow,
  placard,
  texture,
  batchRigid,
}) {
  const town = hamlets[index];
  const slate = 0x1d2831,
    stone = 0x8c8175,
    wood = 0x53392a,
    brass = 0xb59554;
  const cobbles = texture(512, (ctx, n) => {
    ctx.fillStyle = "#1c242c";
    ctx.fillRect(0, 0, n, n);
    for (let i = 0; i < 32; i++)
      for (let j = -1; j < 16; j++) {
        const k = 52 + ((i * 29 + j * 41 + 160) % 18);
        ctx.fillStyle = "rgb(" + k + "," + (k + 6) + "," + (k + 11) + ")";
        ctx.fillRect(j * 32 + (i % 2) * 16, i * 16, 31, 15);
      }
  });
  cobbles.wrapS = cobbles.wrapT = T.RepeatWrapping;
  cobbles.repeat.set(10, 13);
  const street = new T.Mesh(
    new T.PlaneGeometry(76, 94),
    new T.MeshPhongMaterial({
      map: cobbles,
      lightMap: streetLightMap(town.lanterns),
      lightMapIntensity: 2.8,
      bumpMap: cobbles,
      bumpScale: 0.012,
      shininess: 42,
      specular: 0x778893,
    }),
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -0.013, -31);
  street.receiveShadow = true;
  stage.add(street);
  const paving = cobbles.clone();
  paving.repeat.set(2, 2);
  const square = new T.Mesh(
    new T.PlaneGeometry(24, 16),
    new T.MeshPhongMaterial({
      map: paving,
      bumpMap: paving,
      bumpScale: 0.024,
      shininess: 25,
      specular: 0x5c6471,
    }),
  );
  square.rotation.x = -Math.PI / 2;
  square.position.set(0, -0.004, -22);
  square.receiveShadow = true;
  stage.add(square);
  for (const x of [-8, 8])
    for (const offset of [-0.13, 0.13])
      box(x + offset, -0.01, -22, 0.09, 0.024, 16, 0x8c8175);

  const roof = group(stage);
  const flat = (x, y, z, w, h, d, c, rot = 0) => {
    const m = part(roof, x, y, z, w, h, d, c);
    m.rotation.x = rot;
    return m;
  };
  const panes = [];
  // Suspended power lines cross both streets, with a different sag for each span.
  const cables = [];
  for (const side of [-1, 1])
    for (const [a, b] of [
      [11.7, -5],
      [-5, -22],
      [-22, -37],
    ]) {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 16; i++) {
          for (const t of [i / 16, (i + 1) / 16])
            cables.push(
              side * (16.8 + j * 0.08),
              4.4 - (0.7 + j * 0.24) * Math.sin(t * Math.PI),
              a + (b - a) * t,
            );
        }
    }
  const wires = new T.BufferGeometry();
  wires.setAttribute("position", new T.Float32BufferAttribute(cables, 3));
  stage.add(
    new T.LineSegments(wires, new T.LineBasicMaterial({ color: 0x11151c })),
  );

  function glass(x, y, z, w, h, d, color) {
    const m = part(stage, x, y, z, w, h, d, color);
    m.material = new T.MeshBasicMaterial({ color });
    return m;
  }
  for (const h of town.houses) {
    const { x, z, k, side } = h,
      facade = [0x864939, 0x646559, 0x52596c, 0x465854, 0x477370, 0x998365][k];
    const accent = [0xffaa56, 0xffcf82, 0x9caaff, 0xff603e, 0x57ffb6, 0xffc476][
      k
    ];
    const sign = "#" + accent.toString(16);
    const b = (u, y, v, w, ht, d, c) => box(x + u, y, z + v, w, ht, d, c);
    // A traversable ground floor with a furnished alcove in each corner.
    b(0, 0.01, 0, 12, 0.04, 10, 0x483e38);
    b(0, 0.039, 0, 2, 0.014, 9.8, k === 1 ? 0x4b171b : 0x383b43);
    for (const [u, v, w, d] of h.panels) {
      box(u, 1.63, v, w, 3.26, d, facade, true);
      box(u, 0.27, v, w + 0.05, 0.54, d + 0.05, 0x363438);
      box(u, 3.1, v, w + 0.09, 0.15, d + 0.09, stone);
    }
    for (const [u, v, w, d] of h.furniture) {
      const tall = k === 2 || k === 4;
      box(u, 0.48, v, w, 0.96, d, wood);
      box(u, 1, v, w + 0.08, 0.09, d + 0.08, k === 4 ? 0xd4dedb : brass);
      if (tall) {
        box(u, 1.73, v, 0.14, 1.44, d, slate);
        for (let row = 0; row < 3; row++) {
          box(u, 1.1 + row * 0.43, v, w, 0.06, d, stone);
          for (let j = 0; j < 6; j++)
            box(
              u,
              1.27 + row * 0.43,
              v - 0.85 + j * 0.34,
              0.56,
              0.27,
              0.25,
              j % 2 ? stone : facade,
            );
        }
      } else if (k === 1) {
        box(u, 1.2, v, 0.65, 0.3, 0.65, 0xddd2ae);
        glow(stage, u, 1.45, v, 0.8, 1, accent, 0.65);
      } else
        for (let j = -1; j <= 1; j++)
          box(u, 1.18, v + j * 0.37, 0.12, 0.32, 0.13, j ? 0x314d41 : brass);
    }
    const eaves = k === 3 ? 3.7 : 6.25;
    box(x, (3.26 + eaves) / 2, z, 12.25, eaves - 3.26, 10.22, facade, true);
    // Stone dressings, shopfronts and rainwater pipes.
    b(-4.2, eaves + 1.6, -2.1, 1.04, 3.2, 0.98, 0x523d36);
    b(-4.2, eaves + 3.18, -2.1, 1.21, 0.19, 1.13, stone);
    for (const v of [-1, 1]) {
      for (const u of [-1, 1]) {
        for (let j = 0; j < 8; j++)
          b(
            u * 5.73,
            0.65 + j * 0.33,
            v * 5.08,
            j % 2 ? 0.54 : 0.86,
            0.29,
            0.27,
            stone,
          );
        b(u * 5.07, eaves / 2, v * 5.22, 0.13, eaves, 0.12, slate);
      }
      for (let j = 0; j < 4; j++)
        b(v * (5.78 - j * 0.05), 2.1 + j * 0.21, 3.5, 0.14, 0.12, 1.8, wood);
    }
    if (k === 1) {
      b(4.9, 1.88, 2.5, 0.12, 1.83, 0.12, brass);
      b(4.9, 2.3, 2.5, 0.12, 0.12, 0.88, brass);
    }
    if (k === 5) {
      b(0, 5.25, 5.17, 2, 1.96, 0.21, slate);
      for (let j = 0; j < 12; j++)
        b(
          0.79 * Math.sin((j * Math.PI) / 6),
          5.25 + 0.79 * Math.cos((j * Math.PI) / 6),
          5.3,
          0.105,
          0.1,
          0.08,
          brass,
        );
      b(0, 5.54, 5.32, 0.08, 0.64, 0.06, stone);
      b(0.21, 5.25, 5.32, 0.49, 0.08, 0.06, stone);
    }
    for (const y of [3.3, eaves]) b(0, y, 0, 12.62, 0.21, 10.54, stone);
    for (const s of [-1, 1]) {
      flat(x, eaves + 0.94, z + s * 2.7, 13.2, 0.23, 5.92, slate, s * 0.36);
      for (let j = 0; j < 9; j++)
        b(
          0,
          eaves + 1.91 - j * 0.21,
          s * (0.22 + j * 0.56),
          13.1,
          0.07,
          0.07,
          0x42404a,
        );
      b(0, 2.77, s * 5, 2.25, 1, 0.35, facade);
      b(s * 6, 2.77, 0, 0.35, 1, 2.25, facade);
      placard(stage, x, 2.82, z + s * 5.22, h.name.toUpperCase(), sign, s);
      placard(stage, x + s * 6.28, 2.82, z, h.name.toUpperCase(), sign, s);
      stage.children[stage.children.length - 1].rotation.y = (s * Math.PI) / 2;
      for (let j = 0; j < 9; j++)
        b(s * 6, 6.32 + j * 0.21, 0, 0.16, 0.22, 10 - j * 1.1, facade);
      for (const v of [-1, 1]) {
        b(s * 5.87, 1.68, v * 4.85, 0.56, 3.4, 0.56, stone);
        b(s * 3.35, 1.63, v * 5.19, 2.1, 1.72, 0.1, slate);
        b(s * 3.35, 1.63, v * 5.26, 1.82, 1.44, 0.05, 0x28404b);
        for (let j = 0; j < 5; j++)
          b(s * 3.35, 1.07 + j * 0.28, v * 5.33, 2, 0.11, 0.08, wood);
        if (k !== 3) {
          b(s * 3.4, 4.81, v * 5.15, 1.71, 2.05, 0.12, slate);
          if (s === -side && v === 1) {
            const pane = glass(
              x + s * 3.4,
              4.81,
              z + v * 5.24,
              1.45,
              1.8,
              0.06,
              accent,
            );
            const aura = glow(
              stage,
              x + s * 3.4,
              4.81,
              z + v * 5.38,
              4,
              4,
              accent,
              0.42,
            );
            panes.push({ pane, aura, h });
          }
          b(s * 3.4, 4.81, v * 5.3, 0.09, 1.82, 0.08, slate);
          b(s * 3.4, 5.05, v * 5.3, 1.55, 0.09, 0.08, slate);
        }
      }
    }
    b(0, 3.06, 0, 1.7, 0.12, 0.44, 0xf5c996);
    glow(stage, x, 2.92, z, 3.5, 2.7, accent, 0.44);
    if (k === 0)
      for (let j = 0; j < 16; j++)
        flat(
          x - 5.62 + j * 0.75,
          2.63,
          z + 5.88,
          0.75,
          0.14,
          1.6,
          j % 2 ? 0xa0392e : 0xd6c6ab,
          0.25,
        );
    if (k === 1) {
      b(0, 8.52, 2, 3.2, 5, 3.2, 0x70695e);
      for (const u of [-1, 0, 1])
        b(u * 0.8, 9.35, 3.65, 0.53, 1.73, 0.11, 0x13181e);
      for (let j = 0; j < 13; j++)
        b(0, 11 + j * 0.32, 2, 4 - j * 0.3, 0.36, 4 - j * 0.3, slate);
      b(0, 15.3, 2, 0.14, 1.8, 0.14, brass);
      b(0, 15.57, 2, 1.13, 0.14, 0.14, brass);
    }
    if (k === 2)
      for (let j = 0; j < 7; j++)
        b(
          2 + j * 0.45,
          1.32,
          5.41,
          0.4,
          0.55,
          0.3,
          j === 2 ? 0x914035 : 0x25445c,
        );
    if (k === 3)
      for (let i = 0; i < 12; i++)
        b(-3.55, 0.23 + i * 0.2, 5.43, 4, 0.17, 0.13, 0x494848);
    if (k === 4) {
      glass(x, 5, z + 5.28, 0.52, 2, 0.13, accent);
      glass(x, 5, z + 5.28, 2, 0.52, 0.13, accent);
      glow(stage, x, 5, z + 5.44, 4, 4, accent, 0.6);
    }
    if (k === 5)
      for (const u of [-5, -1.7, 1.7, 5]) {
        b(u, 1.65, 5.44, 0.48, 3.3, 0.47, stone);
        b(u, 3.16, 5.44, 0.81, 0.3, 0.76, stone);
      }
  }
  // Unlit north quarter. All wall, pier and pew footprints come from village.js.
  const basalt = 0x47474a,
    ash = 0x70685d,
    iron = 0x232226;
  for (const h of town.dark) {
    const { x, z, w, d, k } = h,
      height = k === 6 ? 8 : 4.7;
    for (const [u, v, a, b] of h.shell) {
      box(u, height / 2, v, a, height, b, basalt, true);
      for (const y of [0.24, 3.54, height - 0.15])
        box(u, y, v, a + 0.12, 0.26, b + 0.12, ash);
    }
    for (const side of [-1, 1]) {
      box(
        x,
        height / 2 + 1.25,
        z + (side * d) / 2,
        2.25,
        height - 2.5,
        0.42,
        basalt,
      );
      box(
        x + (side * w) / 2,
        height / 2 + 1.25,
        z,
        0.42,
        height - 2.5,
        2.25,
        basalt,
      );
      for (let u = -w / 2 + 2; u < w / 2; u += 4) {
        if (Math.abs(u) < 1.9) continue;
        const v = z + side * (d / 2 + 0.24);
        box(x + u, 2, v, 1.3, 2.23, 0.09, 0x10141b);
        for (const y of [1.32, 2.12, 2.82])
          flat(x + u, y, v + side * 0.08, 1.65, 0.18, 0.1, wood).rotation.z =
            Math.sin(u + y) * 0.25;
      }
    }
    box(x, height, z, w + 0.96, 0.34, d + 0.9, iron);
    box(x, 0.008, z, w, 0.03, d, 0x343233);
    if (k === 6) continue;
    for (const s of [-1, 1])
      flat(
        x,
        height + 1.07,
        z + s * d * 0.25,
        w + 1,
        0.32,
        d * 0.57,
        slate,
        s * 0.29,
      );
    if (k === 8)
      for (let j = 0; j < 4; j++) {
        const a = j * 1.571 + 0.34;
        flat(
          x + Math.cos(a) * 2,
          5.6 + Math.sin(a) * 2,
          z + d / 2 + 0.56,
          4.2,
          0.39,
          0.2,
          wood,
        ).rotation.z = a;
      }
  }
  for (const [x, z, w, d] of town.pillars) {
    box(x, 4, z, w, 8, d, basalt, true);
    for (const y of [0.22, 0.6, 4.65, 5, 7.3])
      box(x, y, z, w + 0.33, 0.23, d + 0.33, ash);
  }
  for (const [x, z, w, d] of town.pews) {
    box(x, 0.46, z, w, 0.18, d, wood);
    box(x, 0.69, z + 0.22, w, 0.73, 0.11, wood);
    for (const sign of [-1, 1])
      box(x + sign * 1.21, 0.22, z, 0.23, 0.46, 0.54, iron);
  }
  for (const z of [-70, -65, -55, -50]) {
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * (i + 0.5)) / 18;
      flat(
        6 * Math.cos(a),
        4.8 + 3.1 * Math.sin(a),
        z,
        1.15,
        0.62,
        1,
        i % 2 ? ash : basalt,
      ).rotation.z = Math.atan2(3.1 * Math.cos(a), -6 * Math.sin(a));
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 10;
    box(x, 10, -49, 5, 4, 5, basalt);
    box(x, 12, -49, 5.5, 0.46, 5.5, ash);
    for (const u of [-1, 1]) box(x + u, 10, -46.45, 1.14, 2.56, 0.16, iron);
    for (let i = 0; i < 7; i++)
      box(x, 12.4 + i * 0.52, -49, 5 - i * 0.7, 0.57, 5 - i * 0.7, slate);
    for (const z of [-70, -65, -55, -50])
      box(sign * 16.36, 3.37, z, 0.8, 6.74, 1.2, ash);
  }
  for (const z of [-45.72, -73.72]) {
    box(0, 5.27, z, 3.08, 3.08, 0.12, iron);
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      flat(
        1.6 * Math.cos(a),
        5.27 + 1.6 * Math.sin(a),
        z + 0.11,
        0.68,
        0.26,
        0.25,
        ash,
      ).rotation.z = a + Math.PI / 2;
      if (j < 8) flat(0, 5.27, z + 0.09, 3, 0.081, 0.11, basalt).rotation.z = a;
    }
  }
  box(0, 0.035, -60, 2.4, 0.016, 26, 0x481e23);
  box(0, 9.3, -46, 0.33, 3.42, 0.39, iron);
  box(0, 9.84, -46, 2.2, 0.29, 0.39, iron);
  for (const x of [-10, 10])
    placard(stage, x, 1.65, -39, "MONASTÈRE ↑", "#e7d4a9", 1);
  // Twin hinged wooden doors. Only the two leaves move.
  const doors = town.leaves.map(({ x, z, vertical, width }) => {
    const jamb = group(stage, x, 0, z);
    jamb.rotation.y = vertical ? Math.PI / 2 : 0;
    for (const sign of [-1, 1])
      part(jamb, (sign * width) / 2, 1.25, 0, 0.12, 2.5, 0.38, wood);
    part(jamb, 0, 2.44, 0, width + 0.14, 0.12, 0.34, wood);
    batchRigid(jamb);
    const wings = [-1, 1].map((sign) => {
      const wing = group(jamb, (sign * width) / 2, 0, 0),
        u = (-sign * width) / 4;
      part(wing, u, 1.2, 0, width / 2 - 0.022, 2.38, 0.104, 0x61452e);
      for (let j = 1; j < 5; j++)
        part(wing, u * j * 0.4, 1.2, 0, 0.016, 2.33, 0.115, 0x35241c);
      for (const y of [0.35, 1.9])
        part(wing, u, y, 0, width * 0.46, 0.11, 0.14, iron);
      part(wing, u * 1.71, 1.1, 0, 0.12, 0.12, 0.23, brass);
      batchRigid(wing);
      return wing;
    });
    jamb.userData.doorRadius = width + 0.2;
    screens.push({
      ...wall(x, z, vertical ? 0.1 : width, vertical ? width : 0.1, 2.38),
      open: () => Math.abs(wings[0].rotation.y) > 0.001 || !jamb.visible,
    });
    return { jamb, wings, x, z, width };
  });
  const submit = instanceDoors(stage, doors);
  batchRigid(roof);
  roof.children[0].castShadow = true;
  // Dress the existing cover footprints, keeping saved positions and patrols valid.
  function market(x, z, w, d, kind, turn = 0) {
    const base = group(stage, x, 0, z);
    base.rotation.y = turn;
    const block = (...args) => part(base, ...args);
    const rim = 0xbaa990,
      oak = 0x875a38;
    if (kind === "fountain") {
      block(0, 1.27, -0.68, w, 2.54, 0.59, basalt);
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) * 0.7;
        block(u, 1.47, -0.37, 0.68, 1.83, 0.14, i % 2 ? stone : ash);
        block(u, 0.64, 0.87, 0.68, 0.66, 0.23, stone);
      }
      for (const s of [-1, 1]) {
        block(s * 2.15, 1.46, -0.26, 0.43, 2.14, 0.42, basalt);
        block(s * 2.29, 0.49, 0.28, 0.33, 0.84, 1.41, stone);
        block(s * 2.29, 0.95, 0.28, 0.41, 0.13, 1.42, rim);
        block(s * 1.41, 1.6, -0.21, 0.32, 0.32, 0.23, brass).rotation.z = 0.785;
        block(s * 1.41, 1.57, 0.07, 0.11, 0.11, 0.44, iron);
        block(s * 1.41, 1.48, 0.29, 0.12, 0.23, 0.13, iron);
      }
      block(0, 0.29, 0, w, 0.49, d, basalt);
      block(0, 0.53, 0.27, 4.2, 0.03, 0.95, 0x262724);
      block(0, 0.98, 0.85, w, 0.13, 0.32, rim);
      block(0, 2.49, -0.57, 5.12, 0.18, 0.89, rim);
      block(0, 1.77, -0.27, 1.47, 0.69, 0.19, iron);
      block(0, 1.77, -0.14, 0.34, 0.34, 0.13, brass).rotation.z = 0.785;
      block(0, 1.4, 0.05, 0.19, 0.15, 0.68, 0x527767);
      block(0, 1.29, 0.38, 0.2, 0.29, 0.18, 0x527767);
      block(0, 0.79, 0.05, 1.35, 0.2, 0.94, ash);
    } else if (kind === "bench") {
      block(0, 1, -d * 0.36, w, 2, 0.19, wood);
      for (let i = 0; i < 5; i++)
        block(0, 0.53, -0.16 + i * 0.14, w, 0.09, 0.124, oak);
      for (const y of [0.76, 0.95, 1.14])
        block(0, y, -0.24, w, 0.15, 0.08, oak);
      for (const side of [-1, 1]) {
        block(side * w * 0.43, 0.39, 0.09, 0.09, 0.78, 0.62, iron);
        block(side * w * 0.43, 0.81, 0.07, 0.13, 0.07, 0.7, iron);
      }
      block(0, 2.08, 0, w + 0.12, 0.14, d, ash).rotation.x = 0.1;
      block(0.31, 1.58, -0.24, 0.49, 0.56, 0.03, 0xb69d74).rotation.z = 0.11;
      for (let j = 0; j < 4; j++)
        block(0.31, 1.71 - j * 0.08, -0.21, 0.32, 0.034, 0.02, wood);
    } else if (kind === "cart") {
      block(0, 0.57, 0, w - 0.12, 0.2, d - 0.35, wood);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          block(
            0,
            0.73 + i * 0.17,
            side * (d / 2 - 0.23),
            w - 0.12,
            0.14,
            0.08,
            oak,
          );
        for (const x of [-0.65, 0.65]) {
          for (let j = 0; j < 6; j++)
            block(
              x,
              0.46,
              side * (d / 2 - 0.09),
              0.052,
              0.88,
              0.065,
              wood,
            ).rotation.z = (j * Math.PI) / 6;
          block(
            x,
            0.46,
            side * (d / 2 - 0.09),
            0.92,
            0.92,
            0.11,
            iron,
            new T.TorusGeometry(0.45, 0.05, 4, 14),
          );
          block(x, 0.46, side * (d / 2 - 0.09), 0.16, 0.16, 0.17, brass);
        }
      }
      for (const s of [-1, 1]) {
        block(s * 0.55, 1.32, 0, 1.06, 1.32, d - 0.54, s < 0 ? wood : oak);
        for (const a of [-1, 1])
          block(s * 0.55 + a * 0.39, 1.32, 0, 0.09, 1.36, d - 0.48, iron);
      }
    } else {
      block(0, 1, -d * 0.39, w, 2, 0.2, wood);
      block(0, 0.52, 0, w, 1, d, oak);
      for (const h of [0.12, 0.92])
        block(0, h, 0, w + 0.04, 0.1, d + 0.06, iron);
      const n = Math.ceil(w * 2.5);
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) * w) / n - w / 2;
        const tint = i % 2 ? 0xc1aa83 : x > 0 ? 0x823f35 : 0x305b57;
        block(u, 2.26, 0, w / n, 0.09, d + 0.27, tint).rotation.x = 0.19;
        block(
          u,
          2.09 - d * 0.095,
          d / 2 + 0.11,
          w / n,
          0.26 + (i % 3) * 0.04,
          0.07,
          tint,
        );
        block(u, 1.08, 0.12, w / n - 0.025, 0.16, d * 0.54, wood);
        if (i % 3)
          block(u, 1.27, 0.11, 0.24, 0.25, 0.23, i % 2 ? 0x9b622f : 0x555f32);
      }
      for (const s of [-1, 1])
        block(s * (w / 2 - 0.07), 1.51, d * 0.39, 0.13, 1.23, 0.13, wood);
    }
    batchRigid(base);
    base.children[0].castShadow = true;
  }
  for (const [x, z, w, d] of plaza)
    market(x, z, w, d, x < 0 ? "fountain" : "stall");
  for (const [x, z, w, d] of town.cover) {
    if (w >= 3 || w === 2.4) {
      market(
        x,
        z,
        w,
        d,
        w === 3.2 ? "bench" : w === 2.4 ? "cart" : "stall",
        z < -12 ? Math.PI : 0,
      );
      continue;
    }
    box(x, 1.03, z, w, 2.06, d, 0x483b32);
    for (const y of [0.14, 1.02, 1.96])
      box(x, y, z, w + 0.07, 0.11, d + 0.07, 0x211d1a);
    for (const s of [-1, 1])
      box(x + s * w * 0.41, 1.04, z, 0.13, 2.1, d + 0.08, wood);
  }
  const bulbs = [];
  for (const [x, z] of town.lanterns) {
    const sign = Math.sign(x);
    box(x, 2.25, z, 0.22, 4.5, 0.22, slate);
    box(x + sign * 0.44, 3.54, z, 1.13, 0.12, 0.18, slate);
    box(x + sign * 0.9, 3.34, z, 0.57, 0.31, 0.57, slate);
    bulbs.push(glass(x + sign * 0.9, 3.1, z, 0.35, 0.3, 0.35, 0xffcd86));
    glow(stage, x + sign * 0.9, 3.01, z, 2.4, 2.4, 0xffae56, 0.76);
    glow(stage, x, 0.05, z, 6, 6, 0xffac5b, 0.31, true);
    shaft(stage, 0xffac5b)(
      new T.Vector3(x + sign * 0.9, 3, z),
      new T.Vector3(x, 0.04, z),
      2.65,
      0.19,
    );
  }
  for (const side of [-1, 1]) {
    // Wayfinding to the two outer alleys, visible from the deployment area.
    placard(
      stage,
      side * 7.9,
      2.06,
      9.3,
      side < 0 ? "← RUE HAUTE" : "RUE BASSE →",
      "#ffdfa5",
    );
    box(side * 7.9, 1, 9.3, 0.11, 2, 0.11, wood);

    placard(stage, side * 14, 2, -33.5, "ANNEXE  ↑", "#9effdc");
  }
  instanceStatic(stage, bulbs);
  const pool = [0, 1].map(() => {
    const l = new T.PointLight(0xffaf65, 0, 7);
    stage.add(l);
    return l;
  });
  const lights = town.lanterns.concat(town.houses.map((h) => [h.x, h.z]));
  let flicker = 0;
  let last = 0;
  function update(p, time, opened = []) {
    const speed = Math.min(1, Math.max(0, time - last) * 4);
    last = time;
    doors.forEach(({ jamb, wings, x, z }, i) => {
      jamb.visible = Math.hypot(p.x - x, p.z - z) < 36;
      if (!jamb.visible) return;
      wings.forEach((wing, j) => {
        const delta = (opened[i] ? (j ? -1 : 1) * 1.57 : 0) - wing.rotation.y;
        wing.rotation.y += Math.sign(delta) * Math.min(Math.abs(delta), speed);
      });
    });
    if (p.f) return;
    const range = ([x, z]) => (x - p.x) ** 2 + (z - p.z) ** 2;
    lights.sort((a, b) => range(a) - range(b));
    for (const [i, l] of pool.entries()) {
      const [x, z] = lights[i];
      l.position.set(x, 2.74, z);
      l.intensity =
        Math.min(1, Math.max(0, (13 - Math.sqrt(range(lights[i]))) / 4)) * 16;
    }
    if (time > flicker) flicker = time + 11.7;
    for (const { pane, aura, h } of panes)
      pane.visible = aura.visible = !(
        flicker - time < 1.6 && Math.sin(time * 18 + h.k * 2) > 0.12
      );
  }
  return { update, submit };
}
