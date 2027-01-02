// One owner for all camera targets. Angles in degrees, time in seconds.
// Home pose −17°/28°. Normal mode locks pitch at 28°. Inspect unlocks 14–87°.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const home = { yaw: -17, pitch: 28, zoom: 1, detail: 0 };
export function motion(reduced, still, detail) {
  const view = { ...home, detail: detail ? 1 : 0 }, goal = { ...view };
  const points = new Map();
  let auto = !still && !reduced, speed = 0, spin = 0, tilt = 0, sample;
  const inspecting = () => goal.detail >= 1;
  const pitchRange = () => inspecting() ? [14, 87] : [28, 28];
  function clampPitch(value) {
    const [lo, hi] = pitchRange();
    return clamp(value, lo, hi);
  }
  function stop() {
    auto = false;
    speed = spin = tilt = 0;
    sample = undefined;
  }
  function interrupt() {
    stop();
    goal.yaw = view.yaw;
    goal.pitch = clampPitch(view.pitch);
    goal.zoom = view.zoom;
  }
  function suspend() {
    const resume = auto;
    interrupt();
    points.clear();
    auto = resume;
  }
  function step(dt) {
    if (!points.size) {
      const k = Math.exp(-dt / .145), travel = .145 * (1 - k);
      goal.yaw += spin * travel;
      goal.pitch = clampPitch(goal.pitch + tilt * travel);
      spin *= k; tilt *= k;
      if (Math.abs(spin) < .03) spin = 0;
      const [lo, hi] = pitchRange();
      if (Math.abs(tilt) < .03 || goal.pitch === lo || goal.pitch === hi) tilt = 0;
      speed += ((auto ? 7.5 : 0) - speed) * (reduced ? 1 : 1 - Math.exp(-dt / .15));
      if (!auto && Math.abs(speed) < .015) speed = 0;
      view.yaw += speed * dt;
      goal.yaw += speed * dt;
    }
    for (const key in goal) {
      const delta = goal[key] - view[key];
      const tau = key === 'detail' ? .145 : points.size ? .035 : .084;
      if (reduced || Math.abs(delta) < (key === 'pitch' || key === 'yaw' ? .002 : .00005)) view[key] = goal[key];
      else view[key] += delta * (1 - Math.exp(-dt / tau));
    }
    if (!inspecting()) {
      goal.pitch = 28;
      if (!points.size) view.pitch = reduced ? 28 : view.pitch + (28 - view.pitch) * (1 - Math.exp(-dt / .084));
    }
  }
  function rotate(yaw, pitch) {
    goal.yaw += yaw;
    if (inspecting()) goal.pitch = clampPitch(goal.pitch + pitch);
    else goal.pitch = 28;
  }
  function zoom(factor) {
    goal.zoom = clamp(goal.zoom * factor, .78, 1.18);
  }
  function manual(x, y, factor) {
    stop(); rotate(x, y); zoom(factor);
  }
  function reset() {
    stop();
    const delta = ((home.yaw - view.yaw + 180) % 360 + 360) % 360 - 180;
    Object.assign(goal, home, { yaw: view.yaw + delta, detail: goal.detail });
    goal.pitch = inspecting() ? 28 : 28;
  }
  function toggle() {
    auto = !auto;
    if (reduced && !auto) speed = 0;
  }
  function bind(canvas, request) {
    const separation = () => {
      const [a, b] = points.values();
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    };
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || points.size >= 2) return;
      canvas.setPointerCapture(e.pointerId);
      interrupt();
      points.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      request();
    });
    canvas.addEventListener('pointermove', e => {
      const p = points.get(e.pointerId);
      if (!p) return;
      const distance = points.size === 2 ? separation() : 0;
      const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = clamp((e.timeStamp - p.t) / 1000, .008, .08);
      Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (distance) zoom(separation() / distance);
      else {
        const yaw = -dx * clamp(240 / canvas.clientWidth, .22, .56);
        const pitch = inspecting() ? -dy * clamp(94 / canvas.clientHeight, .12, .28) : 0;
        rotate(yaw, pitch);
        sample = {
          yaw: .55 * (sample?.yaw ?? 0) + .45 * clamp(yaw / dt, -98, 98),
          pitch: inspecting() ? .55 * (sample?.pitch ?? 0) + .45 * clamp(pitch / dt, -70, 70) : 0,
          t: e.timeStamp,
        };
      }
      request();
    });
    function end(e) {
      if (!points.delete(e.pointerId)) return;
      if (!points.size && !reduced && e.type === 'pointerup' && sample && e.timeStamp - sample.t < 85) {
        spin = sample.yaw; tilt = sample.pitch;
      }
      sample = undefined;
      request();
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, end);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
      manual(0, 0, Math.exp(-e.deltaY * unit * (e.ctrlKey ? .009 : .0016)));
      request();
    }, { passive: false });
    canvas.addEventListener('keydown', e => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const keys = {
        ArrowLeft: [-15, 0, 1], ArrowRight: [15, 0, 1], ArrowUp: [0, inspecting() ? 8 : 0, 1], ArrowDown: [0, inspecting() ? -8 : 0, 1],
        '+': [0, 0, 1.1], '=': [0, 0, 1.1], '-': [0, 0, 1 / 1.1],
      };
      if (e.key === ' ') toggle();
      else if (e.key === 'Home') reset();
      else if (Object.hasOwn(keys, e.key)) manual(...keys[e.key]);
      else return;
      e.preventDefault();
      request();
    });
  }
  return {
    view, goal, step, reset, toggle, bind, suspend, manual,
    detail() {
      stop();
      goal.detail = 1 - goal.detail;
      if (goal.detail < 1) goal.pitch = 28;
    },
    reduce(next) { reduced = next; interrupt(); points.clear(); },
    get auto() { return auto; },
    get home() { return home; },
    get active() { return !!(auto || speed || spin || tilt || Object.keys(goal).some(k => view[k] !== goal[k])); },
  };
}
