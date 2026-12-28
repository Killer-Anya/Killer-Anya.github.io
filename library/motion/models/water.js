// p.kind 分支：0 涌浪，1 飞瀑，2 涟漪。
// 深度分层的行波、自由落体和径向波。压缩处粒子更密，形成亮的波峰。
function waterField(p, { particles, tau, wrap }) {
  const { sin, cos, sqrt, exp } = Math;
  const palette = [0x0d1117, 0x153448, 0x25718c, 0x65c4db, 0xb9edfb, 0xf4ffff];
  const probe = (t) => p.a * (0.96 + 0.14 * cos(t * tau) + 0.055 * sin(3 * t * tau));
  function draw(t, dot, streak) {
    const phase = t * tau,
      intensity = probe(t);
    for (const q of particles) {
      const z = q.depth,
        r = q.age,
        u = wrap(r + t);
      if (p.kind === 0) {
        const x = wrap(r + t);
        const a = 7 * x + 4 * z - 2 * phase;
        const b = 17 * x - 7 * z - 3 * phase;
        const wave = 0.105 * sin(a) + 0.044 * sin(b) + 0.018 * cos(36 * x + 10 * z - 4 * phase);
        const y = 0.35 + 0.31 * z + wave * intensity + 0.009 * q.b;
        const dx = 0.014 + 0.018 * z;
        const slope =
          intensity * (0.735 * cos(a) + 0.748 * cos(b) - 0.648 * sin(36 * x + 10 * z - 4 * phase));
        const light = (0.66 + 0.34 * cos(a + b)) * (0.25 + 0.75 * z);
        streak(
          x + 0.037 * intensity * cos(a),
          y,
          dx,
          slope * dx,
          0.31 * light * q.weight * sin(Math.PI * x) ** 0.5,
        );
      } else if (p.kind === 1) {
        const lane = 0.155 * q.a + 0.03 * sin(4 * q.phase);
        const x = 0.43 + lane + intensity * (0.18 * u - 0.058 * u * u) + 0.014 * sin(8 * q.a + u * 7 - phase);
        const y = 0.07 + 0.64 * u * u;
        streak(x, y, 0.002 * intensity, 0.009 + 0.047 * u, 0.13 * q.weight * sin(Math.PI * u) ** 0.7);
        if (z < 0.58) {
          const rise = wrap(t * 2 + q.phase);
          const v = 0.06 + 0.33 * z;
          streak(
            x + 0.19 * rise * q.b,
            0.72 - 4 * v * rise * (1 - rise) * intensity,
            0.005 * q.b,
            (rise - 0.5) * v * 0.2,
            0.32 * q.weight * (1 - rise),
          );
        } else {
          dot(0.5 + 0.21 * q.b, 0.717 + 0.048 * q.a, 0.51 * q.weight);
        }
      } else {
        const angle = q.phase;
        const rad = sqrt(z) * 0.495;
        const wave = 26 * rad - 2 * phase + 0.28 * sin(3 * angle + phase);
        const falloff = exp(-2.1 * rad);
        const y = 0.5 + 0.66 * rad * sin(angle) - 0.091 * intensity * falloff * cos(wave);
        const x = 0.5 + rad * cos(angle);
        const light = 0.23 * q.weight * (1 - z) * (0.9 + 0.61 * cos(wave));
        streak(x, y, 0.008 * cos(angle), 0.005 * sin(angle) + 0.016 * sin(wave) * falloff, light);
      }
    }
  }
  return { palette, probe, draw, exposure: [2.1, 1.25, 2.12][p.kind] };
}
