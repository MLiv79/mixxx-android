const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const values = new Map(), listeners = new Map(), leds = new Map();
const engine = {
    getValue(group, key) {
        return values.get(group + key) ?? 0;
    },
    setValue(group, key, value) {
        if (engine.getValue(group, key) === value) {
            return;
        }
        values.set(group + key, value);
        for (const fn of listeners.get(group + key) ?? []) {
            fn(value, group, key);
        }
    },
    makeConnection(group, key, fn) {
        const callbacks = listeners.get(group + key) ?? new Set();
        listeners.set(group + key, callbacks);
        callbacks.add(fn);
        return {
            disconnect: () => callbacks.delete(fn),
            trigger: () => fn(engine.getValue(group, key), group, key),
        };
    },
    softTakeover() {},
    softTakeoverIgnoreNextValue() {},
};
const context = vm.createContext({
    engine,
    ColorMapper: function() {},
    script: {deckFromGroup: group => Number(group?.match(/\d+/)?.[0])},
    midi: {sendShortMsg: (status, note, value) => leds.set(status * 256 + note, value)},
});
for (const file of ["midi-components-0.0.js", "Hercules-DJControl-Inpulse-500-script.js"]) {
    vm.runInContext(fs.readFileSync("res/controllers/" + file, "utf8"), context, {filename: file});
}
const dj = context.DJCi500;
const unit = "[EffectRack1_EffectUnit1]";
const slot = fx => `[EffectRack1_EffectUnit1_Effect${fx}]`;
const deck = number => `[Channel${number}]`;
const route = number => `group_${deck(number)}_enable`;
const cfx = number => `[QuickEffectRack1_${deck(number)}]`;
for (const number of [1, 2]) {
    engine.setValue(cfx(number), "enabled", 1);
}
dj.initFx();
assert.equal(leds.get(0x9017), 127, "CFX LED must reflect its initial enabled state");
assert.equal(leds.get(0x9317), 127);
dj.deckA = new dj.Deck([1, 3], 1);
dj.deckB = new dj.Deck([2, 4], 2);

// Dispatch the real XML bindings, including SHIFT's shifted-channel release.
const xml = fs.readFileSync("res/controllers/Hercules_DJControl_Inpulse_500.midi.xml", "utf8");
const bindings = new Map();
for (const [, block] of xml.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<control>([\s\S]*?)<\/control>/g)) {
    if (!block.includes("<script-binding")) {
        continue;
    }
    const field = name => block.match(new RegExp("<" + name + ">(.*?)</" + name + ">"))[1];
    bindings.set(Number(field("status")) * 256 + Number(field("midino")),
        {key: field("key"), group: field("group")});
}
function send(status, note, value) {
    const binding = bindings.get(status * 256 + note);
    assert.ok(binding, `Missing binding ${status.toString(16)}:${note.toString(16)}`);
    const path = binding.key.split(".");
    const name = path.pop();
    const owner = path.reduce((object, part) => object[part], context);
    owner[name](status & 15, note, value, status, binding.group);
}
function shift(number, down) {
    send((down ? 0x90 : 0x93) + number, 4, down ? 127 : 0);
}
function press(fx, shifted = true) {
    send(shifted ? 0x93 : 0x90, 0x13 + fx, 127);
    send(shifted ? 0x93 : 0x90, 0x13 + fx, 0);
}
function led(fx, on) {
    for (const status of [0x90, 0x93]) {
        assert.equal(leds.get(status * 256 + 0x13 + fx), on ? 127 : 0);
    }
}
function reset() {
    engine.setValue(unit, "enabled", 1);
    for (const number of [1, 2]) {
        engine.setValue(unit, route(number), 0);
        engine.setValue(`[DeckFX_${deck(number)}]`, "selection", 0);
        engine.setValue(deck(number), "play", 0);
        engine.setValue(deck(number), "track_loaded", 0);
    }
    for (const fx of [1, 2, 3]) {
        engine.setValue(slot(fx), "enabled", 0);
    }
}

// Compare the MIDI action with the actual QML click handler used by both skins.
const qml = fs.readFileSync("res/qml/Skins/LABARUM/LabarumDeckCard.qml", "utf8");
const padClick = qml.slice(qml.indexOf("id: padFxItem")).match(/onClicked: \{([^}]+)\}/)[1];
for (const number of [1, 2]) {
    for (const fx of [1, 2, 3]) {
        for (const routed of [0, 1]) {
            for (const enabled of [0, 1]) {
                reset();
                engine.setValue(unit, route(number), routed);
                engine.setValue(slot(fx), "enabled", enabled);
                engine.setValue(unit, "mix", 0.6);
                engine.setValue(unit, "super1", 0.7);
                const expected = {unitDeckEn: {value: routed}, slotEn: {value: enabled}};
                vm.runInNewContext(padClick, expected);
                shift(number, true);
                press(fx);
                assert.equal(engine.getValue(unit, route(number)), expected.unitDeckEn.value);
                assert.equal(engine.getValue(slot(fx), "enabled"), expected.slotEn.value);
                assert.equal(engine.getValue(unit, route(3 - number)), 0);
                assert.equal(engine.getValue(unit, "mix"), 0.6);
                assert.equal(engine.getValue(unit, "super1"), 0.7);
                led(fx, expected.unitDeckEn.value > 0 && expected.slotEn.value > 0);
                shift(number, false);
            }
        }
    }
}

// A bypassed rack is enabled too; the independent DeckFX is not doubled.
reset();
engine.setValue(unit, "enabled", 0);
engine.setValue("[DeckFX_[Channel1]]", "selection", 1);
shift(1, true);
press(1);
assert.equal(engine.getValue(unit, "enabled"), 1);
assert.equal(engine.getValue("[DeckFX_[Channel1]]", "selection"), 0);
led(1, true);

// Touchscreen writes immediately update the hardware SHIFT layer.
engine.setValue(slot(1), "enabled", 0);
led(1, false);
engine.setValue(slot(1), "enabled", 1);
led(1, true);
engine.setValue(unit, route(1), 0);
led(1, false);
engine.setValue(unit, route(2), 1);
led(1, false);
shift(1, false);
shift(2, true);
led(1, true);
press(1);
assert.equal(engine.getValue(unit, route(2)), 0);
assert.equal(engine.getValue(slot(1), "enabled"), 0);
shift(2, false);

// Both decks use the software pad's shared slot, not a private effect copy.
reset();
shift(1, true);
press(1);
shift(1, false);
shift(2, true);
press(1);
assert.equal(engine.getValue(unit, route(1)), 1);
assert.equal(engine.getValue(unit, route(2)), 1);
press(1);
assert.equal(engine.getValue(unit, route(1)), 1);
assert.equal(engine.getValue(slot(1), "enabled"), 0);
shift(2, false);

// CFX is already enabled at startup. FX4 shows it without requiring a press.
led(4, true);
shift(1, true);
press(4);
assert.equal(engine.getValue(cfx(1), "enabled"), 0);
assert.equal(engine.getValue(cfx(2), "enabled"), 1);
led(4, false);
engine.setValue(cfx(1), "enabled", 1);
led(4, true);
shift(1, false);
engine.setValue(deck(1), "play", 1);
engine.setValue(deck(2), "play", 1);
press(4, false);
assert.equal(engine.getValue(cfx(1), "enabled"), 0);
assert.equal(engine.getValue(cfx(2), "enabled"), 0);
led(4, false);
press(4, false);
led(4, true);

// With only one deck playing, unshifted CFX leaves the other deck alone.
engine.setValue(deck(2), "play", 0);
press(4, false);
assert.equal(engine.getValue(cfx(1), "enabled"), 0);
assert.equal(engine.getValue(cfx(2), "enabled"), 1);
// With both stopped, prefer the loaded deck.
engine.setValue(deck(1), "play", 0);
engine.setValue(deck(2), "track_loaded", 1);
press(4, false);
assert.equal(engine.getValue(cfx(1), "enabled"), 0);
assert.equal(engine.getValue(cfx(2), "enabled"), 0);
led(4, false);

// Ambiguous two-SHIFT presses must not modify either deck.
shift(1, true);
shift(2, true);
const before = new Map(values);
press(1);
press(4);
assert.deepEqual(values, before);
shift(1, false);
shift(2, false);
dj.shutdown();
console.log("Inpulse 500 PADFX: MIDI bindings, audio routing, QML parity and LEDs passed.");
