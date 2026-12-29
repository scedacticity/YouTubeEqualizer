const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "tone.js"), "utf8");
const { clean, curve, curves, picture, summary, mathDetails } =
  vm.runInNewContext(source + "\n({clean, curve, curves, picture, summary, mathDetails})");
assert.equal(clean({ gamma: 132 }).mode, "gamma");
assert.equal(picture(clean(), false).css, "");
assert.equal(curves.size, 7);
for (const mode of curves.keys()) {
  for (const strength of [1, 100, 400]) {
    for (const mid of [5, 50, 95]) {
      for (const gamma of [10, 64, 100, 200, 300]) {
        const p = clean({mode, strength, mid, gamma});
        const f = curve(p);
        assert.equal(f(0), 0);
        assert.equal(f(1), 1);
        for (let i = 1; i <= 1024; i++)
          assert.ok(f(i/1024) >= f((i-1)/1024), mode);
        assert.doesNotMatch(picture(p, false).svg, /NaN|Infinity/);
        assert.equal(picture(p, true).css, "");
      }
    }
  }
  const p = clean({mode, gamma:132});
  const f = curve(p);
  for (const row of mathDetails(p)[8].split("\n").slice(1)) {
    const [x, y, slope] = row.trim().split(/\s+/).map(Number);
    assert.ok(Math.abs(y-f(x)) < 0.000051);
    const numeric = (f(x+1e-6)-f(x-1e-6))/2e-6;
    assert.ok(Math.abs(slope-numeric) < 0.000051);
  }
}
const h = new Uint32Array(256);
h[0] = h[255] = 1;
assert.match(summary(h), /σ 127.5/);
assert.match(summary(h), /Median 127.5/);
console.log("YtEq passed 315 curve configurations, 28 derivative checks and histogram tests.");
const notes = vm.runInNewContext(source + "\nstretchNotes");
for (const key of curves.keys()) {
  const [why, example, ...refs] = notes[key];
  assert.ok(why && example && refs.length > 0);
}
assert.ok(Math.abs(curve(clean({mode:"asinh",strength:100}))(0.1) -
  Math.asinh(1)/Math.asinh(10)) < 1e-12);
console.log("All seven astronomy notes and the asinh example passed.");
