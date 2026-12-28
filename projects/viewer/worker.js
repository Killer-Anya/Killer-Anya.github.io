// 以 Blob 启动，双击本地页面时也可以使用独立线程。
function photoWorker() {
  // Local SOG v2 reader. Stored ZIP entries, DC color, no external requests.
  let center,
    key,
    n,
    bins = new Uint32Array(65536),
    spare = null;
  async function download(url) {
    if (url instanceof ArrayBuffer) return url;
    const raw = atob(url.slice(url.indexOf(",") + 1));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; ++i) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }
  function unbundle(bytes) {
    const d = new DataView(bytes.buffer),
      u16 = (i) => d.getUint16(i, true),
      u32 = (i) => d.getUint32(i, true);
    const td = new TextDecoder(),
      file = Object.create(null);
    if (bytes.length < 22 || u32(bytes.length - 22) !== 0x06054b50) throw Error("文件不完整");
    let i = u32(bytes.length - 6);
    while (i < bytes.length - 22 && u32(i) === 0x02014b50) {
      const p = u32(i + 42),
        start = p + 30 + u16(p + 26) + u16(p + 28);
      if (u16(i + 10) !== 0) throw Error("模型压缩格式不匹配");
      file[td.decode(bytes.subarray(i + 46, i + 46 + u16(i + 28)))] = bytes.subarray(
        start,
        start + u32(i + 20),
      );
      i += 46 + u16(i + 28) + u16(i + 30) + u16(i + 32);
    }
    const meta = JSON.parse(td.decode(file["meta.json"]));
    if (meta.version !== 2 || meta.count < 1 || meta.count > 4000000) throw Error("无效模型");
    return { file, meta };
  }
  async function prepare({ modelUrl, decoderUrl }) {
    const [data, wasm] = await Promise.all([download(modelUrl), download(decoderUrl)]);
    const { file, meta: m } = unbundle(new Uint8Array(data));
    n = m.count;
    let w;
    function reserve(size) {
      try {
        const old = w.b.buffer.byteLength;
        if (old < size) w.b.grow(Math.ceil((size - old) / 65536));
        return 1;
      } catch {
        return 0;
      }
    }
    w = (await WebAssembly.instantiate(wasm, { a: { a: reserve } })).instance.exports;
    w.c();
    const raw = (name) => {
      const b = file[name],
        ptr = w.i(b.length),
        out = w.i(12);
      new Uint8Array(w.b.buffer, ptr, b.length).set(b);
      if (!w.g(ptr, b.length, out, out + 4, out + 8)) throw Error("解码错误");
      const [src, width, height] = new Uint32Array(w.b.buffer, out, 3);
      if (width * height < n) throw Error("数据不完整");
      const bytes = new Uint8Array(w.b.buffer, src, n * 4).slice();
      w.h(src);
      w.j(ptr);
      w.j(out);
      return bytes;
    };
    const lo = raw(m.means.files[0]),
      hi = raw(m.means.files[1]),
      quat = raw(m.quats.files[0]),
      scale = raw(m.scales.files[0]),
      rgba = raw(m.sh0.files[0]);
    center = new Float32Array(n * 3);
    key = new Uint16Array(n);
    const packed = new Uint32Array(Math.ceil(n / 1024) * 1024 * 8);
    const dec = m.means.mins.map((v, k) =>
      Float32Array.from({ length: 65536 }, (_, i) => {
        const v0 = v + ((m.means.maxs[k] - v) * i) / 65535;
        return Math.sign(v0) * Math.expm1(Math.abs(v0));
      }),
    );
    const [X, Y, Z] = dec;
    const S = m.scales.codebook.map((s) => Math.exp(s * 2) * 2048);
    const C = m.sh0.codebook.map((v) =>
      Math.min(255, Math.max(0, Math.round((0.5 + v * 0.28209479177387814) * 255))),
    );
    const floats = new Float32Array(packed.buffer);
    const halfFloat = new Float32Array(1),
      ib = new Uint32Array(halfFloat.buffer);
    function fp16(x) {
      halfFloat[0] = x;
      const u = ib[0],
        sg = (u >>> 16) & 32768,
        ab = u & 2147483647;
      if (ab < 0x38800000) return sg | Math.round(Math.abs(x) * 16777216);
      return sg | Math.min(31743, (ab - 0x38000000 + 4096) >>> 13);
    }
    for (let i = 0, t = 0, p = 0, k = 0; i < n; ++i, t += 4, p += 8, k += 3) {
      center[k] = floats[p] = X[(hi[t] << 8) | lo[t]];
      center[k + 1] = floats[p + 1] = Y[(hi[t + 1] << 8) | lo[t + 1]];
      center[k + 2] = floats[p + 2] = Z[(hi[t + 2] << 8) | lo[t + 2]];
      packed[p + 3] = C[rgba[t]] | (C[rgba[t + 1]] << 8) | (C[rgba[t + 2]] << 16) | (rgba[t + 3] << 24);
      const a = (quat[t] / 255 - 0.5) * Math.SQRT2,
        b = (quat[t + 1] / 255 - 0.5) * Math.SQRT2,
        c = (quat[t + 2] / 255 - 0.5) * Math.SQRT2;
      const d = Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c)),
        q = quat[t + 3] - 252;
      const r = q === 0 ? d : a,
        x = q === 0 ? a : q === 1 ? d : b,
        y = q < 2 ? b : q === 2 ? d : c,
        z = q === 3 ? d : c;
      const sx = S[scale[t]],
        sy = S[scale[t + 1]],
        sz = S[scale[t + 2]];
      const A = 1 - 2 * (y * y + z * z),
        B = 2 * (x * y - r * z),
        D = 2 * (x * y + r * z),
        E = 1 - 2 * (x * x + z * z),
        F = 2 * (y * z - r * x),
        G = 2 * (x * z - r * y),
        H = 2 * (y * z + r * x),
        I = 1 - 2 * (x * x + y * y),
        J = 2 * (x * z + r * y);
      // 3D covariance R diag(sigma^2) R^T, packed symmetrically.
      packed[p + 4] =
        fp16(A * A * sx + B * B * sy + J * J * sz) | (fp16(A * D * sx + B * E * sy + J * F * sz) << 16);
      packed[p + 5] =
        fp16(A * G * sx + B * H * sy + J * I * sz) | (fp16(D * D * sx + E * E * sy + F * F * sz) << 16);
      packed[p + 6] =
        fp16(D * G * sx + E * H * sy + F * I * sz) | (fp16(G * G * sx + H * H * sy + I * I * sz) << 16);
    }
    return packed;
  }
  function sort(v) {
    let [a, b, c] = v;
    a *= 1100;
    b *= 1100;
    c *= 1100;
    bins.fill(0);
    let out = spare ? new Uint32Array(spare) : new Uint32Array(n);
    spare = null;
    for (let i = 0, k = 0; i < n; ++i, k += 3) {
      const s = (32768 + a * center[k] + b * center[k + 1] + c * center[k + 2]) | 0;
      key[i] = s;
      bins[s]++;
    }
    for (let i = 0, start = 0; i < 65536; i++) {
      const num = bins[i];
      bins[i] = start;
      start += num;
    }
    for (let i = 0; i < n; ++i) out[bins[key[i]]++] = i;
    return out;
  }
  onmessage = async ({ data: d }) => {
    try {
      if (d.recycle) {
        spare = d.recycle;
        return;
      }
      const model = d.modelUrl ? await prepare(d) : null;
      const order = sort(d.v);
      postMessage({ model, order, v: d.v }, model ? [order.buffer, model.buffer] : [order.buffer]);
    } catch (err) {
      postMessage({ error: err.message });
    }
  };
}
