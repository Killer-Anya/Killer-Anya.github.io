// Advances the simulation clock independently of the display refresh rate.
function createClock(exp, speed, start, playing) {
  let time = start,
    last = null;
  return {
    get time() {
      return time;
    },
    playing,
    speed,
    seek(s) {
      time = Math.max(0, Math.min(exp.duration, s));
      last = null;
    },
    tick(ms) {
      if (this.playing && last !== null) time = (time + ((ms - last) * this.speed) / 1000) % exp.duration;
      last = ms;
      return time;
    },
    sync() {
      last = null;
    },
  };
}
