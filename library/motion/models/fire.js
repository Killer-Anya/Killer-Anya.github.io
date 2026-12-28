// p.kind 分支：0 燃烧，1 余烬，2 烟羽。
// 用粒子年龄描述浮升、冷却和失去亮度的过程。两层随高度变化的扰动卷起火舌。
function fireField(p, { particles, tau, wrap }) {
  const { sin, cos, exp, pow } = Math;
  const palette =
    p.kind === 2
      ? [0x111214, 0x34323a, 0x706c78, 0xb4afba, 0xe6e2dd, 0xfffaf4]
      : [0x120f10, 0x601c14, 0xc43c0e, 0xfd841e, 0xffd964, 0xfff9dc];
  const probe = (t) =>
    p.a * (0.74 + 0.12 * sin(t * tau * 3) + 0.06 * sin(t * tau * 7) + 0.08 * cos(t * tau * 4));
  function draw(t, dot, streak) {
    const phase = tau * t,
      heat = probe(t);
    for (const q of particles) {
      const z = q.depth,
        u = wrap(q.age + t * (z < 0.32 ? 2 : 3));
      const h = u * (0.6 + 0.4 * z);
      const twist = sin(10 * h - 2 * phase + 0.81 * q.a) + 0.36 * cos(19 * h - 3 * phase + q.b * 0.7);
      if (p.kind === 0) {
        const x = 0.5 + 0.097 * q.a * (1 - 0.73 * u) + p.a * (0.024 + 0.05 * u) * twist + 0.018 * q.b;
        const y = 0.795 - h * (0.62 + 0.17 * heat) + 0.021 * q.b + 0.037 * sin(q.a * 4 + phase) * u;
        const fuel = (1 - u) ** 1.48 * (0.84 + 0.3 * sin(4 * q.a + phase * 3 + 9 * h));
        streak(x, y, 0.007 * cos(10 * h - 2 * phase + q.a), -0.014 - 0.026 * u, 0.25 * q.weight * fuel);
        if (z < 0.065)
          streak(
            0.5 + q.a * 0.17 + 0.08 * twist,
            0.8 - u * 0.78,
            0.001 * q.b,
            -0.028 * u,
            0.45 * q.weight * (1 - u),
          );
      } else if (p.kind === 1) {
        const drift = 0.135 * heat * sin(5 * u - phase + q.a);
        const x = 0.44 + 0.192 * q.a + drift + 0.18 * u * u;
        const y = 0.823 - 0.748 * u ** 0.78 + 0.043 * q.b;
        const hot = 0.24 + 0.76 * sin(3 * phase + q.phase) ** 2;
        streak(
          x,
          y,
          0.009 * q.a + 0.015 * heat * cos(5 * u - phase + q.a),
          -0.01 - 0.041 * z * z,
          1.6 * q.weight * hot * (1 - u) ** 1.24,
        );
      } else {
        const a = 5 * u - phase + 0.44 * q.a;
        const ribbon = 0.066 * sin(3 * a + 0.4 * q.a) + 0.11 * cos(1.6 * a - 0.4 * phase);
        const x = 0.5 + (0.018 + 0.103 * u) * q.a + 1.2 * heat * ribbon + 0.017 * q.b;
        const y = 0.83 - 0.76 * u + 0.052 * sin(a * 3 + q.a) * u;
        streak(
          x,
          y,
          0.014 * cos(a * 3 + 0.4 * q.a) - 0.012 * sin(1.6 * a - 0.4 * phase),
          -0.014,
          0.098 * q.weight * ((1 - u) * sin(Math.PI * u)) ** 0.61,
        );
      }
    }
  }
  return { palette, probe, draw, exposure: [2.6, 1.45, 4.35][p.kind] };
}
