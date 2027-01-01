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
        if (key === "knob_position") {
            values.set(group + "mix", Math.abs(2 * value - 1));
        }
        if (key === "selection") {
            if (value) {
                engine.setValue(group, "enabled", 1);
            }
            engine.setValue(group, "mix", 0);
        }
        callbacks.get(group + key)?.(value);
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
function press(fx) {
    const status = 0x90;
    for (const value of [127, 0]) {
        dj.fxButton(status & 15, 0x13 + fx, value, status);
    }
    dj.refreshFxLeds();
}
// Set up independent DeckFX states for the knob/pickup tests below.
// SHIFT now controls the software PADFX and is tested separately.
function toggleDeckSelection(fx, side) {
    engine.setValue(side.group, "selection",
        engine.getValue(side.group, "selection") === fx ? 0 : fx);
}
function check(a, b) {
    assert.equal(engine.getValue(left.group, "selection"), a);
    assert.equal(engine.getValue(right.group, "selection"), b);
    for (let fx = 1; fx <= 3; fx++) {
        for (const status of [0x90, 0x93]) {
            assert.equal(leds.get(status * 256 + 0x13 + fx), fx === a || fx === b ? 127 : 0);
        }
    }
}
for (let fx = 1; fx <= 3; fx++) {
    press(fx);
    check(fx, 0);
    assert.equal(engine.getValue(left.group, "mix"), 0);
    press(fx);
    check(0, 0);
    toggleDeckSelection(fx, left);
    check(fx, 0);
    toggleDeckSelection(fx, right);
    check(fx, fx);
    toggleDeckSelection(fx, left);
    check(0, fx);
    toggleDeckSelection(fx, left);
    press(fx);
    check(0, 0);
}
engine.setValue("[Channel2]", "track_loaded", 1);
press(1);
check(0, 1);
press(1);
engine.setValue("[Channel1]", "play", 1);
press(3);
check(3, 0);
engine.setValue("[Channel2]", "play", 1);
dj.handleFxKnob(1, 0, false);
dj.handleFxKnob(2, 16, false);
press(2);
check(2, 2);
assert.equal(engine.getValue(left.group, "mix"), 1);
assert.equal(engine.getValue(right.group, "mix"), 0.75);
press(2);
check(0, 0);
toggleDeckSelection(1, left);
toggleDeckSelection(2, right);
check(1, 2);
dj.handleFxKnob(1, 64, false);
assert.equal(leds.get(0x9014), 127);
assert.equal(engine.getValue(left.group, "mix"), 0);
toggleDeckSelection(1, left);
check(0, 2);
toggleDeckSelection(1, left);
assert.equal(engine.getValue(left.group, "mix"), 0);
dj.handleFxKnob(1, 32, false);
assert.equal(engine.getValue(left.group, "knob_position"), 0.25);
assert.equal(engine.getValue(left.group, "mix"), 0.5);
assert.equal(engine.getValue(right.group, "mix"), 0.75);
toggleDeckSelection(4, left);
check(4, 2);
assert.equal(engine.getValue(left.group, "mix"), 0.5);
dj.handleFxKnob(1, 20, false);
assert.equal(engine.getValue(left.group, "mix"), 0.6875);
dj.handleFxKnob(1, 64, false);
dj.handleFxKnob(1, 127, false);
assert.equal(engine.getValue(left.group, "mix"), 1);
engine.setValue(left.group, "knob_position", 0.25);
dj.handleFxKnob(1, 96, false);
assert.equal(engine.getValue(left.group, "knob_position"), 0.25);
dj.handleFxKnob(1, 32, false);
dj.handleFxKnob(1, 0, false);
assert.equal(engine.getValue(left.group, "knob_position"), 0);
assert.equal(engine.getValue(left.group, "mix"), 1);
dj.handleFxKnob(1, 127, false);
assert.equal(engine.getValue(left.group, "knob_position"), 1);
toggleDeckSelection(4, left);
check(0, 2);
assert.equal(dj.handleFxKnob(1, 100, false), true);
assert.equal(dj.handleFxKnob(1, 64, false), false);
engine.setValue(right.group, "enabled", 0);
assert.equal(leds.get(0x9015), 0);
dj.handleFxKnob(2, 85, false);
engine.setValue(right.group, "mix", 0.9);
press(2);
check(0, 2);
assert.ok(Math.abs(engine.getValue(right.group, "mix") - 1 / 3) < 1e-8);
dj.shutdown();
check(0, 0);
