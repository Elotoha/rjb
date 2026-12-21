import { shadowSize } from "./quality.js";
import * as T from "three";
import { shaft } from "./atmosphere.js";
import { centers, sizeOf, world } from "./sim.js";

// Build the static details once. Only the occupied sector is rendered.
export function haunt({
  underground,
  scene,
  stairs,
  part,
  group,
  glow,
  placard,
  batchRigid,
  tube,
  cube,
  camera,
  ambient,
  sectorColors,
  texture,
}) {
  const levels = [],
    fixtures = [],
    sparks = [],
    casings = [],
    prints = [];
  const beam = new T.SpotLight(0xffefd6, 42, 19, 0.49, 0.63, 1.58);
  beam.castShadow = true;
  beam.shadow.mapSize.set(512, 512);
  beam.shadow.camera.near = 0.11;
  beam.shadow.bias = -0.00044;
  beam.shadow.normalBias = 0.018;
  beam.shadow.autoUpdate = false;
  const direction = new T.Vector3();
  const cones = Array.from({ length: 3 }, () => shaft(underground, 0xb0d5e0));
  const floorHit = new T.Vector3();
  const shaftsOrigin = new T.Vector3();
  const neon = underground.children.filter((n) => n.userData.neon);
  const floorMap = texture(128, (c, n) => {
    c.fillStyle = "#778d97";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 180; i++) {
      c.fillStyle = i % 2 ? "#365f6e" : "#a8b8ba";
      c.fillRect((i * 37) % n, (i * 71) % n, (i % 17) + 6, 0.9);
    }
  });
  floorMap.wrapS = floorMap.wrapT = T.RepeatWrapping;
  floorMap.repeat.set(7, 10);
  const water = new T.Mesh(
    new T.PlaneGeometry(19.9, 19.5),
    new T.MeshPhongMaterial({
      map: floorMap,
      color: 0x305357,
      transparent: true,
      opacity: 0.73,
      specular: 0xddddee,
      shininess: 54,
      bumpMap: floorMap,
      bumpScale: 0.024,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.045, -120);
  water.receiveShadow = true;
  underground.add(water);
  const mistMap = texture(128, (c, n) => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    g.addColorStop(0, "#cfefffaa");
    g.addColorStop(1, "#eaffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
  const wisps = Array.from({ length: 12 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: mistMap,
        opacity: 0.19,
        depthWrite: false,
        transparent: true,
      }),
    );
    underground.add(sprite);
    return sprite;
  });
  for (let f = 1; f <= 9; f++) {
    const z = centers[f],
      root = (levels[f] = group(underground)),
      base = group(root);
    const metal = 0x46525b,
      iron = 0x212327;
    const block = (x, y, d, w, h, l, c, g) =>
      part(base, x, y, z + d, w, h, l, c, g);
    const light = (x, y, d, c, w = 1.2) =>
      glow(root, x, y, z + d, w, w, c, 0.85);
    for (const x of [-6, 0, 6]) {
      const d = z + (f > 2 ? 6 : 4);
      const streak = glow(
        root,
        x,
        0.058,
        d,
        0.86,
        5,
        sectorColors[f - 1],
        0.22,
        true,
      );
      streak.scale.x = 0.67;
    }
    const labels = [
      "",
      "PURGE",
      "ISOLEMENT",
      "CELLULES",
      "ARSENAL",
      "MUE",
      "COLLECTEUR",
      "SILENCE",
      "SURCHAUFFE",
      "LE SEUIL",
    ];
    placard(root, 0, 2.52, z - 7.5, labels[f], "#ffdcac", 1);
    for (const side of [-1, 1]) {
      const x = side * 6;
      // Each entry aisle has a distinct silhouette even in the beam alone.
      if (f === 1) {
        for (const i of [0, 1, 2])
          block(
            side * (2 + i * 0.27),
            2.65,
            2.7,
            0.24,
            5.1,
            0.24,
            i === 1 ? 0x996036 : metal,
            tube,
          ).rotation.x = Math.PI / 2;
      }
      if (f === 3)
        for (let i = 0; i < 6; i++)
          block(
            side * (2.18 + 0.1 * i),
            1.68,
            1.4,
            0.05,
            3.35,
            0.052,
            0x797678,
          );
      if (f === 4)
        for (let i = 0; i < 8; i++)
          block(side * 2.7, 1.38, 1.2 + i * 0.43, 0.24, 2.8, 0.22, 0x555449);
      if (f === 6 || f === 9)
        for (let step of [1.1, 4.5, -1.1, -4.5]) {
          for (let i = 0; i <= 9; i++) {
            const a = (i * Math.PI) / 18;
            block(
              side * 2.63 * Math.cos(a),
              1.14 + 2.12 * Math.sin(a),
              step,
              0.34,
              0.52,
              0.45,
              f === 6 ? 0x344c49 : 0x54443b,
            ).rotation.z = side * a;
          }
          block(
            side * 2.61,
            0.62,
            step,
            0.4,
            1.24,
            0.45,
            f === 6 ? metal : 0x56493a,
          );
          light(side * 2.33, 1.38, step, f === 6 ? 0x57ffe7 : 0xff5810, 0.87);
        }
      if (f === 7) {
        for (let i = 0; i < 13; i++)
          block(
            side * (0.45 + i * 0.17),
            3.12 - (i % 4) * 0.21,
            2.1,
            0.024,
            0.55 + (i % 4) * 0.42,
            0.043,
            iron,
          ).rotation.z = 0.22 * Math.cos(i);
        light(side * 2.65, 0.23, 1.7, 0xb6d5f8, 0.8);
      }
      if (f === 8) {
        for (let j = 0; j < 6; j++) {
          block(side * 2.61, 1.7, 1 + j * 0.41, 0.19, 3.4, 0.21, 0xac4c22);
          light(side * 2.44, 1.43, 1 + j * 0.41, 0xff4811, 1.1);
        }
      }
      if (f === 5)
        for (let i = 0; i < 30; i++)
          block(
            side * (2.19 + 0.23 * Math.sin(i)),
            2.72 - (i % 7) * 0.11,
            0.8 + i * 0.13,
            0.18,
            0.79,
            0.09,
            0x507138,
          ).rotation.z = 0.52 * Math.sin(i * 3);
      if (f === 1 || f === 6) {
        for (let j = 0; j < 3; j++) {
          block(
            side * (8.8 + j * 0.42),
            2.6,
            0.1,
            0.38,
            18,
            0.38,
            j === 1 ? 0x805034 : metal,
            tube,
          ).rotation.x = Math.PI / 2;
          for (let a = -8; a <= 8; a += 4)
            block(
              side * (8.8 + j * 0.42),
              2.6,
              a,
              0.43,
              0.13,
              0.43,
              iron,
              tube,
            ).rotation.x = Math.PI / 2;
        }
        if (f === 6)
          for (let a = -9; a < 10; a += 0.36)
            block(side * 2, 0.07, a, 0.55, 0.09, 0.13, metal);
      }
      if (f === 2)
        for (const d of [-6, 6]) {
          block(side * 9, 1.36, d, 1, 2.6, 1, 0x366a68, tube);
          for (const y of [0.23, 2.6])
            block(side * 9, y, d, 1.18, 0.27, 1.18, iron, tube);
          light(side * 8.46, 1.4, d, 0x36ffba, 1.5);
        }
      if (f === 3)
        for (let j = 0; j < 52; j++)
          block(side * 8.1, 1.65, -7 + j * 0.27, 0.062, 3.3, 0.062, metal);
      if (f === 4)
        for (const d of [-3, 3]) {
          block(x, 1.5, d + 0.3, 1.93, 2.1, 0.09, iron);
          for (let j = 0; j < 4; j++) {
            block(x - 0.66 + j * 0.43, 1.54, d + 0.4, 0.09, 1.4, 0.11, metal);
            block(
              x - 0.66 + j * 0.43,
              1.1,
              d + 0.43,
              0.19,
              0.52,
              0.11,
              0x593e25,
            );
          }
        }
      if (f === 5 || f === 7)
        for (let j = 0; j < 36; j++) {
          let l = 0.3 + ((j * 13) % 21) / 12;
          block(
            side * (1.9 + ((j * 11) % 21) / 3),
            3.37 - l / 2,
            ((j * 7) % 19) - 9,
            0.055,
            l,
            0.061,
            f === 5 ? 0x325d2d : iron,
          ).rotation.z = 0.15 * Math.sin(j);
          if (f === 5)
            block(
              x + (j % 8) * 0.45,
              3 - l,
              ((j * 7) % 19) - 9,
              0.13,
              0.47,
              0.12,
              0x4c732e,
            ).rotation.z = j;
        }
      if (f === 7)
        for (let j = 0; j < 10; j++)
          block(x, 1.4, 5.3 + j * 0.02, 3, 0.14, 0.08, 0x674633).rotation.z =
            j * 0.32;
      if (f === 8)
        for (const d of [-4, 4]) {
          block(x, 1.68, d, 2, 3.4, 2, iron, tube);
          for (let j = 0; j < 12; j++)
            block(
              x,
              0.21 + j * 0.26,
              d,
              2.1,
              0.12,
              2.1,
              j % 2 ? 0xa9441f : metal,
              tube,
            );
          for (let j = -1; j < 2; j++) light(x, 1.5, d + j, 0xff3c00, 3);
        }
      if (f === 9) {
        for (const d of [-5, -2, 2, 5])
          for (let i = 0; i < 7; i++)
            block(
              side * 8,
              0.26 + i * 0.5,
              d,
              1.22,
              0.47,
              1.22,
              i % 2 ? 0x4a3733 : 0x403537,
              tube,
            );
        for (let j = 0; j < 19; j++) {
          const u = side * (1.7 + 0.3 * (j % 3)),
            d = ((j * 7) % 17) - 8,
            h = 0.1 + (j % 6) * 0.04;
          block(u, h / 2, d, 0.072, h, 0.072, 0xeab77e, tube);
          light(u, h, d, 0xff6d10, 0.43);
        }
      }
    }
    if (f === 9)
      placard(root, 0, 1.7, z - 9.6, "NE TE RETOURNE PAS", "#ff9748", 1);
    batchRigid(base);
    for (const m of base.children) m.castShadow = m.receiveShadow = true;
  }
  for (const o of world(0, "solo").props) {
    const root = group(levels[o.f], o.x, 0, o.z),
      { w, h, d } = o;
    fixtures.push(root);
    const box = (x, y, z, a, b, c, k, g) => part(root, x, y, z, a, b, c, k, g);
    if (o.kind === "vault") {
      box(0, 2, 0, w, 2.88, d, 0x152832);
      glow(root, 0.36, 0.33, 0, 0.7, 0.7, 0xb487ff, 0.7);
      glow(levels[7], -13, 1, -135, 3, 2, 0xb587ff, 0.53);
      placard(levels[7], -13, 1.72, -137.7, "RÉSERVE 07", "#ddaaff", 1);
    } else if (o.kind === "duct") {
      box(0, 1.98, 0, 3, 2.86, 1.4, 0x26373e);
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          box(i, 0.24, side * 0.63, 0.065, 0.51, 0.047, 0x987754);
        glow(root, 1.4, 0.33, side * 0.52, 0.5, 0.5, 0xc086ff, 0.88);
      }
      glow(root, 0, 0.26, 0, 0.43, 0.43, 0xdfa6ff, 1);
    } else if (o.kind === "table") {
      box(0, 0.73, 0, w, 0.28, d, 0x45444c);
      for (const x of [-1, 1])
        for (const z of [-0.5, 0.5])
          box(x, 0.3, z, 0.065, 0.6, 0.065, 0x30383a);
    } else if (o.kind === "glass") {
      const m = box(0, h / 2, 0, w, h, d, 0x64ceef);
      m.material = new T.MeshPhongMaterial({
        transparent: true,
        opacity: 0.28,
        color: 0x7abde0,
        specular: 0xffffff,
      });
      for (const y of [0.16, 1.42, 2.48])
        box(0, y, 0, w, 0.059, d + 0.02, 0xb6d5dc);
    } else if (o.kind === "drum") {
      box(0, h / 2, 0, w, h, w, 0x9e2f1e, tube);
      for (const y of [0.1, 0.74, 1.25])
        box(0, y, 0, w + 0.03, 0.07, w + 0.03, 0xdd9c45, tube);
    } else {
      box(0, 1.45, 0, w, 0.9, d, 0x553f38);
      for (const z of [-0.19, 0, 0.19])
        box(-0.13, 1.5, z, 0.04, 0.48, 0.1, 0xd99029);
      glow(root, -0.18, 1.8, 0, 0.41, 0.42, 0xff4422, 0.91);
    }
    batchRigid(root);
    for (const m of root.children) if (m.isMesh) m.castShadow = true;
  }
  const pools = [casings, sparks, prints];
  let cycle = 0,
    walk = 0,
    foot = 1,
    blink = 0,
    nextBlink = 0;
  function pooled(pool, parent, count, x, y, z, c) {
    let m;
    if (pool.length >= count) {
      m = pool.shift();
      parent.add(m);
      m.material.color.setHex(c);
    } else {
      m = new T.Mesh(cube, new T.MeshBasicMaterial({ color: c }));
      parent.add(m);
    }
    pool.push(m);
    m.position.set(x, y, z);
    m.visible = true;
    return m;
  }
  const pick = (f) => (f === -1 ? stairs : f ? underground : scene);
  return {
    lit: true,
    reset() {
      this.lit = true;
      walk = 0;
      for (const pool of pools) for (const m of pool) m.visible = false;
    },
    track(p, d, a) {
      if (p.trip || !(p.f === 6 || (!p.f && p.z > 1))) return;
      walk += d;
      if (walk < 0.54 * sizeOf(p)) return;
      walk = 0;
      foot *= -1;
      const m = pooled(
        prints,
        pick(p.f),
        44,
        p.x + 0.11 * foot * Math.cos(a),
        p.f ? 0.052 : 0.034,
        p.z + 0.11 * foot * Math.sin(a),
        0x152125,
      );
      m.rotation.y = -a;
      m.scale.set(0.11, 0.006, 0.26).multiplyScalar(sizeOf(p));
    },
    shell(e, a) {
      const m = pooled(
        casings,
        pick(e.f),
        30,
        e.x + 0.24 * Math.cos(a),
        1.33 + e.y,
        e.z + 0.24 * Math.sin(a),
        0xac7937,
      );
      m.scale.set(0.023, 0.026, 0.067);
      m.userData.v = new T.Vector3(1.7 * Math.cos(a), 1.45, 1.7 * Math.sin(a));
    },
    burst(e) {
      for (let i = 0; i < 16; i++) {
        const m = pooled(
          sparks,
          pick(e.f),
          42,
          e.x,
          e.y || 1.46,
          e.z,
          e.k === "glass" ? 0xade7ff : 0xffae38,
        );
        m.scale.set(0.019, 0.065, 0.017);
        m.userData.v = new T.Vector3(
          (Math.random() - 0.5) * 4,
          Math.random() * 4,
          (Math.random() - 0.5) * 4,
        );
      }
    },
    frame(state, p, dt, t, resolution, mode, clearance, quality) {
      const f = p.trip?.stairs ? -1 : p.f,
        sector = f > 0 ? f : 1,
        root = pick(f);
      const refresh = root !== beam.parent || !beam.intensity;
      if (root !== beam.parent) root.add(beam, beam.target);
      camera.getWorldDirection(direction);
      beam.position.copy(camera.position);
      beam.target.position.copy(camera.position).add(direction);
      beam.intensity =
        this.lit && mode !== "intro"
          ? Math.min(p.tiny ? 7 : 29, 3.8 * clearance ** 1.58)
          : 0;
      if (beam.intensity) {
        shadowSize(beam, [256, 384, 512, 1024][quality]);
        if (refresh || ++cycle % [5, 3, 2, 1][quality] === 0)
          beam.shadow.needsUpdate = true;
      }
      for (let i = 1; i <= 9; i++) levels[i].visible = i === sector;
      let power = [1, 0.72, 0.95, 0.49, 0.65, 0.56, 0.47, 0.09, 0.87, 0.29][
        sector
      ];
      for (const [i, o] of (state.props || []).entries()) {
        const obj = fixtures[i];
        obj.visible = !o.broken;
        obj.scale.setScalar(sizeOf(o));
        if (o.f === sector && o.kind === "fuse" && o.broken) power = 0.055;
      }
      if (t > nextBlink && f > 0) {
        blink = t + 0.41;
        nextBlink = t + 4 + Math.random() * 11;
      }
      if (t < blink && Math.sin(t * 23) > 0.05) power *= 0.09;
      for (const [i, cone] of cones.entries()) {
        const x = (i - 1) * 6,
          z = centers[sector] + (sector > 2 ? 6 : 4);
        shaftsOrigin.set(x, 3.2, z);
        floorHit.set(x + 0.38, 0.08, z - 0.6);
        cone(
          shaftsOrigin,
          (i === 2 && [3, 6, 7].includes(f)) ||
            resolution < 0.75 ||
            power < 0.12
            ? shaftsOrigin
            : floorHit,
          1.94,
          0.18 * power,
        );
      }
      for (const m of neon)
        if (m.visible)
          m.material.color.setHex(
            power < 0.18 ? 0x151b21 : sectorColors[sector - 1],
          );
      ambient.intensity = 0.19 + power * 0.54;
      underground.fog.density = [
        0, 0.081, 0.055, 0.091, 0.063, 0.1, 0.11, 0.14, 0.09, 0.105,
      ][sector];
      underground.fog.color.setHex(
        [
          0, 0x101a22, 0x102326, 0x0b0d16, 0x241815, 0x0d1b14, 0x0b1c19,
          0x040608, 0x311008, 0x18090a,
        ][sector],
      );
      water.visible = sector === 6;
      floorMap.offset.x = t * 0.026;
      wisps.forEach((m, i) => {
        m.visible = f > 0 && i < (resolution < 0.75 ? 5 : 12);
        if (!m.visible) return;
        m.position.set(
          ((i % 3) - 1) * 6 + Math.sin(t * 0.38 + i),
          0.32 + 0.25 * Math.sin(t * 0.7 + i),
          centers[f] + ((i * 7) % 17) - 8,
        );
        m.scale.set(6, 1 + Math.sin(t * 0.54 + i) * 0.5, 1);
      });
      for (const pool of [sparks, casings])
        for (const m of pool) {
          const v = m.userData.v;
          if (!m.visible || !v) continue;
          v.y -= dt * 10;
          m.position.addScaledVector(v, dt);
          m.rotation.x += dt * 13;
          if (m.position.y < 0.03) {
            m.position.y = 0.03;
            m.userData.v = null;
            m.rotation.x = 0;
            if (pool === sparks) m.visible = false;
          }
        }
      return power;
    },
  };
}
