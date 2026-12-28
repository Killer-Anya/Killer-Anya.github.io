// p.kind 分支：0 分叉闪电，1 电弧，2 电晕。
// 用递归中点偏移构造先导路径，沿路径采样电离粒子。主通道与分支有不同的余辉。
function lightningField(p, { tau, wrap, random, normal }) {
  const { sin, cos, exp, abs } = Math;
  const palette = [0x100f18, 0x282052, 0x514ab1, 0x928bff, 0xd1d7ff, 0xffffff];
  const channels = [];
  function grow(path, x, y, u, v, weight, depth = 0, start = 0) {
    const distance = Math.hypot(v - y, u - x);
    function split(ax, ay, bx, by, level, t, duration) {
      const dx = bx - ax,
        dy = by - ay;
      if (level === 0) {
        path.push({ x: ax, y: ay, dx, dy, weight, delay: start + t, offset: random() * tau, dust: normal() });
        return;
      }
      const jag = normal() * 0.158 * p.a;
      const mx = (ax + bx) / 2 + dy * jag,
        my = (ay + by) / 2 - dx * jag;
      split(ax, ay, mx, my, level - 1, t, duration / 2);
      if (depth < 2 && level === 3 && random() < 0.51) {
        const side = random() < 0.5 ? -1 : 1;
        const angle = Math.atan2(v - y, u - x) + side * (0.32 + 0.96 * random());
        const size = distance * (0.085 + 0.25 * random());
        grow(
          path,
          mx,
          my,
          mx + cos(angle) * size,
          my + sin(angle) * size,
          weight * 0.29,
          depth + 1,
          start + t,
        );
      }
      split(mx, my, bx, by, level - 1, t + duration / 2, duration / 2);
    }
    split(x, y, u, v, depth === 0 ? 8 : depth === 1 ? 5 : 3, 0, distance);
  }
  for (let i = 0; i < 3; i++) {
    const path = [];
    if (p.kind === 0) grow(path, 0.49 + 0.05 * normal(), 0.034, 0.52 + 0.14 * normal(), 0.89, 1);
    if (p.kind === 1) {
      for (let j = 0; j < 3; j++)
        grow(path, 0.025, 0.49, 0.975, 0.46 + 0.12 * normal(), j === 0 ? 0.88 : 0.26);
    }
    if (p.kind === 2)
      for (let j = 0; j < 13; j++) {
        const a = (tau * (j + random())) / 13;
        const r = 0.18 + 0.27 * random();
        grow(path, 0.5, 0.48, 0.5 + cos(a) * r, 0.48 + sin(a) * r, 0.28 + 0.25 * random());
      }
    channels.push(path);
  }
  const envelope = (a) =>
    a < 0.09
      ? a / 0.09
      : (exp(-1.92 * (a - 0.09)) + 0.35 * exp(-140 * (a - 0.34) ** 2)) *
        Math.min(1, Math.max(0, (1.44 - a) * 2.6));
  const probe = (t) => envelope(wrap(t * 3)) + envelope(1 + wrap(t * 3));
  function draw(t, dot, streak) {
    const phase = t * tau;
    channels.forEach((path, i) => {
      const age = wrap(t - i / 3) * 3;
      if (age > 1.93) return;
      for (const q of path) {
        const a = age - 0.29 * q.delay;
        if (a <= 0) continue;
        const pulse = envelope(a) * (0.89 + 0.11 * cos(phase * 8 + q.offset));
        const drift = 0.0028 * sin(phase * 4 + q.y * 11) * a;
        const x = q.x + drift,
          y = q.y;
        const power = pulse * q.weight;
        streak(x + q.dx, y + q.dy, q.dx, q.dy, 1.9 * power);
        dot(x + q.dust * 0.005, y + cos(q.offset) * 0.006, power * 0.45);
        dot(x + q.dust * 0.053 * a, y + sin(q.offset) * 0.085 * a, power * 0.32);
      }
    });
  }
  return { palette, probe, draw, exposure: [2.3, 2.05, 1.75][p.kind] };
}
