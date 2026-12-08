/*
 * "New market": the old candles break into dots, drift, and settle into the new candles.
 * Plain 2D canvas, about a second long, and only when the button is pressed.
 */
export type Candle = { x: number; hi: number; lo: number; top: number; bottom: number; up: boolean };

/* Candle colours, as in work-lab.css (.wl-up and .wl-down). */
const UP = [233, 223, 204], DOWN = [184, 104, 90];
const PER_CANDLE = 7, DURATION = 1100, MAX_DELAY = .3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Animates from one set of candles to another. Returns a cleanup that stops it and calls done. */
export function redeal(node: HTMLCanvasElement, from: Candle[], to: Candle[], width: number, height: number, done: () => void) {
  const context = node.getContext('2d');
  if (!context || !from.length || !to.length) { done(); return () => undefined; }
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  node.width = Math.round(width * ratio); node.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /* Each candle becomes a short column of dots: wick ends, and the body in between. Left to right, a little staggered. */
  const dots = from.flatMap((a, k) => {
    const b = to[Math.round(k * (to.length - 1) / Math.max(1, from.length - 1))];
    return Array.from({ length: PER_CANDLE }, (_, j) => {
      const t = j / (PER_CANDLE - 1), body = j > 0 && j < PER_CANDLE - 1;
      const angle = random() * Math.PI * 2, spread = 12 + random() * 38;
      return {
        ax: a.x, ay: body ? lerp(a.top, a.bottom, t) : lerp(a.hi, a.lo, t),
        bx: b.x, by: body ? lerp(b.top, b.bottom, t) : lerp(b.hi, b.lo, t),
        dx: Math.cos(angle) * spread, dy: Math.sin(angle) * spread,
        delay: random() * .14 + k / from.length * .16, size: body ? 2 : 1.3,
        from: a.up ? UP : DOWN, to: b.up ? UP : DOWN,
      };
    });
  });

  let frame = 0, finished = false;
  const began = performance.now();
  const finish = () => { if (finished) return; finished = true; context.clearRect(0, 0, width, height); done(); };
  const draw = (now: number) => {
    const p = Math.min(1, (now - began) / DURATION);
    context.clearRect(0, 0, width, height);
    for (const dot of dots) {
      const t = Math.min(1, Math.max(0, (p - dot.delay) / (1 - MAX_DELAY)));
      const e = easeInOut(t), drift = Math.sin(t * Math.PI);
      const r = Math.round(lerp(dot.from[0], dot.to[0], e)), g = Math.round(lerp(dot.from[1], dot.to[1], e)), b = Math.round(lerp(dot.from[2], dot.to[2], e));
      context.fillStyle = `rgba(${r},${g},${b},${(.55 + .45 * (1 - drift)).toFixed(2)})`;
      context.fillRect(lerp(dot.ax, dot.bx, e) + dot.dx * drift - dot.size / 2, lerp(dot.ay, dot.by, e) + dot.dy * drift - dot.size / 2, dot.size, dot.size);
    }
    if (p < 1) frame = requestAnimationFrame(draw); else finish();
  };
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); finish(); };
}
