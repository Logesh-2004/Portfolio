// Both the SVG and the year buttons use the same quadratic Bézier in a 1600 × 900 view.
const start = { x: 0, y: 77 };
const control = { x: 648, y: 340 };
const end = { x: 1600, y: 301 };
export const railPath = `M${start.x} ${start.y} Q${control.x} ${control.y} ${end.x} ${end.y}`;

export function railY(x: number) {
  // Solve x(t) for the curve parameter, then evaluate y(t).
  const t = x / (control.x + Math.sqrt(control.x ** 2 + (end.x - 2 * control.x) * x));
  return (1-t) ** 2 * start.y + 2 * (1-t) * t * control.y + t ** 2 * end.y;
}
