const assert = require("node:assert/strict");
const createController = require("./inpulse500_test_helpers.cjs");

for (const count of [2, 4]) {
    const {engine, dj, leds, button, send, writes} = createController(count);
    const unit = n => `[EffectRack1_EffectUnit${n}]`;
    const slot = (n, i) => `[EffectRack1_EffectUnit${n}_Effect${i}]`;
    const deck = n => `[Channel${n}]`;
    const route = n => `group_${deck(n)}_enable`;
    const read = (group, key) => engine.getValue(group, key);
    const set = (group, key, value) => engine.setValue(group, key, value);
    function select(n) { button(0x90, 0x13 + n); }
    function pad(side, n, shifted = false) { button(0x95 + side, 0x5F + n + (shifted ? 8 : 0)); }
    function shift(side, down) { send((down ? 0x90 : 0x93) + side, 4, down ? 127 : 0); }

    assert.equal(dj.deckA.currentDeck, deck(1));
    assert.equal(dj.deckB.currentDeck, deck(2));
    assert.equal(leds.get(0x9014), 127);
    assert.equal(leds.get(0x9015), 127);
    assert.equal(leds.get(0x9016), 0);
    assert.equal(leds.get(0x9017), 0);
    if (count === 2) {
        select(3); select(4);
        assert.equal(dj.deckA.currentDeck, deck(1));
        assert.equal(dj.deckB.currentDeck, deck(2));
    }
    for (let n = 1; n <= count; ++n) {
        const side = n % 2 ? 1 : 2;
        select(n);
        const physical = side === 1 ? dj.deckA : dj.deckB;
        assert.equal(physical.currentDeck, deck(n));
        assert.equal(read(deck(n), "hercules_controlled"), side);
        assert.equal(read(deck(n), "hercules_fx_unit"), n);
        assert.equal(leds.get(0x9000 + 0x13 + n), 127);
        shift(side, true);
        button(0x90 + side, 0x15);
        shift(side, false);
        assert.equal(Math.abs(read(deck(n), "hercules_pad_mode")), 7);
        assert.equal(Math.abs(read(deck(1), "hercules_fx_focus")), n);
        // Both normal and shifted pads use this deck's own unit.
        for (const i of [1, 2, 3]) {
            pad(side, i);
            assert.equal(read(unit(n), "focused_effect"), i);
            assert.equal(read(slot(n, i), "enabled"), 1);
            for (const offset of [0, 8]) {
                assert.equal(leds.get((0x95 + side) * 256 + 0x5F + i + offset), 127);
            }
        }
        pad(side, 4);
        assert.equal(read(unit(n), route(n)), 1);
        pad(side, 8);
        assert.equal(read(unit(n), "enabled"), 0);
        assert.equal(read(slot(n, 1), "enabled"), 1); // bypass preserves selection
        shift(side, true);
        for (const i of [1, 2, 3]) {
            pad(side, i, true);
            assert.equal(read(slot(n, i), "effect_selector"), 1);
        }
        pad(side, 8, true);
        assert.equal(read(unit(n), "enabled"), 1);
        pad(side, 4, true);
        assert.equal(read(unit(n), route(n)), 0);
        shift(side, false);
        const quick = `[QuickEffectRack1_${deck(n)}]`;
        pad(side, 5); assert.equal(read(quick, "chain_preset_selector"), -1);
        pad(side, 6); assert.equal(read(quick, "chain_preset_selector"), 1);
        pad(side, 7); assert.equal(read(quick, "enabled"), 1);
        shift(side, true);
        pad(side, 5, true); assert.equal(read(quick, "chain_preset_selector"), -1);
        pad(side, 6, true); assert.equal(read(quick, "chain_preset_selector"), 1);
        pad(side, 7, true); assert.equal(read(quick, "enabled"), 0);
        shift(side, false);
        // Software changes update the pads immediately, in both SHIFT banks.
        set(slot(n, 2), "enabled", 0);
        assert.equal(leds.get((0x95 + side) * 256 + 0x61), 0x7C);
        assert.equal(leds.get((0x95 + side) * 256 + 0x69), 0x7C);
        // Neither deck routes nor downstream buses can cross-feed a dedicated unit.
        for (let other = 1; other <= count; ++other) {
            if (other !== n) {
                set(unit(n), route(other), 1);
                assert.equal(read(unit(n), route(other)), 0);
            }
        }
        set(unit(n), "group_[Master]_enable", 1);
        assert.equal(read(unit(n), "group_[Master]_enable"), 0);
    }
    // Switching decks changes feedback, never effect state, routing or level.
    const before = [];
    for (let n = 1; n <= count; ++n) {
        set(unit(n), "super1", n / 5);
        before.push([read(unit(n), "super1"), read(unit(n), "mix"), read(unit(n), route(n)), read(slot(n, 1), "enabled")]);
    }
    for (const n of [1, 2, count, 1]) { select(n); }
    for (let n = 1; n <= count; ++n) {
        assert.deepEqual([read(unit(n), "super1"), read(unit(n), "mix"), read(unit(n), route(n)), read(slot(n, 1), "enabled")], before[n - 1]);
    }
    if (count === 4) {
        select(3);
        assert.equal(read(deck(1), "hercules_controlled"), 0);
        assert.equal(read(deck(3), "hercules_controlled"), 1);
        // TrackSense bank implementation remains intact; only the mapping's subscription moves.
        set(deck(3), "tracksense_bank", 1);
        assert.equal(dj.deckA.hotcueButtons[1].number, 9);
        set(deck(1), "tracksense_bank", 1);
        set(deck(1), "tracksense_bank", 0);
        assert.equal(dj.deckA.hotcueButtons[1].number, 9);
        set(deck(3), "vu_meter", 0.6);
        select(1); select(3);
        assert.equal(leds.get(0xB140), 75);
        // Sampler banks still belong to physical sides (1-8 / 9-16).
        assert.equal(dj.deckA.samplerButtons[1].group, "[Sampler1]");
        assert.equal(dj.deckB.samplerButtons[1].group, "[Sampler9]");
        set("[App]", "num_decks", 2);
        assert.equal(dj.deckA.currentDeck, deck(1));
        assert.equal(dj.deckB.currentDeck, deck(2));
    } else {
        set("[App]", "num_decks", 4);
        select(3); select(4);
        assert.equal(dj.deckA.currentDeck, deck(3));
        assert.equal(dj.deckB.currentDeck, deck(4));
        assert.equal(read(deck(4), "hercules_fx_unit"), 4);
    }
    const volumeWrites = writes.filter(([, key]) => ["volume", "pregain", "rate"].includes(key));
    assert.equal(volumeWrites.length, 0, "Deck selection must not write physical control values");
    dj.shutdown();
    for (let n = 1; n <= engine.getValue("[App]", "num_decks"); ++n) {
        assert.equal(read(deck(n), "hercules_controlled"), 0);
        assert.equal(read(deck(n), "hercules_fx_unit"), 0);
    }
}
console.log("Inpulse 500: 2/4 decks, Mode 7, routing isolation and controller feedback passed.");
