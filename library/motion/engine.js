// 每个模型用相同的种子生成一组粒子。时间是绝对值，暂停、拖动和导出可复现同一帧。
function makeExperiment(model, p) {
  let seed = p.seed >>> 0;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  }
  const tau = Math.PI * 2;
  const wrap = (x) => x - Math.floor(x);
  const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(tau * random());
  const particles = Array.from({ length: p.n || 0 }, () => ({
    age: random(),
    phase: random() * tau,
    depth: random(),
    weight: 0.25 + random() ** 3 * 2.6,
    a: normal(),
    b: normal(),
  }));
  const field = model(p, { particles, random, normal, wrap, tau });
  return {
    duration: 3,
    exposure: field.exposure,
    palette: field.palette,
    draw: field.draw,
    sample: (t) => ({ value: field.probe(t / 3) }),
  };
}

// 将粒子能量累积到浮点缓冲区。小粒子作双线性分配，光晕在 1/8 分辨率下扩散。
function createStudio(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const w = canvas.width,
    h = canvas.height;
  const image = ctx.createImageData(w, h),
    rgba = image.data;
  const field = new Float32Array(w * h);
  const sw = Math.ceil(w / 8) + 2,
    sh = Math.ceil(h / 8) + 2;
  const halo = new Float32Array(sw * sh),
    temp = new Float32Array(sw * sh);
  const gradient = new Uint8Array(4096 * 3);
  let palette;
  function setPalette(colors) {
    palette = colors;
    const stops = colors.map((c) => [c >> 16, (c >> 8) & 255, c & 255]);
    for (let i = 0; i < 4096; i++) {
      const pos = (1 - Math.exp(-i / 650)) * (stops.length - 1);
      const k = Math.floor(pos);
      for (let j = 0; j < 3; j++)
        gradient[3 * i + j] = Math.round(stops[k][j] + (stops[k + 1][j] - stops[k][j]) * (pos - k));
    }
  }
  function splat(x, y, energy) {
    if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1 || !(energy > 0)) return;
    const i = x | 0,
      j = y | 0,
      k = i + j * w,
      dx = x - i,
      dy = y - j;
    field[k] += energy * (1 - dx) * (1 - dy);
    field[k + 1] += energy * dx * (1 - dy);
    field[k + w] += energy * (1 - dx) * dy;
    field[k + w + 1] += energy * dx * dy;
  }
  const scale = w / 256;
  function dot(x, y, energy) {
    x *= w;
    y *= h;
    if (scale < 1.4) return splat(x, y, energy * scale);
    splat(x, y, energy * 1.2);
    const d = scale * 0.32,
      e = energy * scale * 0.29;
    splat(x - d, y, e);
    splat(x + d, y, e);
    splat(x, y - d, e);
    splat(x, y + d, e);
  }
  // 沿速度方向拉出短迹，尾端能量较低。
  function streak(x, y, dx, dy, energy) {
    const steps = Math.min(120, Math.ceil(Math.max(Math.abs(dx * w), Math.abs(dy * h))));
    dot(x, y, energy);
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      splat((x - t * dx) * w, (y - t * dy) * h, energy * (1 - t) * 0.67 * scale);
    }
  }
  function expose(exposure) {
    halo.fill(0);
    for (let y = 0; y < h; y++) {
      const row = ((y >> 3) + 1) * sw + 1;
      for (let x = 0, k = y * w; x < w; x++, k++) halo[row + (x >> 3)] += field[k] * 0.015625;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = sw + 1; i < halo.length - sw - 1; i++)
        temp[i] = (halo[i - 1] + 2 * halo[i] + halo[i + 1]) * 0.25;
      for (let i = sw + 1; i < halo.length - sw - 1; i++)
        halo[i] = (temp[i - sw] + 2 * temp[i] + temp[i + sw]) * 0.25;
    }
    for (let y = 0, k = 0; y < h; y++) {
      const v = (y + 4) / 8,
        row = (v | 0) * sw,
        dy = v % 1;
      for (let x = 0; x < w; x++, k++) {
        const u = (x + 4) / 8,
          i = row + (u | 0),
          dx = u % 1;
        const glow =
          (1 - dy) * ((1 - dx) * halo[i] + dx * halo[i + 1]) +
          dy * ((1 - dx) * halo[i + sw] + dx * halo[i + sw + 1]);
        const c = Math.min(4095, Math.round(650 * exposure * (field[k] + 0.85 * glow))) * 3;
        rgba[k * 4] = gradient[c];
        rgba[k * 4 + 1] = gradient[c + 1];
        rgba[k * 4 + 2] = gradient[c + 2];
        rgba[k * 4 + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  return (exp, seconds, trail) => {
    if (palette !== exp.palette) setPalette(exp.palette);
    field.fill(0);
    exp.draw(seconds / exp.duration, dot, trail ? streak : dotOnly, scale);
    expose(exp.exposure);
  };
  function dotOnly(x, y, dx, dy, energy) {
    dot(x, y, energy);
  }
}
