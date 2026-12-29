// Run from a checkout with Node 18+: node --test tools/test_racer.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const root = join(__dirname, "..", "office-interactive-html", "assets");
const source = readFileSync(join(root, "racer.js"), "utf8");
// Skip decoding and drawing. Run the game's own keyboard listeners, frame
// scheduling, simulation, lap results and restart under a deterministic clock.
const script = new vm.Script(source.replace("  boot();", `
  draw = () => {};
  ready = true;
  reset();
  change("title");
  globalThis.read = () => ({state, elapsed, x, distance, speed, rank, charge, boost, gasLock, drift});
`), { filename: "racer.js" });

function race() {
  const noop = () => {};
  const ctx = {
    translate: noop, beginPath: noop, moveTo: noop, quadraticCurveTo: noop,
    lineTo: noop, fill: noop, stroke: noop, putImageData: noop,
    createImageData: () => ({ data: [] })
  };
  const listeners = {}, nodes = {};
  const listen = (type, cb) => { listeners[type] = cb; };
  const node = () => ({
    focus: noop, dataset: {}, style: {}, classList: { add: noop, remove: noop, toggle: noop },
    getContext: () => ctx, addEventListener: listen
  });
  for (const [, id] of readFileSync(join(root, "racer.html"), "utf8").matchAll(/\bid="([^"]+)"/g)) {
    nodes[id] = node();
  }
  let now = 0, sequence = 0;
  const queued = new Map();
  const env = {
    window: { addEventListener: listen }, matchMedia: () => ({ matches: true }),
    document: {
      documentElement: { lang: "en" }, getElementById: id => nodes[id],
      createElement: node, addEventListener: listen
    },
    performance: { now: () => now },
    requestAnimationFrame(fn) { queued.set(++sequence, fn); return sequence; },
    cancelAnimationFrame: id => queued.delete(id)
  };
  script.runInNewContext(env);
  const key = (code, down = true) => listeners[down ? "keydown" : "keyup"]({
    ...(typeof code === "string" ? { code } : code), preventDefault: noop, stopPropagation: noop
  });
  const tap = code => { key(code); key(code, false); };
  function step(frames = 1) {
    for (let i = 0; i < frames; i++) {
      now += 1000 / 60;
      const callbacks = [...queued.values()];
      queued.clear();
      callbacks.forEach(cb => cb(now));
      assert.ok(Math.abs(env.read().x) <= 8.65);
    }
    return env.read();
  }
  assert.equal(env.read().state, "title");
  tap("Enter");
  assert.equal(env.read().state, "racing");
  return { key, tap, step, read: env.read, blur: listeners.blur };
}

test("hold to accelerate, release to coast, brake to slow faster", () => {
  function drive(pedal, brake) {
    const { key, step } = race();
    assert.equal(step(30).speed, 0);
    key(pedal);
    const slow = step(20);
    const fast = step(65);
    assert.ok(slow.speed > 0 && fast.speed > slow.speed);
    key(pedal, false);
    if (brake) key(brake);
    const exit = step(20);
    assert.ok(exit.speed < fast.speed);
    return exit.speed;
  }
  const coast = drive("ArrowUp");
  assert.ok(coast > drive("ArrowUp", "ArrowDown"));
  assert.ok(coast > drive("KeyW", "KeyS"));
});

test("steering depends on time held and stops at both road edges", () => {
  for (const [code, sign] of [["ArrowLeft", -1], ["KeyD", 1]]) {
    function run(heldFrames, total = 45) {
      const { key, step } = race();
      key("KeyW");
      step(55);
      key(code);
      step(heldFrames);
      key(code, false);
      return step(total - heldFrames).x * sign;
    }
    // Compare at exactly the same instant to distinguish continuous steering
    // from a fixed lane change that simply takes time to animate.
    const short = run(9), long = run(36), edge = run(210, 210);
    assert.ok(short > 0 && long > short && edge > 8);
  }
});

test("pause and lost focus freeze the race", () => {
  const { key, tap, step, read, blur } = race();
  key("ArrowUp");
  step(60);
  tap("Space");
  const running = step(10);
  assert.ok(running.boost > 0 && running.charge < 1);
  tap("KeyP");
  const paused = read();
  assert.equal(paused.state, "paused");
  assert.deepEqual(step(120), paused);
  key("ArrowUp", false);
  tap("KeyP");
  assert.ok(step(15).distance > paused.distance);
  blur();
  assert.equal(step(60).state, "paused");
});

test("cruise toggles, drift requires speed and braking cancels cruise", () => {
  const { key, tap, step } = race();
  key("ShiftLeft");
  assert.equal(step(6).drift, false);
  key("ShiftLeft", false);
  tap("KeyC");
  const fast = step(95);
  assert.ok(fast.gasLock && fast.speed > 51);
  key("ShiftRight");
  key("ArrowRight");
  assert.equal(step(10).drift, true);
  key("ShiftRight", false);
  key("ArrowRight", false);
  assert.equal(step(10).drift, false);
  tap("KeyC");
  assert.equal(step().gasLock, false);
  tap("KeyC");
  tap("KeyS");
  assert.equal(step().gasLock, false);
});

test("a timed run can overtake all opponents, finish and restart", () => {
  const { tap, step, read } = race();
  tap("KeyC");
  // Hold the outside line by tapping the keys at most ten times a second.
  // The course, opponents, collisions, charge and timer run unmodified.
  for (let n = 0; n < 600 && read().state === "racing"; n++) {
    const { x, charge } = read();
    if (charge === 1) tap("Space");
    if (x < 5.9) tap("KeyD");
    if (x > 7.1) tap("KeyA");
    step(6);
  }
  const result = read();
  assert.equal(result.state, "finish");
  assert.equal(result.distance, 1800);
  assert.equal(result.rank, 1);
  assert.deepEqual(step(30), result);
  tap("Enter");
  const next = read();
  assert.equal(next.state, "racing");
  assert.equal(next.distance, 0);
  assert.equal(next.elapsed, 0);
  assert.equal(next.speed, 0);
  assert.equal(next.rank, 6);
  assert.equal(next.gasLock, false);
});

test("Office events without a physical code still steer and release", () => {
  const { key, tap, step, read } = race();
  key({key: "w", code: ""});
  step(72);
  key({key: "ArrowRight"});
  assert.ok(step(21).x > 0.5);
  key({key: "ArrowRight"}, false);
  key({key: "w"}, false);
  tap({key: " "});
  assert.ok(step(2).boost > 0);
  tap({key: "p"});
  assert.equal(read().state, "paused");
  tap({keyCode: 13});
  assert.equal(read().state, "racing");
});
