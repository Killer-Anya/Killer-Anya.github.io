// p.kind 分支：0 阵风，1 旋风，2 风切变。
// 水平风带、卷吸涡与剪切层。粒子的深度决定它在每层的传播速率。
function windField(p, { particles, tau, wrap }) {
  const { sin, cos, exp } = Math;
  const palette = [0x101113, 0x323b42, 0x718188, 0xb3c4c7, 0xe1ebe7, 0xfffdf1];
  const probe = (t) => p.a * (0.73 + 0.22 * sin(tau * t) + 0.12 * cos(2 * tau * t));
  function draw(t, dot, streak) {
    const phase = t * tau,
      pulse = probe(t);
    for (const q of particles) {
      const z = q.depth,
        h = q.a * 0.5,
        k = q.b * 0.5;
      if (p.kind === 1) {
        const r = 0.028 + 0.44 * z ** 0.9;
        const angle = q.phase + phase * (z < 0.26 ? 2 : 1) - r * 9;
        const spread =
          pulse * (0.041 * sin(angle * 3 + r * 16 - phase) + 0.017 * sin(5 * angle - r * 12 + phase));
        const radius = r + spread * z + 0.013 * h;
        const x = 0.5 + 0.04 * sin(phase) + radius * cos(angle);
        const y = 0.48 + 0.04 * cos(phase) + radius * sin(angle) * 0.81;
        const a = 0.16 * q.weight * (1 - z * z) * (0.82 + 0.4 * sin(angle * 2 + 7 * r));
        streak(x, y, -radius * 0.128 * sin(angle), radius * 0.102 * cos(angle), a);
        continue;
      }
      const u = wrap(q.age + t * (z > 0.8 ? 2 : 1) - 0.027 * cos(phase + q.b)),
        x = u * 1.18 - 0.09;
      const v = 2 * h + sin(5 * z + phase) * 0.21;
      const theta = 6.4 * x - 2 * phase + 0.95 * v;
      const wave =
        0.11 * sin(theta) + 0.035 * cos(2 * theta + 0.78 * v) + 0.011 * sin(19 * x - 3 * phase + q.a);
      const drift = 0.104 * v + 0.041 * k;
      const fade = sin(Math.PI * u) ** 0.8;
      if (p.kind === 0) {
        const y = 0.48 + drift + pulse * wave + 0.042 * cos(4 * x - phase + v);
        const slope =
          pulse *
            (0.7 * cos(theta) - 0.448 * sin(2 * theta + 0.78 * v) + 0.21 * cos(19 * x - 3 * phase + q.a)) -
          0.17 * sin(4 * x - phase + v);
        const length = 0.009 + 0.045 * z * z;
        streak(x, y, length, length * slope, 0.122 * fade * q.weight * (0.6 + z));
      } else {
        const cy = 0.49 + 0.067 * cos(tau * x - phase);
        const band = 0.068 * v + 0.03 * k;
        const a = 9 * x - phase * 2 + v * 0.9;
        const twist = pulse * exp(-v * v * 0.37);
        const xx = x + twist * (0.108 * cos(a) + 0.022 * sin(2 * a + v));
        const y = cy + band + twist * (0.132 * sin(a) + 0.037 * cos(2 * a - v));
        streak(
          xx,
          y,
          0.014 * (1 - 0.97 * twist * sin(a)),
          0.016 * twist * cos(a) - 0.006 * sin(tau * x - phase),
          0.147 * fade * q.weight,
        );
      }
    }
  }
  return { palette, probe, draw, exposure: [2.7, 3.1, 2.15][p.kind] };
}
