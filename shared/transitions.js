const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const limit = (value, min, max) => Math.min(Math.max(value, min), max);
function integrate(x, v, goal, t, w, d) {
  const b = w * Math.sqrt(1 - d * d),
    u = Math.exp(-d * w * t),
    s = Math.sin(b * t) / b,
    c = Math.cos(b * t),
    dx = x - goal;
  return [goal + u * (dx * c + (v + d * w * dx) * s), u * (v * c - (w * w * dx + d * w * v) * s)];
}
const response = (t, w = 9, d = 0.755) => integrate(0, 0, 1, t, w, d)[0];
function curve(w, d, reverse = false) {
  const key = (x) => response(x, w, d) / response(1, w, d);
  const samples = Array.from({ length: 51 }, (_, i) =>
    (reverse ? 1 - key(1 - i / 50) : key(i / 50)).toFixed(5),
  );
  const fn = "linear(" + samples.join(",") + ")";
  return CSS.supports("animation-timing-function", fn)
    ? fn
    : reverse
      ? "cubic-bezier(.72,0,.78,.12)"
      : "cubic-bezier(.22,.82,.25,1.045)";
}
const spring = curve(9, 0.745);
const settling = curve(8.8, 0.85);
const fade = curve(6.6, 0.97);
function motion(el, frames, ms = 460, easing = spring) {
  el.getAnimations()
    .filter((a) => a.id === "se-motion")
    .forEach((a) => a.cancel());
  if (reduce.matches) return;
  return el.animate(frames, { id: "se-motion", duration: ms, easing });
}
const swapDuration = 600;
const travel = (t) => response(t, 4.05, 0.91) / response(1, 4.05, 0.91);
function springTiming(response2, ratio) {
  const omega = (2 * Math.PI) / response2;
  const duration = 7 / (ratio * omega);
  const damped = omega * Math.sqrt(1 - ratio * ratio);
  const samples = Array.from({ length: 65 }, (_, i) => {
    if (i === 64) return 1;
    const t = (duration * i) / 64;
    const envelope = Math.exp(-ratio * omega * t);
    const wave =
      ratio === 1 ? 1 + omega * t : Math.cos(damped * t) + ((ratio * omega) / damped) * Math.sin(damped * t);
    return +(1 - envelope * wave).toFixed(5);
  });
  const curve2 = "linear(" + samples.join(",") + ")";
  const fallback = ratio === 1 ? "cubic-bezier(.24,.05,.20,1)" : "cubic-bezier(.23,.05,.18,1.12)";
  return {
    duration: Math.round(duration * 1e3),
    easing: CSS.supports("animation-timing-function", curve2) ? curve2 : fallback,
  };
}
