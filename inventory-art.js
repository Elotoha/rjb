// Fixed vector silhouettes shared by the item grid and the drag preview.
const steel = "url(#steel)",
  dark = "#18232f",
  edge = "#96acb9",
  brass = "url(#gold)";
const box = (x, y, w, h, fill = steel, r = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d, fill = steel) => `<path d="${d}" fill="${fill}"/>`;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const pistol =
  box(22, 10, 75, 18) +
  box(26, 6, 9, 5) +
  box(88, 6, 6, 6) +
  path("M21 27H91V34H71L66 47H49L42 68H16L27 36Z", "#415564") +
  path("M51 34H66L63 43H51Z", dark) +
  path("M53 32L58 42H55L49 32Z", brass) +
  path("M30 33H47L38 64H20Z", dark) +
  repeat(6, (i) => box(25 + i * 3, 13, 1.6, 11, dark)) +
  box(55, 12, 22, 6, dark) +
  box(58, 13, 15, 3, steel) +
  repeat(5, (i) => box(31 - i * 1.6, 38 + i * 5, 10, 2, "#53636b"));
const stock =
  path("M4 28L35 23H63L61 37H38L12 53H4Z", "#8d5c3a") +
  box(4, 28, 5, 26, dark) +
  path("M10 30L42 25L12 39Z", "#c89056");
const handle =
  path("M48 33L42 59H56L63 37H76L81 29H55Z", "#475666") +
  box(59, 35, 16, 10, dark) +
  box(61, 35, 10, 6, "#627683");
const guns = [
  pistol +
    box(96, 15, 10, 6) +
    box(102, 10, 53, 16) +
    repeat(4, (i) => box(104 + i * 4, 11, 2, 14, dark)) +
    box(151, 10, 4, 16, dark),
  '<g transform="translate(22 0)">' + pistol + "</g>",
  stock +
    box(43, 20, 113, 9) +
    box(50, 29, 92, 7) +
    box(39, 20, 31, 17) +
    box(72, 28, 49, 12, "#ba7442") +
    repeat(10, (i) => box(75 + 4 * i, 28, 1.8, 12, "#603817")) +
    box(150, 16, 3, 5, "#ff815e") +
    box(42, 35, 16, 9, steel, 4) +
    box(44, 35, 12, 6, dark),
  stock +
    handle +
    box(82, 22, 75, 7) +
    box(148, 19, 10, 13) +
    box(37, 13, 60, 24) +
    box(41, 9, 51, 5) +
    box(66, 4, 17, 7) +
    box(94, 16, 35, 18) +
    repeat(6, (i) => box(96 + 5 * i, 20, 3, 9, dark)) +
    box(73, 33, 33, 30, "#666c42") +
    box(74, 38, 31, 3, dark) +
    repeat(7, (i) => box(56 + 4 * i, 22 + i * 0.9, 3, 10, brass)) +
    path("M113 32L124 56H128L118 32Z"),
  stock +
    handle +
    box(49, 12, 57, 25) +
    box(82, 9, 70, 30) +
    box(147, 8, 7, 32, dark) +
    box(50, 6, 35, 7) +
    box(93, 10, 6, 28, brass) +
    repeat(6, (i) => box(115 + i * 4, 10, 2, 28, dark)) +
    box(75, 28, 35, 32, "#536255", 14) +
    box(80, 33, 25, 22, dark, 11) +
    box(87, 38, 11, 12),
];
for (const [color, n] of [
  ["#cb90ff", 3],
  ["#4ceaff", 6],
]) {
  guns.push(
    path(
      "M9 19L29 10H90L108 20H151V38H90L77 46H57L44 36L39 62H19L25 37H9Z",
      dark,
    ) +
      box(12, 18, 53, 18) +
      box(19, 22, 32, 8, color) +
      box(58, 12, 20, 29) +
      box(76, 23, 74, 9, color) +
      repeat(n, (i) => box(81 + 10 * i, 15, 6, 25)) +
      box(144, 14, 9, 29) +
      box(148, 18, 5, 21, color) +
      path("M26 40H38L34 57H22Z", "#425865") +
      box(42, 8, 17, 5, color),
  );
}
function magazine(k) {
  if (k === 4)
    return repeat(3, (i) => {
      const x = 40 + i * 29;
      return (
        box(x, 17, 24, 44, "#bc201e", 9) +
        box(x + 3, 18, 8, 36, "#fc5443", 4) +
        box(x + 6, 10, 12, 8, dark) +
        box(x, 29, 24, 5, brass) +
        box(x - 1, 52, 26, 10, dark) +
        box(x, 57, 24, 3, steel)
      );
    });
  if (k === 0) k = 1;
  if (k >= 5)
    return (
      box(54, 12, 52, 54, dark, 8) +
      box(60, 7, 40, 9) +
      box(58, 54, 44, 7) +
      repeat(4, (i) =>
        box(61, 20 + i * 8, 38, 5, k === 5 ? "#cb90ff" : "#4ceaff"),
      )
    );

  const w = [24, 21, 31, 44, 38][k] || 29;
  const color =
    ["#9ce3d6", "#74a6da", "#c98748", "#a3ac68", "#f5734d"][k] || edge;
  return (
    '<g transform="rotate(13 80 37)">' +
    box(80 - w / 2, 13, w, 52) +
    box(78 - w / 2, 60, w + 4, 7, dark) +
    box(82 - w / 2, 17, w - 4, 9, color) +
    repeat(3, (i) => box(80 - w * 0.3 + i * w * 0.25, 30, 3, 25, dark)) +
    box(79 - w / 2, 8, w, 6, brass) +
    "</g>" +
    repeat(
      2,
      (i) =>
        box(46 + i * 10, 37, 8, 26, brass) +
        box(47 + i * 10, 30, 6, 10, "#c3845c", 3) +
        box(45 + i * 10, 61, 10, 3, brass),
    )
  );
}
const shapes = {
  case:
    box(61, 3, 38, 13, dark, 5) +
    box(67, 7, 26, 8, "#66837b") +
    box(25, 12, 110, 54, "#374c47", 5) +
    box(23, 11, 114, 15, "#5a7165", 4) +
    box(25, 25, 110, 4, dark) +
    box(61, 36, 38, 21, dark) +
    repeat(3, (i) => box(68 + i * 9, 41, 5, 11, "#abdbb9", 1)) +
    repeat(
      2,
      (i) =>
        box(39 + i * 68, 10, 14, 57, dark) +
        box(38 + i * 68, 21, 16, 19, brass) +
        box(41 + i * 68, 25, 10, 8, dark),
    ),

  med:
    box(47, 15, 66, 47, "#9f3037", 8) +
    box(67, 7, 26, 11, steel, 4) +
    box(51, 19, 58, 39, "#de5551", 6) +
    box(57, 16, 6, 46, "#752d35") +
    box(97, 16, 6, 46, "#752d35") +
    path("M75 24H85V34H95V44H85V54H75V44H65V34H75Z", "#fff2dd"),
  armor:
    path("M46 26L55 7H71Q80 25 89 7H105L114 26V64H46Z", steel) +
    box(53, 21, 54, 39, "#355573", 5) +
    box(64, 24, 32, 12, dark) +
    box(68, 27, 24, 5, "#86ddff") +
    repeat(
      4,
      (i) =>
        box(52 + 14 * i, 40, 13, 20, "#57758a") +
        box(53 + 14 * i, 41, 11, 6, steel),
    ),
  pack:
    box(69, 3, 22, 14) +
    box(50, 9, 60, 58, "#87633c", 10) +
    box(54, 13, 52, 21, "#be9154", 7) +
    box(60, 12, 6, 50, dark) +
    box(94, 12, 6, 50, dark) +
    box(54, 37, 52, 24, "#ae7e45", 4) +
    repeat(3, (i) => box(59, 40 + i * 6, 42, 3, "#654830")) +
    box(70, 23, 20, 8, brass),
  fragment:
    path("M80 3 L115 36 80 69 45 36Z", brass) +
    path("M80 10 L107 36 80 62 53 36Z", dark) +
    path("M80 17 L99 36 80 55 61 36Z", "#ffda65") +
    box(77, 32, 6, 13, dark) +
    box(74, 27, 12, 10, dark, 5),
  card:
    '<g transform="rotate(-12 80 36)">' +
    box(42, 12, 76, 48, "#a8cbd3", 5) +
    box(42, 18, 76, 10, dark) +
    box(48, 33, 17, 14, brass) +
    repeat(6, (i) => box(76 + i * 5, 33, 2 + (i % 2), 16, dark)) +
    "</g>",
  generator:
    box(39, 8, 82, 57, steel, 6) +
    box(43, 13, 74, 47, dark) +
    box(48, 17, 64, 36, "#d79832") +
    repeat(5, (i) => box(53, 20 + 6 * i, 32, 3, dark)) +
    box(90, 20, 18, 27, dark) +
    box(93, 24, 11, 6, "#86ffaf") +
    box(93, 34, 11, 9, "#fe6c43"),
};
guns.push(
  box(6, 29, 55, 17, dark, 5) +
    repeat(8, (i) => box(11 + 6 * i, 30, 3, 15, "#5a655d")) +
    box(59, 20, 6, 34, brass) +
    path("M65 26H116L153 34L129 44H65Z") +
    path("M65 39L153 34L129 44H65Z", "#dce6e9") +
    box(71, 29, 41, 4, dark),
);
guns.push(
  box(60, 1, 6, 14, dark) +
    box(50, 9, 60, 60, steel, 7) +
    box(53, 12, 54, 54, dark, 6) +
    box(58, 15, 44, 44, "#103531", 4) +
    '<circle cx="80" cy="37" r="17" stroke="#61ddbd" fill="none" stroke-width="1.7"/>' +
    path("M87 24L92 29 87 34 82 29Z", brass) +
    path("M70 39L75 44 70 49 65 44Z", brass) +
    repeat(4, (i) => box(81 + 5 * i, 61, 3, 3, "#8affc7")),
);
const cache = new Map();
export function artwork(kind, k) {
  const key = kind + String(k);
  if (!cache.has(key)) {
    const body =
      kind === "gun" && k === 9
        ? magazine(4)
        : kind === "gun"
          ? guns[k]
          : kind === "ammo"
            ? magazine(k)
            : shapes[kind];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 74"><defs>
 <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#f0fafc"/><stop offset=".2" stop-color="#9eb1bf"/><stop offset=".64" stop-color="#54677b"/><stop offset="1" stop-color="#273746"/></linearGradient>
 <linearGradient id="gold"><stop stop-color="#936039"/><stop offset=".55" stop-color="#ffe2a1"/><stop offset="1" stop-color="#bc7338"/></linearGradient>
 </defs><ellipse cx="80" cy="68" rx="47" ry="3" fill="#030b1090"/><g stroke="#09121b" stroke-width=".75" stroke-linejoin="round">${body}</g></svg>`;
    cache.set(
      key,
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
    );
  }
  return cache.get(key);
}
