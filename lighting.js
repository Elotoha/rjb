import * as T from "three";

// Static diffuse illumination in linear colour space, computed once per
// mission. The flashlight, alert lights and shadows remain dynamic.
export function bakeLights(geometry, lights) {
  const { position, normal } = geometry.attributes;
  const values = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    for (const lamp of lights) {
      const dx = lamp.x - x,
        dy = lamp.y - y,
        dz = lamp.z - z;
      const r2 = dx * dx + dy * dy + dz * dz;
      if (r2 >= 36) continue;
      const facing =
        dx * normal.getX(i) + dy * normal.getY(i) + dz * normal.getZ(i);
      if (facing <= 0) continue;
      const gain = Math.min(
        2.4,
        (12 * facing * (1 - (r2 / 36) ** 2) ** 2) /
          Math.pow(Math.max(0.45, r2), 1.5),
      );
      const c = lamp.color;
      values[3 * i] += gain * c.r;
      values[3 * i + 1] += gain * c.g;
      values[3 * i + 2] += gain * c.b;
    }
  }
  geometry.setAttribute("bakedLight", new T.BufferAttribute(values, 3));
}

// Per-texel pools of warm light across the cobbles. The plane spans
// [-38,38] x [-78,16], and its tiling albedo has a separate UV transform.
export function streetLightMap(lanterns) {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  for (const [x, z] of lanterns) {
    const u = ((x + Math.sign(x) * 0.9 + 38) * size) / 76,
      v = ((16 - z) * size) / 94;
    for (
      let j = Math.max(0, Math.floor(v) - 15);
      j <= Math.min(size - 1, v + 15);
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor(u) - 18);
        i <= Math.min(size - 1, u + 18);
        i++
      ) {
        const d2 = (((i - u) * 76) / size) ** 2 + (((j - v) * 94) / size) ** 2;
        const gain = Math.round(255 * Math.max(0, 1 - d2 / 24) ** 3);
        const k = (j * size + i) * 4;
        data[k] = gain;
        data[k + 1] = gain * 0.54;
        data[k + 2] = gain * 0.22;
        data[k + 3] = 255;
      }
    }
  }
  const map = new T.DataTexture(data, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
