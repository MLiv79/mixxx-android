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
const padClick = body(deck.slice(deck.indexOf("id: padFxItem")), "onClicked:");
for (const unit of [1, 2, 3, 4]) {
    const state = {
        root: {herculesFxUnit: unit},
        unitDeckEn: {value: 1},
        slotEn: {value: 0},
    };
    vm.runInNewContext(padClick, state);
    assert.equal(state.slotEn.value, 1);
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
assert.equal(state.unitEnableCtrl.value, 1);
assert.equal(state.slotEnableCtrl.value, 1);
assert.equal(state.ownRoute.value, 1);
state.root.isFxActive = true;
vm.runInNewContext("(function() {" + toggle + "})()", state);
assert.equal(state.slotEnableCtrl.value, 0);
assert.equal(state.ownRoute.value, 1);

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
console.log("Inpulse 500: actual PADFX/BEAT FX action bodies and deck-specific bindings passed (no Qt render).");
