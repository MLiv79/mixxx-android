const assert = require("node:assert/strict");
const createController = require("./inpulse500_test_helpers.cjs");

const {engine, dj, send, button} = createController();
function set(group, key, value) { engine.setParameter(group, key, value); }
function get(group, key) { return engine.getParameter(group, key); }
function select(n) { button(0x90, 0x13 + n); }
function move14(side, cc, value) {
    send(0xB0 + side, cc, value >> 7);
    send(0xB0 + side, cc + 32, value & 127);
}
// All absolute controls use normalized software values and wait for pickup.
for (const side of [1, 2]) {
    const first = `[Channel${side}]`, second = `[Channel${side + 2}]`;
    const controls = [[0, "volume"], [5, "pregain"], [8, "rate"],
        [2, "parameter1"], [3, "parameter2"], [4, "parameter3"]];
    for (const [cc, key] of controls) {
        const eq = key.startsWith("parameter");
        const a = eq ? `[EqualizerRack1_${first}_Effect1]` : first;
        const b = eq ? `[EqualizerRack1_${second}_Effect1]` : second;
        set(a, key, 0.25); set(b, key, 0.75);
        select(side);
        move14(side, cc, 0);
        assert.equal(get(a, key), 0.25);
        move14(side, cc, 4096);
        assert.ok(Math.abs(get(a, key) - 0.25) < 0.0001);
        move14(side, cc, 5000);
        const saved = get(a, key);
        assert.ok(saved > 0.25);
        select(side + 2);
        // A delayed LSB from the old deck cannot combine with its old MSB.
        send(0xB0 + side, cc + 32, 127);
        assert.equal(get(b, key), 0.75);
        move14(side, cc, 5000);
        assert.equal(get(b, key), 0.75);
        move14(side, cc, 12288);
        move14(side, cc, 13000);
        assert.ok(get(b, key) > 0.75);
        assert.equal(get(a, key), saved);
        // A touchscreen edit rearms pickup even without switching deck.
        set(b, key, 0.2);
        move14(side, cc, 14000);
        assert.equal(get(b, key), 0.2);
        move14(side, cc, 3000);
        assert.ok(get(b, key) < 0.2);
    }
}
// FILTER/FX follows deck N's macro, not the physical side's old shared unit.
const unit = n => `[EffectRack1_EffectUnit${n}]`;
const slot = n => `[EffectRack1_EffectUnit${n}_Effect1]`;
for (let n = 1; n <= 4; ++n) {
    set(slot(n), "enabled", 1);
    set(unit(n), "super1", 0.5);
    set(`[Channel${n}]`, "hercules_fx_side", -1);
    set(unit(n), "mix", 0.7);
}
for (const n of [1, 3, 2, 4]) {
    const side = n % 2 ? 1 : 2;
    select(n);
    const other = Array.from({length: 4}, (_, i) => get(unit(i + 1), "super1"));
    send(0xB0 + side, 1, 64);
    assert.equal(get(unit(n), "super1"), 0.5);
    send(0xB0 + side, 1, 32);
    assert.equal(get(unit(n), "super1"), 0.5);
    send(0xB0 + side, 1, 0);
    assert.equal(get(unit(n), "super1"), 1);
    send(0xB0 + side, 1, 64);
    assert.equal(get(unit(n), "super1"), 0);
    send(0xB0 + side, 1, 127);
    assert.equal(get(unit(n), "super1"), 1);
    assert.equal(get(unit(n), "mix"), 0.7, "Macro is not dry/wet intensity");
    for (let i = 1; i <= 4; ++i) {
        if (i !== n) { assert.equal(get(unit(i), "super1"), other[i - 1]); }
    }
    set(`[Channel${n}]`, "hercules_fx_side", -1);
    set(unit(n), "super1", 0.5);
    send(0xB0 + side, 1, 96);
    send(0xB0 + side, 1, 88);
    assert.equal(get(unit(n), "super1"), 0.5, "Opposite side must not engage pickup");
    send(0xB0 + side, 1, 32);
    send(0xB0 + side, 1, 16);
    assert.equal(get(unit(n), "super1"), 0.75);
    // Changing to filter mode requires a new pickup on the independent CFX.
    set(slot(n), "enabled", 0);
    const quick = `[QuickEffectRack1_[Channel${n}]]`;
    set(quick, "super1", 0.5);
    send(0xB0 + side, 1, 120);
    assert.equal(get(quick, "super1"), 0.5);
    send(0xB0 + side, 1, 64);
    send(0xB0 + side, 1, 32);
    assert.equal(get(quick, "super1"), 0.25);
}
dj.shutdown();
console.log("Inpulse 500: volume/EQ/gain/tempo/FX pickup, stale MIDI and independent macro controls passed.");
