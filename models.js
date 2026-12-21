import * as T from "three";

// Profiles run up the local Y axis. Split the bevels from the flat panels
// so the edges catch light even in the low-resolution profiles.
function profile(rows, cut) {
  const pos = [],
    uv = [],
    ids = [];
  const rings = rows.map(([y, w, d, z = 0]) =>
    [
      [cut, 1],
      [1, cut],
      [1, -cut],
      [cut, -1],
      [-cut, -1],
      [-1, -cut],
      [-1, cut],
      [-cut, 1],
    ].map(([u, v]) => [u * w * 0.5, y, z + v * d * 0.5]),
  );
  function face(points, cap = false) {
    const start = pos.length / 3;
    for (const [i, p] of points.entries()) {
      pos.push(...p);
      if (cap) uv.push(p[0] + 0.5, p[2] + 0.5);
      else uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0);
      if (i >= 2) ids.push(start, start + i - 1, start + i);
    }
  }
  face([...rings[0]].reverse(), true);
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i];
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      face([a[j], a[k], b[k], b[j]]);
    }
  }
  face(rings[rings.length - 1], true);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ids);
  g.computeVertexNormals();
  return g;
}
export const panel = profile(
  [
    [-0.5, 0.84, 0.83],
    [-0.37, 1, 1],
    [0.37, 1, 1],
    [0.5, 0.84, 0.83],
  ],
  0.73,
);
panel.userData.boxProxy = true;
const helmet = profile(
  [
    [-0.5, 0.99, 1],
    [-0.19, 1, 0.97],
    [0.26, 0.86, 0.82, 0.04],
    [0.5, 0.54, 0.51, 0.06],
  ],
  0.44,
);
const canine = profile(
  [
    [-0.5, 0.9, 0.98],
    [-0.14, 1, 1],
    [0.24, 0.5, 0.5, 0.13],
    [0.5, 0.09, 0.08, 0.28],
  ],
  0.35,
);
const filter = new T.CylinderGeometry(0.45, 0.5, 1, 8);
const shell = 0x222b30,
  steel = 0x929e97,
  seam = 0x10191e;
export function near(part, level = 0) {
  return (...args) => {
    const mesh = part(...args);
    mesh.userData.lastTier = level;
    return mesh;
  };
}

export function fieldKit(part, body, head, heavy, cloth, trim) {
  const mid = near(part, 1),
    fine = near(part);
  const w = heavy ? 0.454 : 0.379;
  mid(
    head,
    0,
    0.14,
    0.006,
    w,
    0.208,
    w * 1.1,
    heavy ? 0x454941 : cloth,
    helmet,
  );
  mid(head, 0, 0.067, -0.033, w + 0.012, 0.036, w * 1.08, shell, panel);
  mid(head, 0, 0.125, 0.211, 0.176, 0.085, 0.047, seam, panel);
  fine(head, 0, 0.125, 0.236, 0.134, 0.021, 0.007, trim);
  mid(head, 0, -0.076, -0.182, 0.166, 0.151, 0.117, 0x354142, helmet);
  for (const s of [-1, 1]) {
    mid(
      head,
      s * 0.107,
      -0.09,
      -0.191,
      0.094,
      0.084,
      0.094,
      seam,
      filter,
    ).rotation.set(Math.PI / 2, -0.12, s * 0.53);
    fine(
      head,
      s * 0.131,
      -0.096,
      -0.225,
      0.083,
      0.018,
      0.083,
      steel,
      filter,
    ).rotation.set(Math.PI / 2, -0.12, s * 0.53);
    fine(
      head,
      s * 0.138,
      -0.096,
      -0.237,
      0.065,
      0.016,
      0.065,
      shell,
      filter,
    ).rotation.set(Math.PI / 2, -0.12, s * 0.53);
    fine(head, s * 0.192, 0.003, 0.022, 0.038, 0.127, 0.095, 0x616454, panel);
    fine(
      head,
      s * 0.214,
      0.001,
      0.02,
      0.018,
      0.061,
      0.061,
      shell,
      filter,
    ).rotation.z = Math.PI / 2;
    mid(
      head,
      s * 0.084,
      0.019,
      heavy ? -0.239 : -0.194,
      0.126,
      0.046,
      0.017,
      heavy ? 0xd6853a : 0x936031,
      panel,
    ).rotation.z = s * 0.09;
    fine(
      head,
      s * 0.084,
      0.026,
      heavy ? -0.249 : -0.204,
      0.1,
      0.009,
      0.006,
      0xffd697,
    ).rotation.z = s * 0.09;
    mid(
      body,
      s * 0.188,
      1.42,
      0.09,
      0.086,
      0.25,
      0.261,
      0x394135,
      panel,
    ).rotation.z = -s * 0.18;
    mid(body, s * 0.202, 1.19, 0.224, 0.098, 0.247, 0.131, shell, panel);
    fine(body, s * 0.205, 1.245, 0.23, 0.112, 0.069, 0.147, 0x666a55, panel);
    fine(body, s * 0.205, 1.248, 0.306, 0.025, 0.039, 0.013, trim);
    for (const y of [1.035, 1.39]) {
      fine(body, s * 0.135, y, 0.31, 0.053, 0.054, 0.021, steel);
      fine(body, s * 0.135, y, 0.323, 0.032, 0.031, 0.011, seam);
    }
    const z = heavy ? -0.311 : -0.245;
    mid(body, s * 0.131, 1.154, z, 0.124, 0.159, 0.059, 0x414c46, panel);
    fine(body, s * 0.131, 1.2, z - 0.033, 0.112, 0.042, 0.016, 0x666c5a);
    fine(body, s * 0.131, 1.157, z - 0.038, 0.027, 0.071, 0.016, seam);
  }
  // The face of the pack is visible on a stealth approach from behind.
  mid(body, 0, 1.119, 0.292, 0.315, 0.195, 0.095, 0x333e39, panel);
  mid(body, 0, 1.164, 0.338, 0.299, 0.053, 0.014, 0x657062);
  mid(body, 0, 1.36, 0.274, 0.251, 0.098, 0.07, shell, panel);
  for (const s of [-1, 1]) {
    fine(body, s * 0.084, 1.105, 0.348, 0.034, 0.081, 0.017, seam);
    fine(body, s * 0.084, 1.128, 0.357, 0.043, 0.028, 0.012, steel);
    mid(body, s * 0.043, 1.36, 0.314, 0.103, 0.018, 0.009, trim).rotation.z =
      s * 0.36;
  }
  mid(body, -0.178, 1.479, 0.202, 0.085, 0.168, 0.075, shell, panel);
  fine(body, -0.178, 1.62, 0.202, 0.012, 0.21, 0.012, seam);
  for (let i = 0; i < 4; i++) {
    fine(head, 0, -0.043 - i * 0.019, -0.242, 0.077, 0.009, 0.008, seam);
    fine(body, -0.178, 1.448 + i * 0.018, 0.245, 0.051, 0.007, 0.012, steel);
  }
}
export function armouredLimbs(part, side, arm, leg, shin, trim) {
  const mid = near(part, 1),
    fine = near(part);
  mid(arm, side * 0.074, -0.068, 0, 0.077, 0.179, 0.235, 0x414c48, panel);
  fine(arm, side * 0.116, -0.053, 0, 0.012, 0.042, 0.138, trim);
  fine(arm, side * 0.116, -0.099, 0, 0.012, 0.018, 0.138, trim);
  mid(leg, side * 0.139, -0.132, 0, 0.049, 0.09, 0.174, 0x616652, panel);
  fine(leg, side * 0.169, -0.145, 0, 0.012, 0.052, 0.054, seam);
  mid(shin, 0, -0.028, -0.116, 0.153, 0.144, 0.059, 0x4c5956, panel);
  for (const y of [-0.093, -0.222])
    fine(shin, 0, y, 0, 0.178, 0.035, 0.211, 0x424945, panel);
}

export function muzzle(part, body, jaw, y, z, r, length, bat) {
  const mid = near(part, 1),
    fine = near(part);
  const nose = z - r * 0.585 - length * 0.49;
  mid(
    body,
    0,
    y - r * 0.098,
    nose,
    r * 0.39,
    r * 0.196,
    r * 0.164,
    0x201c20,
    helmet,
  );
  for (const s of [-1, 1]) {
    fine(
      body,
      s * r * 0.102,
      y - r * 0.083,
      nose - r * 0.078,
      r * 0.077,
      r * 0.056,
      r * 0.032,
      0x09090c,
      panel,
    ).rotation.z = s * 0.38;
    mid(
      body,
      s * r * 0.124,
      y - r * 0.202,
      nose + r * 0.13,
      r * 0.26,
      r * 0.152,
      r * 0.298,
      bat ? 0x654054 : 0x795e50,
      helmet,
    ).rotation.z = s * 0.24;
    mid(
      body,
      s * r * 0.152,
      y - r * 0.326,
      nose + r * 0.134,
      r * 0.093,
      r * 0.32,
      r * 0.108,
      0xe3d1a4,
      canine,
    ).rotation.x = Math.PI - 0.32;
    for (let j = 0; j < 3; j++) {
      fine(
        body,
        s * r * (0.045 + j * 0.088),
        y - r * 0.263,
        nose + r * (0.036 + j * 0.099),
        r * 0.04,
        r * 0.105,
        r * 0.063,
        0xdac499,
        canine,
      ).rotation.x = Math.PI;
      mid(
        body,
        s * r * (0.33 + j * 0.065),
        y - r * (0.16 + j * 0.07),
        z - r * (0.27 - j * 0.11),
        r * 0.21,
        r * 0.56,
        r * 0.213,
        j === 1 ? 0x655052 : 0x352930,
        canine,
      ).rotation.set(2.31, 0, -s * 0.59);
    }
    fine(
      jaw,
      s * r * 0.113,
      -r * 0.026,
      -length * 0.77,
      r * 0.075,
      r * 0.158,
      r * 0.072,
      0xe9cc9d,
      canine,
    );
  }
}
export function scales(part, head, jaw) {
  const mid = near(part, 1),
    fine = near(part);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      mid(
        head,
        s * (0.064 + j * 0.056),
        0.188 + j * 0.012,
        -0.705 + j * 0.048,
        0.122,
        0.122,
        0.198,
        j % 2 ? 0x51534a : 0x3e4845,
        helmet,
      ).rotation.set(0.4, s * 0.37, s * 0.45);
      fine(
        head,
        s * (0.051 + j * 0.049),
        -0.051,
        -0.741 + j * 0.024,
        0.037,
        0.119,
        0.047,
        0xcac1a3,
        canine,
      ).rotation.x = Math.PI - 0.31;
      mid(
        jaw,
        s * (0.082 + j * 0.039),
        -0.057,
        -0.615 + j * 0.049,
        0.105,
        0.099,
        0.098,
        0x4d5045,
        helmet,
      ).rotation.y = -s * 0.27;
    }
    mid(
      head,
      s * 0.31,
      0.234,
      -0.395,
      0.102,
      0.41,
      0.154,
      0x626055,
      canine,
    ).rotation.set(0.92, 0, -s * 0.45);
    fine(head, s * 0.233, 0.119, -0.727, 0.019, 0.012, 0.008, 0xffe399);
  }
}

// Mipmapped, local UVs so the pattern follows the fabric during animation.
export function fabric(c, n, fur = false) {
  let seed = 127;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "#f1f0eb";
  c.fillRect(0, 0, n, n);
  if (fur) {
    for (let i = 0; i < 4600; i++) {
      const x = rand() * n,
        y = rand() * n;
      c.strokeStyle = i % 3 ? "#25161b36" : "#fff7dd73";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.sin(y * 0.04) * 8, y + 6 + rand() * 19);
      c.stroke();
    }
  } else {
    for (let i = 0; i < 135; i++) {
      let x = Math.floor(rand() * 64) * 4,
        y = Math.floor(rand() * 64) * 4;
      c.fillStyle = ["#494b435f", "#3a414945", "#b5a79878", "#ffffffe0"][i % 4];
      for (let j = 0; j < 7; j++) {
        c.fillRect(x, y, 4 + Math.floor(rand() * 5) * 4, 8);
        x += Math.floor(rand() * 5 - 2) * 4;
        y += Math.floor(rand() * 3 - 1) * 4;
      }
    }
    for (let i = 0; i < n; i += 3) {
      c.fillStyle = "#241c1c19";
      c.fillRect(i, 0, 1, n);
      c.fillRect(0, i, n, 1);
    }
  }
}

export function tailoredSuit(part, head, body) {
  const mid = near(part, 1),
    fine = near(part);
  mid(head, 0, 0.022, -0.175, 0.07, 0.017, 0.02, 0xc3a77c);
  for (const s of [-1, 1]) {
    mid(
      head,
      s * 0.071,
      0.012,
      -0.166,
      0.109,
      0.063,
      0.029,
      0x151c24,
      panel,
    ).rotation.y = -s * 0.18;
    fine(head, s * 0.071, 0.039, -0.181, 0.097, 0.007, 0.006, 0xdac6a0);
    mid(head, s * 0.138, 0.021, -0.08, 0.015, 0.013, 0.157, 0x967f52);
    mid(head, s * 0.127, 0.069, -0.047, 0.048, 0.118, 0.109, 0x47312b, helmet);
    mid(
      body,
      s * 0.092,
      1.43,
      -0.195,
      0.089,
      0.144,
      0.034,
      0x291e28,
      panel,
    ).rotation.z = s * 0.48;
    mid(
      body,
      s * 0.042,
      1.449,
      -0.193,
      0.046,
      0.09,
      0.024,
      0xf5ebda,
      panel,
    ).rotation.z = -s * 0.59;
    mid(body, s * 0.184, 1.062, -0.131, 0.108, 0.023, 0.023, 0x241921);
  }
  mid(body, 0, 1.424, -0.202, 0.059, 0.054, 0.021, 0x935025, panel);
  for (let i = 0; i < 3; i++)
    fine(
      body,
      0,
      1.154 - i * 0.07,
      -0.162,
      0.018,
      0.018,
      0.01,
      0xbb976a,
      panel,
    );
}

export function gloves(part, hand, sleeve, glove) {
  // Reinforced thumb and layered wrist closure.
  part(
    hand,
    -0.045,
    -0.024,
    0.047,
    0.044,
    0.031,
    0.083,
    glove,
    panel,
  ).rotation.set(0.4, 0.27, 0);
  for (let j = 0; j < 3; j++)
    part(
      hand,
      -0.043,
      -0.021 - j * 0.004,
      0.049 + j * 0.009,
      0.046,
      0.034,
      0.003,
      0x47535b,
      panel,
    ).rotation.set(0.4, 0.27, 0);
  part(
    hand,
    0.033,
    -0.099,
    0.123,
    0.149,
    0.061,
    0.084,
    shell,
    panel,
  ).rotation.set(0.32, 0.33, 0);
  part(
    hand,
    0.035,
    -0.094,
    0.124,
    0.152,
    0.048,
    0.061,
    0x47515b,
    panel,
  ).rotation.set(0.32, 0.33, 0);
  part(
    hand,
    0.013,
    -0.064,
    0.124,
    0.062,
    0.015,
    0.05,
    seam,
    panel,
  ).rotation.set(0.32, 0.33, 0);
  for (let i = 0; i < 3; i++)
    part(
      hand,
      0.021 + i * 0.003,
      -0.065,
      0.148 + i * 0.01,
      0.12,
      0.038,
      0.007,
      i === 1 ? sleeve : 0x263344,
      panel,
    ).rotation.set(0.32, 0.33, 0);
}

export function receiver(part, hand, slide, k, barrel) {
  const pistol = k < 2,
    gun = pistol ? slide : hand;
  const trim =
    k === 5
      ? 0xc477ff
      : k === 6
        ? 0x42ebff
        : k === 4
          ? 0xf1933c
          : k === 3
            ? 0xc7ac70
            : 0x94bbbd;
  if (pistol) {
    part(gun, 0, 0.042, 0.049, 0.067, 0.048, 0.011, shell, panel);
    part(gun, 0, 0.042, 0.055, 0.049, 0.037, 0.005, seam, panel);
    barrel(gun, 0, 0.046, 0.059, 0.018, 0.006, steel);
    barrel(gun, 0, 0.046, 0.063, 0.011, 0.004, seam);
    part(
      gun,
      0,
      0.068,
      0.052,
      0.022,
      0.005,
      0.006,
      k === 0 ? 0x63efd0 : 0xe79542,
    );
    for (const s of [-1, 1]) {
      part(gun, s * 0.022, 0.088, 0.044, 0.017, 0.02, 0.005, 0x586776, panel);
      part(gun, s * 0.022, 0.09, 0.048, 0.008, 0.008, 0.004, 0x83ffcc);
      part(gun, s * 0.037, 0.047, -0.077, 0.003, 0.018, 0.074, 0x26323b, panel);
      part(gun, s * 0.039, 0.049, -0.079, 0.002, 0.003, 0.053, trim);
    }
    for (let i = 0; i < 5; i++)
      part(
        gun,
        -0.039,
        0.042,
        -0.011 + i * 0.01,
        0.003,
        0.037,
        0.004,
        steel,
      ).rotation.x = 0.24;
    if (!k)
      for (let i = 0; i < 5; i++)
        barrel(
          hand,
          0,
          0.05,
          -0.28 - i * 0.034,
          0.062,
          0.003,
          i === 0 ? 0xbd9e72 : steel,
        );
  } else {
    const w = k === 2 ? 0.094 : k === 3 ? 0.14 : 0.158;
    part(hand, 0, 0.026, 0.076, w * 0.78, 0.082, 0.022, shell, panel);
    part(hand, 0, 0.026, 0.088, w * 0.59, 0.06, 0.008, seam, panel);
    for (let j = 0; j < 4; j++)
      part(
        hand,
        0,
        0.009 + j * 0.011,
        0.093,
        w * 0.43,
        0.005,
        0.004,
        j === 3 ? trim : 0x485561,
      );
    for (const s of [-1, 1]) {
      barrel(hand, s * w * 0.415, 0.067, 0.067, 0.013, 0.009, steel);
      part(
        hand,
        s * w * 0.501,
        0.023,
        -0.026,
        0.007,
        0.037,
        0.112,
        shell,
        panel,
      );
      part(hand, s * w * 0.532, 0.03, -0.027, 0.004, 0.006, 0.068, trim);
      if (k === 2) {
        part(
          hand,
          s * 0.026,
          0.105,
          0.026,
          0.011,
          0.031,
          0.036,
          0x323d46,
          panel,
        );
        part(hand, s * 0.026, 0.112, 0.045, 0.006, 0.007, 0.003, 0xffb779);
      } else {
        part(
          hand,
          s * 0.038,
          0.159,
          -0.118,
          0.015,
          0.045,
          0.038,
          0x45535e,
          panel,
        ).rotation.z = s * 0.34;
        part(hand, s * 0.042, 0.125, -0.099, 0.006, 0.015, 0.004, trim);
      }
    }
    if (k === 2)
      for (let i = 0; i < 9; i++)
        part(hand, 0, 0.094, -0.028 - i * 0.031, 0.058, 0.005, 0.011, 0x46525b);
  }
}
