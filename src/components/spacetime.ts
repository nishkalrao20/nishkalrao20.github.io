export const center = { x: 66, y: 19 };
const vertical = Array.from({ length: 31 }, (_, i) =>
  Array.from({ length: 49 }, (_, j) => [i * 4, j - 6]));
const horizontal = Array.from({ length: 13 }, (_, i) =>
  Array.from({ length: 121 }, (_, j) => [j, i * 4 - 6]));

export function grid(cx: number, cy: number) {
  return [...vertical, ...horizontal].map(line => line.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    const pull = 0.78 * Math.exp(-(dx * dx + dy * dy) / 140);
    return (x - dx * pull).toFixed(2) + "," + (y - dy * pull).toFixed(2);
  }).join(" "));
}
