// Run with Node 18+ from the checkout: node --test tools/test_galaxy.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const read = file => readFileSync(join(__dirname, "..", file), "utf8");
const source = read("office-interactive-html/assets/galaxy.js");
const noop = () => {};

for (const [lang, dir] of [["en", "office-interactive-html"], ["ko", "locales/ko"]]) {
  test(lang + " galaxy recovers, rotates, zooms and restores the same catalog", async () => {
    // A single visible record gives us a reproducible projected pixel.
    const stars = Buffer.alloc(8388608);
    stars.writeInt16LE(9400, 0);
    stars.writeInt16LE(6300, 2);
    stars.writeInt16LE(1700, 4);
    stars[6] = 128;
    stars[7] = 255;
    let reads = 0, pixel = -1;
    const ctx = {
      beginPath: noop, clearRect: noop, save: noop, restore: noop, translate: noop,
      fillRect: noop, fill: noop, rotate: noop, arc: noop, ellipse: noop, stroke: noop,
      drawImage: noop, createRadialGradient: () => ({ addColorStop: noop }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData({ data }) { pixel = data.findIndex(value => value !== 0); }
    };
    const html = read(dir + "/assets/galaxy.html");
    const el = {};
    for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
      el[id] = { style: {}, addEventListener(type, fn) { this["on" + type] = fn; } };
    }
    el["office1575-metrics"] = { textContent: JSON.stringify({
      raw_bytes: stars.length, html_utf8_bytes: 12690000, property_utf16_units: 4290000,
      base64_units: 11184812, encoded_units: 4260909
    }) };
    const { scene, go, reset, controls, zoomIn, zoomOut, zoomLevel } = el;
    Object.assign(scene, {
      width: 1192, height: 760, getContext: () => ctx, setPointerCapture: noop,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1192, height: 760 }),
      classList: { add: noop, remove: noop }, focus: noop, removeAttribute: noop
    });
    vm.runInNewContext(source, {
      document: { documentElement: { lang }, getElementById: id => el[id], createElement: () => scene },
      Office1575: { fromPage: () => ++reads === 1 ? stars.subarray(0, 8) : stars },
      matchMedia: () => ({ matches: true }), Math, performance,
      requestAnimationFrame: fn => setImmediate(fn, performance.now()), cancelAnimationFrame: clearImmediate
    }, { filename: "galaxy.js" });

    await go.onclick();
    assert.equal(controls.hidden, true);
    assert.equal(go.disabled, false);
    await go.onclick();
    assert.equal(controls.hidden, false);
    assert.equal(zoomLevel.textContent, "100%");
    const home = pixel;
    assert.ok(home >= 0);
    const pointer = (type, clientX, clientY) => scene["on" + type]({
      type, pointerId: 1, button: 0, clientX, clientY, preventDefault: noop
    });
    pointer("pointerdown", 480, 380);
    pointer("pointermove", 620, 380);
    await new Promise(resolve => setImmediate(resolve));
    const dragged = pixel;
    assert.ok(dragged >= 0 && dragged !== home);
    pointer("pointerup", 620, 460);
    const rotated = pixel;
    assert.ok(rotated >= 0 && rotated !== dragged);
    await zoomIn.onclick();
    assert.ok(parseInt(zoomLevel.textContent, 10) > 100);
    assert.ok(pixel >= 0 && pixel !== rotated);
    await zoomOut.onclick();
    assert.equal(zoomLevel.textContent, "100%");
    assert.equal(pixel, rotated);
    await zoomIn.onclick();
    await reset.onclick();
    assert.equal(zoomLevel.textContent, "100%");
    assert.equal(pixel, home);
    await go.onclick();
    assert.notEqual(pixel, home);
    assert.equal(reads, 2);
  });
}
