// Local boxes shared by the rendered lookout, the shooter and the observer.
export const towers = [-10.48, 10.48],
  towerZ = 2.05;
const platform = [0, 2.88, 0, 2.65, 0.24, 2.65, 0x454d50];
const rear = [0, 4.14, -1.11, 2.28, 2.24, 0.15, 0x273b4a];
export const shell = [platform, rear, [0, 5.35, 0, 2.8, 0.22, 2.8, 0x1d282e]];
export const deckY = platform[1] + platform[4] / 2;

// Project the platform edge onto the target's eye plane. The solid back
// panel extends down to the deck, so an angle crossing it has no view.
export function blindDistance(dx, dz, eye, targetY) {
  const back = rear[2] + rear[5] / 2;
  if (dz < 0 && Math.abs(dx * back) <= (-dz * rear[3]) / 2) return Infinity;
  if (eye <= deckY) return Infinity;
  const edge = Math.min(
    platform[3] / (2 * Math.abs(dx)),
    platform[5] / (2 * Math.abs(dz)),
  );
  return (edge * Math.max(0, eye - targetY)) / (eye - deckY);
}

// Ray parameter at first solid intersection. A horizontal ray below the
// platform is free to cross the footprint, just like a walking player.
export function towerHit(p, eye, dx, slope, dz, limit) {
  if (Math.max(eye, eye + slope * limit) < platform[1] - platform[4] / 2)
    return limit;
  for (const x of towers)
    for (const [u, y, v, w, h, d] of shell) {
      let near = 0,
        far = limit;
      for (const [offset, dir, half] of [
        [x + u - p.x, dx, w / 2],
        [y - eye, slope, h / 2],
        [towerZ + v - p.z, dz, d / 2],
      ]) {
        if (Math.abs(dir) < 1e-9) {
          if (Math.abs(offset) > half) {
            far = -1;
            break;
          }
        } else {
          const center = offset / dir,
            r = half / Math.abs(dir);
          near = Math.max(near, center - r);
          far = Math.min(far, center + r);
        }
      }
      if (near <= far) limit = near;
    }
  return limit;
}
export function beneathTower(b, p) {
  return (
    b.type === "tower" &&
    Math.abs(p.x - b.x) <= platform[3] / 2 &&
    Math.abs(p.z - b.z) <= platform[5] / 2
  );
}
