import * as T from "three";
import { panel } from "./models.js";

// Stable wear independent of game randomness.
function sampler(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function masonry(c, n) {
  const rand = sampler(89);
  c.fillStyle = "#777772";
  c.fillRect(0, 0, n, n);
  for (let row = 0; row < 12; row++) {
    const h = n / 12,
      y = row * h,
      shift = row % 2 ? 54 : 0;
    for (let i = 0; i < 5; i++) {
      const left = (i * n) / 5 + shift,
        w = n / 5 - 2;
      const tint = 198 + Math.floor(rand() * 52);
      const grad = c.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(
        0.09,
        "rgb(" + tint + "," + tint + "," + (tint - 4) + ")",
      );
      grad.addColorStop(
        0.88,
        "rgb(" + (tint - 10) + "," + (tint - 10) + "," + tint + ")",
      );
      grad.addColorStop(1, "#83847f");
      c.fillStyle = grad;
      const chip = rand() * 6;
      for (const x of left + w > n ? [left, left - n] : [left]) {
        c.beginPath();
        c.moveTo(x, y + 3);
        c.lineTo(x + w - chip, y + 1);
        c.lineTo(x + w, y + 2 + chip);
        c.lineTo(x + w, y + h - 3);
        c.lineTo(x + chip, y + h - 1);
        c.lineTo(x, y + h - 4 - chip);
        c.fill();
      }
    }
  }
  for (let j = 0; j < 6200; j++) {
    c.fillStyle = j % 3 ? "#20202123" : "#ffffff73";
    c.fillRect(rand() * n, rand() * n, rand() * 5, rand() * 2);
  }
  for (let j = 0; j < 80; j++) {
    const x = rand() * n,
      y = rand() * n;
    const stain = c.createLinearGradient(x, y, x, y + 80);
    stain.addColorStop(0, "#43342b56");
    stain.addColorStop(1, "#33292700");
    c.fillStyle = stain;
    c.fillRect(x, y, rand() * 12, 80);
  }
}

const iron = 0x1d292f,
  brass = 0xb69b64,
  limestone = 0xbbad97,
  wood = 0x643e27;
const leaf = new T.OctahedronGeometry(0.5);
leaf.setIndex(
  Array.from({ length: leaf.attributes.position.count }, (_, i) => i),
);
const ring = new T.TorusGeometry(0.45, 0.05, 4, 16);
const cap = new T.CylinderGeometry(0.5, 0.46, 1, 8);

// One spatial batch per facade or prop. Trim never changes cover or collision.
export function streetDetails({
  stage,
  group,
  part,
  batchRigid,
  town,
  plaza,
  entry,
  upperX,
  upperW,
}) {
  function trim(x, z, yaw, range, draw) {
    const node = group(stage, x, 0, z);
    node.userData.range = range;
    node.rotation.y = yaw;
    draw((...args) => part(node, ...args));
    batchRigid(node);
  }
  const ivy = (p, x, y, z, n) => {
    const rand = sampler(163 + Math.floor(Math.abs(x * 83)));
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) * 0.5) * 0.136;
      const len = 0.21 + rand() * 0.84;
      p(u, y - len * 0.5, z, 0.018, len, 0.017, 0x444c29).rotation.z = 0.08;
      for (let j = 0; j < len * 8; j++) {
        const s = j % 2 ? 1 : -1;
        p(
          u + s * 0.058,
          y - j * 0.119,
          z + 0.025 + 0.05 * rand(),
          0.144,
          0.245,
          0.072,
          [0x476039, 0x799254, 0x314d37, 0x5b7740][Math.floor(rand() * 4)],
          leaf,
        ).rotation.set(rand() * 0.56, 0.35 * s, s * (0.42 + 0.5 * rand()));
      }
    }
  };
  trim(upperX, 0, 0, 26, (p) => {
    for (const s of [-1, 1]) {
      const x = s * 1.52;
      p(x, 3.8, 1.56, 1.02, 0.37, 0.31, 0x744433, panel);
      p(x, 3.97, 1.56, 1.1, 0.07, 0.39, 0xa27b58);
      ivy(p, x, 4.02, 1.78, 8);
      for (const j of [0, 1, 2])
        p(x + (j - 1) * 0.28, 4.07, 1.54, 0.47, 0.47, 0.37, 0x344c31, leaf);
      for (const y of [3.69, 4.57])
        p(s * 2, y, 1.45, 0.142, 0.144, 0.139, brass, panel);
      for (let i = 0; i < 4; i++) {
        p(
          s * (0.19 + 0.44 * i),
          4.19,
          1.45,
          0.338,
          0.338,
          0.052,
          0x715b3b,
        ).rotation.z = 0.785;
        p(
          s * (0.19 + 0.44 * i),
          4.19,
          1.486,
          0.223,
          0.223,
          0.024,
          iron,
        ).rotation.z = 0.785;
      }
    }
    for (let x = -upperW / 2 + 2; x < upperW / 2 - 1; x += 4) {
      p(x, 5.91, 0.145, 2.88, 0.113, 0.253, limestone);
      for (const s of [-1, 1]) {
        p(x + s * 1.37, 4.96, 0.14, 0.088, 1.78, 0.225, limestone);
        p(x + s * 1.535, 5, 0.101, 0.24, 1.75, 0.066, 0x373f3d);
        for (let i = 0; i < 7; i++)
          p(
            x + s * 1.535,
            4.28 + i * 0.23,
            0.147,
            0.219,
            0.044,
            0.052,
            0x616052,
          );
        p(x + s * 1.066, 4.97, 0.167, 0.246, 1.55, 0.026, 0x705038);
      }
    }
    for (let i = -Math.floor(upperW * 0.62); i <= upperW * 0.62; i++)
      p(i * 0.763, 6.238, 0.09, 0.23, 0.166, 0.21, 0x908679, panel);
  });
  trim(entry, 1.16, 0, 19, (p) => {
    for (const s of [-1, 1]) {
      p(s * 1.46, 1.58, 1.18, 0.098, 2.01, 0.028, 0x92846f);
      p(s * 1.48, 2.56, 1.04, 0.38, 0.066, 0.38, brass);
      p(s * 1.48, 0.33, 1.04, 0.35, 0.08, 0.35, 0x474239);
      p(s * 1.27, 2.55, 1.059, 0.103, 0.779, 0.105, 0x5b4b37).rotation.z =
        -s * 0.77;
      const x = s * 2.08;
      p(x, 1.79, 0.042, 0.37, 0.74, 0.12, iron, panel);
      p(x, 1.82, 0.129, 0.19, 0.39, 0.148, 0xffd18c);
      for (const y of [1.587, 2.052])
        p(x, y, 0.129, 0.326, 0.098, 0.291, 0x655339, panel);
      for (const i of [-1, 1])
        p(x + i * 0.09, 1.82, 0.216, 0.021, 0.41, 0.026, iron);
    }
    for (let j = -5; j <= 5; j++)
      p(j * 0.28, 2.799, 0.874, 0.115, 0.066, 1.01, 0x644938);
  });
  for (const h of town.houses) {
    // Boarded-up display windows face the street. Leave the doorway clear.
    trim(h.x - h.side * 6.168, h.z, (-h.side * Math.PI) / 2, 19, (p) => {
      for (const s of [-1, 1]) {
        const x = s * 3.22;
        p(x, 1.687, 0.01, 1.883, 1.62, 0.06, iron);
        p(x, 1.628, 0.06, 1.697, 1.27, 0.048, 0x33474e);
        for (const y of [0.903, 2.486])
          p(x, y, 0.048, 2.027, 0.157, 0.218, limestone);
        for (const v of [-1, 0, 1]) {
          p(x + 0.85 * v, 1.68, 0.117, 0.072, 1.47, 0.089, iron);
          const plank = p(
            x,
            1.68 + v * 0.36,
            0.167 + v * 0.022,
            1.873,
            0.204,
            0.059,
            v === 0 ? 0x966648 : wood,
          );
          plank.rotation.z = s * 0.163 * Math.cos(h.k + v * 1.81);
          for (const j of [-1, 1])
            p(
              x + j * 0.806,
              plank.position.y + j * 0.806 * Math.sin(plank.rotation.z),
              plank.position.z + 0.038,
              0.044,
              0.044,
              0.022,
              iron,
            );
        }
        ivy(p, x + s * 0.54, 3.08, 0.225, 6);
      }
    });
  }
  // Old brass sundial, carved pilasters and oxidised spouts.
  trim(plaza[0][0], plaza[0][1], 0, 22, (p) => {
    p(0, 1.77, -0.064, 0.87, 0.87, 0.079, brass, ring);
    p(0, 1.77, -0.103, 0.67, 0.085, 0.67, 0x304447, cap).rotation.x =
      Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      p(
        0.292 * Math.sin(a),
        1.77 + 0.292 * Math.cos(a),
        -0.051,
        0.023,
        0.09,
        0.026,
        brass,
      ).rotation.z = -a;
    }
    p(-0.061, 1.914, -0.034, 0.035, 0.288, 0.039, 0xe4cc85).rotation.z = 0.411;
    p(0.096, 1.745, -0.034, 0.218, 0.048, 0.039, 0xe4cc85).rotation.z = -0.24;
    for (const s of [-1, 1]) {
      const x = s * 2.156;
      for (const y of [1.096, 2.211, 2.327])
        p(x, y, -0.248, 0.56, 0.11, 0.521, limestone, panel);
      for (let j = -1; j <= 1; j++)
        p(x + j * 0.107, 1.64, -0.043, 0.044, 0.872, 0.044, 0x6a6860);
      p(s * 1.41, 1.605, -0.089, 0.59, 0.59, 0.104, 0xa48343, ring);
      p(s * 1.41, 1.568, 0.21, 0.173, 0.155, 0.132, 0x517469, cap).rotation.x =
        Math.PI / 2;
      ivy(p, x - s * 0.3, 2.613, -0.082, 6);
      for (let i = 0; i < 3; i++)
        p(s * (i * 0.7 + 0.7), 0.658, 1, 0.491, 0.283, 0.045, 0x676261, panel);
    }
    p(0, 0.66, 1, 0.19, 0.19, 0.049, brass).rotation.z = 0.785;
  });
  for (const [x, z, w, d] of [plaza[1], ...town.cover]) {
    if (w === 2.4) {
      trim(x, z, z < -12 ? Math.PI : 0, 14, (p) => {
        for (const side of [-1, 1]) {
          const u = side * 0.55,
            v = (d - 0.54) / 2 + 0.019;
          for (let j = 0; j < 4; j++)
            p(u, 1.23 + j * 0.239, v, 1.04, 0.016, 0.018, iron);
          p(u, 1.394, v + 0.015, 0.095, 1.335, 0.04, 0xa6754d).rotation.z =
            side * 0.49;
          for (const j of [-1, 1])
            p(u + j * 0.392, 1.667, v + 0.046, 0.039, 0.039, 0.016, brass);
        }
      });
    } else if (w > 3.2) {
      trim(x, z, z < -12 && x !== plaza[1][0] ? Math.PI : 0, 17, (p) => {
        for (let i = 0; i < w * 3; i++) {
          const u = -w * 0.5 + (i + 0.5) / 3;
          p(
            u,
            0.53,
            d * 0.5 + 0.011,
            0.313,
            0.672,
            0.035,
            i % 3 ? wood : 0x805638,
          );
          if (i % 3 === 0) p(u, 1.359, 0.39, 0.19, 0.38, 0.19, 0x6d703b, cap);
          if (i % 3 === 0)
            p(u, 1.558, 0.39, 0.102, 0.136, 0.102, 0x354622, cap);
        }
        for (const s of [-1, 1]) {
          p(
            s * (w / 2 - 0.304),
            1.837,
            d * 0.4,
            0.074,
            0.724,
            0.082,
            wood,
          ).rotation.z = -s * 0.76;
          for (let i = 0; i < 3; i++)
            p(
              s * (w / 2 - 0.551 - i * 0.31),
              1.292,
              0.615,
              0.26,
              0.267,
              0.275,
              i % 2 ? 0xa0562a : 0x936533,
              leaf,
            );
        }
        for (const y of [0.211, 0.84])
          p(0, y, d * 0.5 + 0.044, w, 0.049, 0.061, 0xb19261);
      });
    }
  }
}

// Both sides of all 27 shutters share the same chipped, painted steel.
export function shutterPaint(c, n) {
  const rand = sampler(311);
  const rect = (color, ...args) => {
    c.fillStyle = color;
    c.fillRect(...args);
  };
  const band = (y, h) => {
    c.save();
    c.beginPath();
    c.rect(0, y, n, h);
    c.clip();
    rect("#e7ab4c", 0, y, n, h);
    c.transform(1, 0, -0.8, 1, 0.8 * y, 0);
    for (let i = 0; i < 12; i++) rect("#181f22", i * 51, y, 23, h);
    c.restore();
  };
  const bolt = (x, y) => {
    rect("#101b20", x - 3, y - 3, 7, 9);
    rect("#b0b3a5", x - 3, y - 3, 6, 6);
    rect("#495056", x - 2, y, 4, 3);
  };
  rect("#1c282e", 0, 0, n, n);
  for (const x of [18, 261]) {
    const sheen = c.createLinearGradient(x, 0, x + 231, 0);
    sheen.addColorStop(0, "#465257");
    sheen.addColorStop(0.14, "#7b8782");
    sheen.addColorStop(0.85, "#5b6b70");
    sheen.addColorStop(1, "#303a3e");
    rect(sheen, x, 0, 233, n);
    for (const y of [26, 210, 397]) {
      rect("#26343a", x + 19, y, 195, 103);
      rect("#536165", x + 25, y + 7, 183, 93);
      for (const i of [9, 224]) {
        bolt(x + i, y);
        bolt(x + i, y + 99);
      }
    }
    for (let j = 0; j < 7; j++) {
      rect("#141a1d", x + 40, 41 + j * 11, 151, 7);
      rect("#98a09c", x + 40, 41 + j * 11, 151, 2);
    }
    for (const y of [240, 267]) {
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(x + 116, y);
        c.rotate(sign * 0.39);
        rect("#eee6cd", sign === 1 ? 0 : -56, 0, 56, 11);
        c.restore();
      }
    }
    rect("#18242c", x + 51, 416, 131, 62);
    for (let j = 0; j < 11; j++) rect("#566b72", x + 62 + j * 11, 415, 4, 64);
  }
  band(330, 37);
  band(0, 19);
  for (let i = 0; i < 320; i++) {
    const x = rand() * n,
      y = rand() * n;
    const rust = c.createLinearGradient(x, y, x, y + 78);
    rust.addColorStop(0, i % 3 ? "#472b1a65" : "#24221a65");
    rust.addColorStop(1, "#61331d00");
    rect(rust, x, y, rand() * 8, 82);
  }
  for (let i = 0; i < 11500; i++)
    rect(
      i % 3 ? "#14191c46" : "#b9c9b877",
      rand() * n,
      rand() * n,
      1 + rand() * 3,
      rand() * 2,
    );
}

export function bunkerDetails({
  part,
  group,
  underground,
  batchRigid,
  centers,
  colors,
}) {
  const steel = 0x718189;
  for (let f = 1; f < centers.length; f++) {
    const z = centers[f],
      accent = colors[f - 1];
    // Service equipment sits flush against existing solid concrete.
    const node = group(underground, 0, 0, z);
    node.userData.sector = f;
    const p = (...args) => part(node, ...args);
    function vent(x, y, d, s) {
      p(x, y, d, 1.14, 0.795, 0.057, steel);
      p(x, y, d + s * 0.036, 1.04, 0.714, 0.043, iron);
      for (let j = 0; j < 7; j++)
        p(
          x,
          y + 0.277 - j * 0.091,
          d + s * 0.073,
          1.009,
          0.045,
          0.056,
          0x647376,
        ).rotation.x = 0.32 * s;
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          p(
            x + a * 0.54,
            y + b * 0.367,
            d + s * 0.032,
            0.035,
            0.034,
            0.021,
            brass,
          );
    }
    if (f === 1) vent(-1.815, 1.788, 2.597, 1);
    if (f > 2 && f < 9) {
      vent(0, 1.69, 9.694, -1);
      for (const s of [-1, 1]) {
        p(s * 1.04, 1.84, 9.68, 0.145, 3.18, 0.145, steel, cap);
        for (const y of [0.53, 2.76])
          p(s * 1.04, y, 9.69, 0.193, 0.112, 0.192, iron, cap);
        p(
          s * 1.04,
          1.54,
          9.61,
          0.39,
          0.39,
          0.09,
          s < 0 ? 0xb44624 : accent,
          ring,
        );
        for (let i = 0; i < 3; i++)
          p(s * 1.04, 1.54, 9.6, 0.374, 0.026, 0.057, 0x9e593b).rotation.z =
            (i * Math.PI) / 3;
      }
    }
    if (f === 5) {
      // Three slash marks across the grating in the vivarium.
      for (let i = 0; i < 3; i++)
        p(
          -0.34 + 0.088 * i,
          1.682,
          9.574,
          0.026,
          1.05 - 0.061 * i,
          0.017,
          0x66251d,
        ).rotation.z = 0.28;
    }
    for (const s of [-1, 1]) {
      const x = s * 2.35;
      p(x, 1.632, 0.22, 0.52, 3.24, 0.088, 0x394751);
      for (const y of [0.35, 1.12, 2.03, 2.96]) {
        p(x, y, 0.291, 0.393, 0.104, 0.095, steel);
        p(x, y, 0.347, 0.216, 0.046, 0.023, accent);
      }
      p(x, 1.56, 0.3, 0.403, 0.5, 0.122, iron, panel);
      p(x, 1.628, 0.368, 0.286, 0.149, 0.032, accent);
      for (let j = -1; j < 2; j++)
        p(x + j * 0.087, 1.47, 0.375, 0.047, 0.049, 0.024, steel);
    }
    batchRigid(node);
  }
}
