function createScreen({ inside: inside2, getOrder, wrap: wrap2 }) {
  const tiles = /* @__PURE__ */ new Map();
  function screenPhoto(i) {
    if (!tiles.has(i)) {
      const photo = new Image();
      photo.decoding = "async";
      photo.src = items[i].thumbnail;
      const detail = new Image();
      detail.fetchPriority = "low";
      detail.src = items[i].folder + "/thumb.webp";
      tiles.set(i, photo);
      photo.frame = detail
        .decode()
        .then(() => {
          const tile = document.createElement("canvas");
          tile.width = 480;
          tile.height = 720;
          const g = tile.getContext("2d", { alpha: false });
          const scale = Math.min(480 / detail.naturalWidth, 720 / detail.naturalHeight);
          const w = detail.naturalWidth * scale,
            h = detail.naturalHeight * scale;
          g.fillStyle = "#0d0f13";
          g.fillRect(0, 0, 480, 720);
          g.imageSmoothingQuality = "high";
          g.drawImage(detail, (480 - w) / 2, (720 - h) / 2, w, h);
          photo.tile = tile;
          return tile;
        })
        .catch(() => null);
    }
    return tiles.get(i);
  }
  function primePhotos(current2) {
    const order2 = getOrder();
    const at = order2.indexOf(current2);
    const near = [current2, order2[wrap2(at - 1)], order2[wrap2(at + 1)]];
    for (const j of tiles.keys()) if (!near.includes(j)) tiles.delete(j);
    near.forEach(screenPhoto);
  }
  let lcdJob = 0,
    lcdId = 0,
    lcdPrime = 0;
  function expose(i, dir, animate, begin) {
    const screen = inside2(".se-lcd canvas"),
      img = inside2(".se-lcd img"),
      photo = screenPhoto(i);
    const id = ++lcdId;
    cancelAnimationFrame(lcdJob);
    clearTimeout(lcdPrime);
    lcdPrime = setTimeout(() => primePhotos(i), animate ? 335 : 130);
    const draw = (tile) => {
      if (id !== lcdId || !screen.isConnected) return;
      if (!tile) {
        screen.hidden = true;
        return;
      }
      const w = screen.width,
        h = screen.height,
        ctx = screen.getContext("2d", { alpha: false });
      const render2 = (dx, scale) => {
        ctx.drawImage(tile, ((1 - scale) * w) / 2 + dx, ((1 - scale) * h) / 2, w * scale, h * scale);
      };
      if (!animate || reduce.matches || screen.hidden) {
        render2(0, 1);
        screen.hidden = false;
        return;
      }
      const prev = screen.buffer || (screen.buffer = document.createElement("canvas"));
      if (prev.width !== w || prev.height !== h) {
        prev.width = w;
        prev.height = h;
      }
      prev.getContext("2d", { alpha: false }).drawImage(screen, 0, 0);
      const wipe = screen.wipe || (screen.wipe = document.createElement("canvas"));
      if (wipe.width !== w || wipe.height !== h) {
        wipe.width = w;
        wipe.height = h;
      }
      const layer = wipe.getContext("2d");
      function next(now) {
        const t = limit((now - begin) / swapDuration, 0, 1);
        if (t === 1 || reduce.matches) {
          render2(0, 1);
          return;
        }
        const p = travel(t),
          a = limit(p * 1.26 - 0.13, 0, 1),
          bell = Math.sin(Math.PI * a);
        const x = (dir > 0 ? 1 - a : a) * w + dir * (0.5 - a) * w * 0.034;
        ctx.drawImage(prev, -dir * w * 0.27 * a, 0);
        ctx.fillStyle = "rgba(9,12,19," + bell * 0.21 + ")";
        ctx.fillRect(0, 0, w, h);
        const b = response(t, 6.4, 0.76),
          lift = 1 + 0.085 * (1 - a) + 0.058 * Math.sin(t * Math.PI);
        const dx = dir * w * (0.51 * (1 - a) + 0.27 * (1 - b));
        layer.clearRect(0, 0, w, h);
        layer.drawImage(tile, (w * (1 - lift)) / 2 + dx, (h * (1 - lift)) / 2, w * lift, h * lift);
        layer.globalCompositeOperation = "destination-in";
        const span = w * (0.015 + 0.113 * bell);
        const veil = layer.createLinearGradient(x - dir * span, 0, x + dir * span, 0);
        veil.addColorStop(0, "rgba(0,0,0,0)");
        veil.addColorStop(1, "#000");
        layer.fillStyle = veil;
        layer.fillRect(0, 0, w, h);
        layer.globalCompositeOperation = "source-over";
        ctx.drawImage(wipe, 0, 0);
        const edge = ctx.createLinearGradient(x - dir * span, 0, x + dir * span, 0);
        edge.addColorStop(0, "#fff0");
        edge.addColorStop(0.52, "rgba(255,243,222," + bell * 0.14 + ")");
        edge.addColorStop(1, "#fff0");
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, w, h);
        lcdJob = requestAnimationFrame(next);
      }
      lcdJob = requestAnimationFrame(next);
    };
    if (!screen.buffer && !img.hasAttribute("src")) {
      screen.width = 480;
      screen.height = 720;
      screen.hidden = true;
    }
    if (!photo.tile) screen.hidden = true;
    if (img !== photo) img.replaceWith(photo);
    if (photo.tile) draw(photo.tile);
    else photo.frame.then(draw);
  }
  function clear() {
    ++lcdId;
    cancelAnimationFrame(lcdJob);
    clearTimeout(lcdPrime);
    tiles.clear();
  }
  return { expose, clear };
}
