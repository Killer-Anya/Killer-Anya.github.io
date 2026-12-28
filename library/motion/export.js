function launchModel(factory, params, options) {
  const cv = document.querySelector("#lab-view");
  const experiment = makeExperiment(factory, params);
  const paint = createStudio(cv);
  const clock = createClock(experiment, options.speed, options.start, options.play);
  let frame = 0;
  function display(now) {
    frame = 0;
    paint(experiment, clock.tick(now), options.trail);
    if (clock.playing && !document.hidden) frame = requestAnimationFrame(display);
  }
  function wake() {
    cancelAnimationFrame(frame);
    clock.sync();
    display(performance.now());
  }
  function toggle() {
    clock.playing = !clock.playing;
    wake();
  }
  cv.addEventListener("click", toggle);
  cv.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      toggle();
    }
  });
  document.addEventListener("visibilitychange", wake);
  wake();
}
function sourceFor(m, p, clock, trail, title) {
  const head =
    '<!doctype html>\n<html lang="en"><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' +
    title +
    "</title>\n<style>body{margin:0;display:grid;place-items:center;background:#101011;min-height:100svh}canvas{width:min(100vw,100svh);cursor:pointer}</style>\n" +
    '<canvas id="lab-view" width="960" height="960" tabindex="0" role="button" aria-label="Play or pause: ' +
    title +
    '"></canvas>\n<script>\n"use strict";\n' +
    "// Natural Motion Atlas · " +
    title +
    "\n// " +
    m.formula +
    "\n// " +
    m.desc +
    "\n" +
    "// Native Canvas 2D. Click to play or pause. No imports.\n" +
    "const options = {speed: " +
    clock.speed +
    ", trail: " +
    trail +
    ", play: " +
    clock.playing +
    ", start: ";
  const params = m.params
    .map((a) => "  " + a.key + ": " + p[a.key] + ", // " + a.en + " [" + a.unit + "]")
    .join("\n");
  const tail = "};\nconst params = {\n" + "  kind: " + m.kind + ",\n" + params + "\n};\n\n";
  const body =
    [m.model, makeExperiment, createStudio, createClock, launchModel]
      .map((fn) => fn.toString())
      .join("\n\n") +
    "\n\nlaunchModel(" +
    m.model.name +
    ", params, options);\n</scr" +
    "ipt>\n</html>\n";
  return [head, tail, body];
}
