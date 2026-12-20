// The simulation, minimap and renderer all use these same footprints.
export const sites = [
  "Café",
  "Chapelle",
  "Poste",
  "Garage",
  "Pharmacie",
  "Mairie",
];
const orders = [
  [0, 1, 2, 3, 4, 5],
  [2, 5, 4, 1, 0, 3],
  [4, 3, 1, 5, 2, 0],
];
const targets = [
  [0, 1, 5],
  [2, 4, 1],
  [3, 5, 0],
];
export const hamlets = orders.map((order, level) => {
  const houses = [],
    cover = [],
    lanterns = [],
    boundary = [
      [0, -42, 76, 1],
      [0, 15.5, 76, 1],
    ],
    solids = [];
  for (const side of [-1, 1]) {
    boundary.push([side * 37.5, -13, 1, 58]);
    // Four breaks in the old garden wall on either side.
    for (const [a, b] of [
      [-42, -38],
      [-34, -20],
      [-15, -6],
      [-2, 10],
      [14, 15.5],
    ])
      boundary.push([side * 12.5, (a + b) / 2, 0.72, b - a]);
    for (const z of [11.7, -5, -22, -37]) {
      const x = side * 16.8;
      lanterns.push([x, z]);
      solids.push([x, z, 0.24, 0.24]);
    }
    for (const [x, z, w, d] of [
      [14.8, 6, 2.4, 1.3],
      [15, -11, 1.4, 4],
      [17, -27, 2.4, 1.6],
      [24, -3, 3.8, 1.5],
      [28, -21, 4, 1.5],
      [33, 2, 1.4, 5],
      [33, -15, 1.4, 4],
      [20, -38, 3.2, 1.1],
    ]) {
      const block = [x * side, z + (level - 1) * 0.52 * side, w, d];
      cover.push(block);
      solids.push(block);
    }
    for (let i = 0; i < 3; i++) {
      const k = order[houses.length],
        x = side * (25 + (((level + i) % 3) - 1)),
        z = [5, -12, -30][i];
      const panels = [],
        furniture = [];
      const add = (arr, u, v, w, d) => {
        const a = [x + u, z + v, w, d];
        arr.push(a);
        solids.push(a);
      };
      // Enter from the square or escape through the side alley.
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          add(panels, a * 3.55, b * 5, 4.9, 0.32);
          add(panels, a * 6, b * 3.05, 0.32, 3.9);
        }
        add(panels, a * 3.7, 0, 1.6, 0.24);
        add(furniture, a * 4.52, 2.77, 1.56, 2.25);
        add(furniture, a * 4.52, -2.77, 1.56, 2.25);
      }
      houses.push({
        x,
        z,
        k,
        side,
        panels,
        furniture,
        name: sites[k],
        target: targets[level].includes(k),
      });
    }
  }
  return { houses, boundary, cover, lanterns, solids };
});
export function building(level, p) {
  return (
    !p.f &&
    hamlets[level].houses.find(
      (h) => Math.abs(p.x - h.x) < 6 && Math.abs(p.z - h.z) < 5,
    )
  );
}
export function litStreet(level, p) {
  return (
    !p.f &&
    hamlets[level].lanterns.some(
      ([x, z]) => (p.x - x) ** 2 + (p.z - z) ** 2 < 11,
    )
  );
}
