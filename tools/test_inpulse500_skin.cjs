const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Execute the actual QML action bodies without compiling or launching Mixxx.
// This validates control semantics, not Qt bindings or visual layout.
function body(source, marker) {
    const start = source.indexOf(marker);
    assert.ok(start >= 0, marker);
    const open = source.indexOf("{", start);
    let depth = 1, end = open + 1;
    while (depth && end < source.length) {
        if (source[end] === "{") { depth++; }
        if (source[end] === "}") { depth--; }
        end++;
    }
    assert.equal(depth, 0);
    return source.slice(open + 1, end - 1);
}
const deck = fs.readFileSync("res/qml/Skins/LABARUM/LabarumDeckCard.qml", "utf8");
const beat = fs.readFileSync("res/qml/Skins/LABARUM/LabarumBeatFx.qml", "utf8");
const syncPads = body(deck, "function syncPads()");
for (const mode of [7, -7, 1, 8, 5, -5]) {
    const page = {herculesFxUnit: 3, hardwareMode: {value: mode}, padMode: 4};
    vm.runInNewContext("(function() {" + syncPads + "})()", page);
    assert.equal(page.padMode, mode === 1 ? 0 : mode === 8 ? 2 : Math.abs(mode) === 5 ? 3 : 5);
}
// Compare the skin's actual jump order with each XML-dispatched MIDI pad.
const createController = require("./inpulse500_test_helpers.cjs");
const jumpSteps = vm.runInNewContext("(function(dedicated, shifted) {" + body(deck, "function jumpSteps(") + "})");
assert.deepEqual(Array.from(jumpSteps(false, false)), [-16, -8, -4, -1, 1, 4, 8, 16]);
for (const count of [2, 4]) {
    const {engine, button, send, leds, writes, dj} = createController(count);
    for (let n = 1; n <= count; ++n) {
        const side = n % 2 ? 1 : 2;
        const group = `[Channel${n}]`;
        const status = 0x95 + side;
        const shift = down => send((down ? 0x90 : 0x93) + side, 4, down ? 127 : 0);
        button(0x90, 0x13 + n);
        shift(true);
        button(0x90 + side, 0x13);
        shift(false);
        assert.equal(Math.abs(engine.getValue(group, "hercules_pad_mode")), 5);
        assert.equal(leds.get(status * 256 + 0x40), 0);
        const before = writes.length;
        button(status, 0x40);
        assert.equal(writes.length, before, "No action on an unseparated track");
        engine.setValue(group, "stem_count", 4);
        const stems = [4, 1, 2, 3].map(i => `[Channel${n}_Stem${i}]`);
        const mutes = () => stems.map(g => engine.getValue(g, "mute"));
        for (let i = 0; i < 4; ++i) {
            button(status, 0x40 + i);
            assert.deepEqual(mutes(), stems.map((_, j) => Number(j === i)));
            engine.setValue(stems[i], "mute", 0);
            assert.equal(leds.get(status * 256 + 0x40 + i), 127);
            button(status, 0x44 + i);
            assert.deepEqual(mutes(), stems.map((_, j) => Number(j !== i)));
            assert.equal(leds.get(status * 256 + 0x44 + i), 0x5C);
            button(status, 0x44 + i);
            assert.deepEqual(mutes(), [0, 0, 0, 0]);
        }
        shift(true);
        button(status, 0x49);
        assert.equal(engine.getValue(group, "pitch_down"), 1);
        assert.deepEqual(mutes(), [0, 0, 0, 0]);
        button(0x90 + side, 0x16);
        assert.equal(Math.abs(engine.getValue(group, "hercules_pad_mode")), 8);
        for (const shifted of [true, false]) {
            if (!shifted) shift(false);
            const held = engine.getValue(group, "hercules_shift");
            assert.equal(held, Number(shifted));
            const steps = jumpSteps(true, held);
            for (let i = 0; i < 8; ++i) {
                const step = steps[i];
                assert.equal(step, (i % 2 ? 1 : -1) * (shifted ? 16 : 1) * 2 ** Math.floor(i / 2));
                button(status, (shifted ? 0x78 : 0x70) + i);
                const key = `beatjump_${Math.abs(step)}_${step < 0 ? "backward" : "forward"}`;
                assert.equal(engine.getValue(group, key), true, group + key);
            }
        }
    }
    dj.shutdown();
}
const knob = fs.readFileSync("res/qml/Skins/LABARUM/LabarumKnob.qml", "utf8");
const positionBody = body(knob, "function setPosition(");
for (const position of [0, 0.25, 0.5, 0.75, 1]) {
    const ctx = {position, bipolarDeck: "[Channel3]", direction: {value: 1}, paramControl: {}};
    vm.runInNewContext("(function() {" + positionBody + "})()", ctx);
    assert.equal(ctx.paramControl.parameter, Math.abs(2 * position - 1));
    assert.equal(ctx.direction.value, position < 0.5 ? -1 : 1);
}
const cfxLabel = body(deck, "function cfxLabel()");
const presets = [{display: "Filter", name: "Internal"}, {name: "Echo"}];
const quickChainPresetModel = {get: row => presets[row] || {}};
for (const [value, expected] of [[0, "Filter"], [1, "Echo"], [-1, "CFX"]]) {
    assert.equal(vm.runInNewContext("(function() {" + cfxLabel + "})()", {
        Mixxx: {EffectsManager: {quickChainPresetModel}}, cfxLoaded: {value},
    }), expected);
}
const pad = deck.slice(deck.indexOf("id: padFxItem"));
const padClick = body(pad, "onClicked:");
const padHold = body(pad, "onPressAndHold:");
assert.ok(pad.includes('group: padFxItem.sGroup; key: "next_effect"'));
for (const unit of [0, 1, 2, 3, 4]) {
    for (const slot of [1, 2, 3]) {
        const pulses = [];
        const state = {
            root: {herculesFxUnit: unit, focusFx() { assert.ok(unit); }},
            padFxItem: {modelData: slot}, fxSlotFocus: {value: 0},
            slotNext: {set value(v) { pulses.push(v); }},
            slotEn: Object.freeze({value: 1}), unitDeckEn: Object.freeze({value: 0}),
        };
        vm.runInNewContext('"use strict";' + padHold, state);
        assert.deepEqual(pulses, [1, 0]);
        assert.equal(state.fxSlotFocus.value, slot);
    }
}
for (const unit of [1, 2, 3, 4]) {
    const state = {
        root: {herculesFxUnit: unit, focusFx() {}},
        fxSlotFocus: {value: 0}, padFxItem: {modelData: 3},
        unitDeckEn: {value: 1},
        slotEn: {value: 0},
    };
    vm.runInNewContext(padClick, state);
    assert.equal(state.slotEn.value, 1);
    assert.equal(state.fxSlotFocus.value, 3);
    assert.equal(state.unitDeckEn.value, 1);
    vm.runInNewContext(padClick, state);
    assert.equal(state.slotEn.value, 0);
    assert.equal(state.unitDeckEn.value, 1, "Turning off one slot must keep the deck's other effects routed");
}
// Without Hercules, preserve the pre-existing PADFX behavior.
const legacy = {root: {herculesFxUnit: 0}, unitDeckEn: {value: 0}, slotEn: {value: 0}};
vm.runInNewContext(padClick, legacy);
assert.equal(legacy.unitDeckEn.value, 1);
assert.equal(legacy.slotEn.value, 1);
vm.runInNewContext(padClick, legacy);
assert.equal(legacy.unitDeckEn.value, 0);
assert.equal(legacy.slotEn.value, 0);

const toggle = body(beat, "function toggleFxPower()");
const state = {
    root: {dedicatedFx: true, isFxActive: false},
    unitEnableCtrl: {value: 0}, slotEnableCtrl: {value: 0}, ownRoute: {value: 0},
};
vm.runInNewContext("(function() {" + toggle + "})()", state);
assert.equal(state.unitEnableCtrl.value, 0);
assert.equal(state.slotEnableCtrl.value, 1);
assert.equal(state.ownRoute.value, 0);
state.root.isFxActive = true;
vm.runInNewContext("(function() {" + toggle + "})()", state);
assert.equal(state.slotEnableCtrl.value, 0);
assert.equal(state.ownRoute.value, 0);

// Recreating the wing in portrait/landscape must not reset dedicated FX.
const initialize = body(beat, "Component.onCompleted:");
const existing = {
    root: {dedicatedFx: true}, unitEnableCtrl: {value: 0},
    slot1EnableCtrl: {value: 1}, slot2EnableCtrl: {value: 1}, slot3EnableCtrl: {value: 0},
};
vm.runInNewContext("(function() {" + initialize + "})()", existing);
assert.equal(existing.unitEnableCtrl.value, 0);
assert.equal(existing.slot1EnableCtrl.value, 1);
assert.equal(existing.slot2EnableCtrl.value, 1);

// Check every slot binding follows the chosen deck, including effect parameters.
assert.ok(!/group:\s*["`]\[EffectRack1_EffectUnit1/.test(beat));
assert.ok(deck.includes("getEffectSlot(root.padFxUnit, modelData)"));
console.log("Inpulse 500: STEM, JUMP, actual PADFX/BEAT FX action bodies and deck-specific bindings passed (no Qt render).");
