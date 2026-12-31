const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const values = new Map(), callbacks = new Map(), leds = new Map();
const engine = {
    makeConnection(group, key, callback) {
        callbacks.set(group + key, callback);
    },
    getValue(group, key) {
        return values.get(group + key) ?? (key === "enabled" ? 1 : key === "super1" ? 0.5 : 0);
    },
    setValue(group, key, value) {
        values.set(group + key, value);
        if (key === "selection") {
            values.set(group + "mix", 0);
        }
        callbacks.get(group + key)?.();
    },
};
const context = {
    engine,
    ColorMapper: function() {},
    components: {Deck: function() {}},
    midi: {sendShortMsg(status, note, value) {
        leds.set(status * 256 + note, value);
    }},
};
vm.runInNewContext(fs.readFileSync("res/controllers/Hercules-DJControl-Inpulse-500-script.js", "utf8"), context);
const dj = context.DJCi500;
dj.initFx();
const [left, right] = dj.fxSides;
function press(fx, side) {
    if (side) {
        side.shift = true;
    }
    const status = side ? 0x93 : 0x90;
    for (const value of [127, 0]) {
        dj.fxButton(status & 15, 0x13 + fx, value, status);
    }
    if (side) {
        side.shift = false;
    }
    dj.refreshFxLeds();
}
function check(a, b) {
    assert.equal(engine.getValue(left.group, "selection"), a);
    assert.equal(engine.getValue(right.group, "selection"), b);
    for (let fx = 1; fx <= 4; fx++) {
        for (const status of [0x90, 0x93]) {
            assert.equal(leds.get(status * 256 + 0x13 + fx), fx === a || fx === b ? 127 : 0);
        }
    }
}
for (let fx = 1; fx <= 4; fx++) {
    press(fx);
    check(0, 0);
    press(fx, left);
    check(fx, 0);
    press(fx, right);
    check(fx, fx);
    press(fx, left);
    check(0, fx);
    press(fx, left);
    press(fx);
    check(0, 0);
}
press(1, left);
press(2, right);
check(1, 2);
left.shift = true;
dj.refreshFxLeds();
assert.equal(leds.get(0x9314), 127);
assert.equal(leds.get(0x9315), 0);
left.shift = false;
right.shift = true;
dj.refreshFxLeds();
assert.equal(leds.get(0x9314), 0);
assert.equal(leds.get(0x9315), 127);
right.shift = false;
dj.handleFxKnob(1, 64, false);
dj.handleFxKnob(1, 32, false);
assert.equal(engine.getValue(left.group, "mix"), 0.5);
assert.equal(engine.getValue(right.group, "mix"), 0);
press(4, left);
check(4, 2);
dj.handleFxKnob(1, 20, false);
assert.equal(engine.getValue(left.group, "mix"), 0);
dj.handleFxKnob(1, 64, false);
dj.handleFxKnob(1, 127, false);
assert.equal(engine.getValue(left.group, "mix"), 1);
press(4);
check(0, 2);
assert.equal(dj.handleFxKnob(1, 100, false), true);
assert.equal(dj.handleFxKnob(1, 64, false), false);
engine.setValue(right.group, "enabled", 0);
assert.equal(leds.get(0x9015), 0);
press(2, right);
check(0, 2);
dj.shutdown();
check(0, 0);
