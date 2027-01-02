const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const values = new Map(), listeners = new Map(), leds = new Map(), timers = new Map();
let nextTimer = 1;
const engine = {
    getValue(group, key) {
        return values.get(group + key) ?? 0;
    },
    setValue(group, key, value) {
        values.set(group + key, value);
        if (key === "beatlooproll_1_activate") {
            values.set(group + "loop_enabled", value);
            values.set(group + "slip_enabled", value);
        }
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
    beginTimer(ms, callback, once) {
        assert.ok(Number.isInteger(ms) && ms >= 20 && once);
        timers.set(nextTimer, {ms, callback});
        return nextTimer++;
    },
    stopTimer(id) {
        assert.ok(timers.delete(id));
    },
    softTakeover() {},
    softTakeoverIgnoreNextValue() {},
};
function tick() {
    assert.equal(timers.size, 1);
    const [id, timer] = timers.entries().next().value;
    timers.delete(id);
    timer.callback();
    return timer.ms;
}
const context = vm.createContext({
    engine,
    ColorMapper: function() {},
    script: {
        deckFromGroup: group => Number(group?.match(/\d+/)?.[0]),
        absoluteLinInverse: (value, min, max, low, high) => low + (value - min) / (max - min) * (high - low),
    },
    midi: {sendShortMsg: (status, note, value) => leds.set(status * 256 + note, value)},
});
for (const file of ["midi-components-0.0.js", "Hercules-DJControl-Inpulse-500-script.js"]) {
    vm.runInContext(fs.readFileSync("res/controllers/" + file, "utf8"), context, {filename: file});
}
const dj = context.DJCi500;
engine.setValue("[App]", "num_samplers", 16);
const decks = [new dj.Deck([1, 3], 1), new dj.Deck([2, 4], 2)];
[dj.deckA, dj.deckB] = decks;
const xml = fs.readFileSync("res/controllers/Hercules_DJControl_Inpulse_500.midi.xml", "utf8");
const inputs = new Map();
for (const [, block] of xml.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<control>([\s\S]*?)<\/control>/g)) {
    const field = name => block.match(new RegExp("<" + name + ">(.*?)</" + name + ">"))[1];
    const address = Number(field("status")) * 256 + Number(field("midino"));
    assert.ok(!inputs.has(address), "Duplicate MIDI input " + address.toString(16));
    inputs.set(address, block);
    if (block.includes("<script-binding")) {
        const key = field("key");
        const handler = key.replace(/\[(\d+)\]/g, ".$1").split(".")
            .reduce((parent, part) => parent?.[part], context);
        assert.equal(typeof handler, "function", key);
    }
}
for (const status of [0x96, 0x97]) {
    for (let note = 0; note < 128; ++note) {
        assert.ok(inputs.has(status * 256 + note));
    }
}
for (const [cc, key] of [[3, "gain"], [4, "headGain"], [5, "headMix"]]) {
    for (const [offset, part] of [[0, "msb"], [32, "lsb"]]) {
        const input = inputs.get(0xB000 + cc + offset);
        assert.ok(input.includes("<group>[Master]</group>"));
        assert.ok(input.includes("<key>" + key + "</key>"));
        assert.ok(input.includes("<fourteen-bit-" + part + "/>"));
    }
}
engine.setValue("[Master]", "headMix", -0.3);
dj.masterPfl(0, 2, 127);
dj.masterPfl(0, 2, 0);
assert.equal(engine.getValue("[Master]", "headMix"), 1);
dj.masterPfl(3, 2, 127);
assert.equal(engine.getValue("[Master]", "headMix"), -0.3);
const assistant = "[MusicAssistant]";
for (const [address, name] of [[0x9000, "energyPush"], [0x9001, "browserModifier"],
    [0x9003, "assistant"],
    [0x9303, "toggleAutoDj"],
    [0xB001, "moveLibrary"], [0xB002, "fastBrowse"],
    [0x910D, "loadSelection"], [0x920D, "loadSelection"]]) {
    assert.ok(inputs.get(address).includes("<key>DJCi500." + name + "</key>"));
}
dj.initEnergy();
for (const [level, color] of [0, 2, 6, 7, 8, 10, 12].entries()) {
    engine.setValue(assistant, "master_energy", level);
    assert.equal(leds.get(0x9004), color);
}
dj.moveLibrary(0, 1, 1);
assert.equal(engine.getValue("[Library]", "MoveDown"), 1);
dj.energyPush(0, 0, 127);
dj.moveLibrary(0, 1, 127);
assert.equal(engine.getValue(assistant, "target"), 5);
assert.equal(leds.get(0x9004), 10);
assert.equal(engine.getValue("[Library]", "MoveUp"), 0);
dj.moveLibrary(0, 1, 120);
assert.equal(engine.getValue(assistant, "target"), 1);
dj.moveLibrary(0, 1, 10);
assert.equal(engine.getValue(assistant, "target"), 6);
engine.setValue(assistant, "master_energy", 2);
assert.equal(leds.get(0x9004), 12);
dj.energyPush(0, 0, 0);
assert.equal(leds.get(0x9004), 6);
assert.ok(!values.has("[Library]MoveFocusForward"));
dj.energyPush(0, 0, 127);
dj.energyPush(0, 0, 0);
assert.ok(values.has("[Library]MoveFocusForward"));
dj.browserModifier(0, 1, 127);
dj.fastBrowse(0, 2, 127);
dj.browserModifier(0, 1, 0);
assert.equal(engine.getValue(assistant, "visible"), 0);
assert.equal(engine.getValue("[Playlist]", "SelectTrackKnob"), -10);
dj.fastBrowse(0, 2, 1);
assert.equal(engine.getValue("[Playlist]", "SelectTrackKnob"), 10);
// Dispatch the physical Assistant address through the XML binding.
const assistantKey = inputs.get(0x9003).match(/<key>DJCi500\.(.*?)<\/key>/)[1];
engine.setValue("[AutoDJ]", "enabled", 0);
dj[assistantKey](0, 3, 127);
dj[assistantKey](0, 3, 0);
assert.equal(engine.getValue(assistant, "visible"), 1);
assert.equal(engine.getValue("[AutoDJ]", "enabled"), 0);
dj.moveLibrary(0, 1, 3);
assert.equal(engine.getValue(assistant, "scroll"), 3);
dj.loadSelection(2, 13, 127, 0x92, "[Channel2]");
assert.equal(engine.getValue(assistant, "load"), 2);
engine.setValue("[AutoDJ]", "enabled", 1);
dj[assistantKey](0, 3, 127);
dj[assistantKey](0, 3, 0);
assert.equal(engine.getValue(assistant, "visible"), 0);
assert.equal(engine.getValue("[AutoDJ]", "enabled"), 1);
const assistantLed = [...xml.matchAll(/<output>([\s\S]*?)<\/output>/g)]
    .map(match => match[1]).find(block => block.includes("<status>0x90</status>") &&
        block.includes("<midino>0x03</midino>"));
assert.ok(assistantLed.includes("<group>[MusicAssistant]</group>"));
assert.ok(assistantLed.includes("<key>visible</key>"));
// SHIFT + ASSISTANT toggles AutoDJ once on press, leaving the panel and library alone.
const autoDjKey = inputs.get(0x9303).match(/<key>DJCi500\.(.*?)<\/key>/)[1];
const libraryVisible = engine.getValue("[Skin]", "mobile_library_toggle");
for (const panelVisible of [0, 1]) {
    engine.setValue(assistant, "visible", panelVisible);
    engine.setValue("[AutoDJ]", "enabled", 0);
    dj[autoDjKey](3, 3, 127);
    assert.equal(engine.getValue("[AutoDJ]", "enabled"), 1);
    dj[autoDjKey](3, 3, 0);
    assert.equal(engine.getValue("[AutoDJ]", "enabled"), 1);
    dj[autoDjKey](3, 3, 127);
    assert.equal(engine.getValue("[AutoDJ]", "enabled"), 0);
    dj[autoDjKey](3, 3, 0);
    assert.equal(engine.getValue("[AutoDJ]", "enabled"), 0);
    assert.equal(engine.getValue(assistant, "visible"), panelVisible);
    assert.equal(engine.getValue("[Skin]", "mobile_library_toggle"), libraryVisible);
}
engine.setValue(assistant, "visible", 0);
for (const [side, deck] of decks.entries()) {
    const status = 0x96 + side;
    const channel = side + 6;
    dj.initSlicer(deck.currentDeck, status);
    deck.setCurrentDeck(deck.currentDeck);
    for (let i = 1; i <= 8; ++i) {
        const slot = "[Sampler" + (8 * side + i) + "]";
        const button = deck.samplerButtons[i];
        const note = 0x2F + i;
        assert.equal(button.group, slot);
        const checkLed = color => {
            assert.equal(leds.get(status * 256 + note), color);
            assert.equal(leds.get(status * 256 + note + 8), color);
        };
        checkLed(0);
        button.input(channel, note, 127, status);
        assert.equal(engine.getValue(slot, "LoadSelectedTrack"), 1);
        engine.setValue(slot, "track_loaded", 1);
        checkLed(0x42);
        button.input(channel, note, 127, status);
        assert.equal(engine.getValue(slot, "cue_gotoandplay"), 1);
        engine.setValue(slot, "play", 1);
        checkLed(0x63);
        engine.setValue(slot, "repeat", 1);
        checkLed(0x74);
        deck.shift();
        button.input(channel, note + 8, 127, status);
        assert.equal(engine.getValue(slot, "play"), 0);
        checkLed(0x42);
        button.input(channel, note + 8, 0, status);
        button.input(channel, note + 8, 127, status);
        assert.equal(engine.getValue(slot, "eject"), 1);
        button.input(channel, note + 8, 0, status);
        deck.unshift();
        engine.setValue(slot, "track_loaded", 0);
        checkLed(0);
    }
}
const group = "[Channel1]";
const set = (key, value) => engine.setValue(group, key, value);
const get = key => engine.getValue(group, key);
const pad = (i, value = 127) => decks[0].slicerButtons[i].input(6, 0x1F + i, value, 0x96);
set("track_loaded", 1);
set("play", 1);
set("beat_distance", 0.25);
let position = 2317;
for (let i = 0; i < 6; ++i) {
    set("beat_prev", position);
    position += 44000 + i * 231;
    set("beat_next", position);
    set("beat_in_bar", i % 4 + 1);
}
for (const bpm of [0, -1, Number.MIN_VALUE, NaN, Infinity]) {
    set("bpm", bpm);
    pad(1);
    assert.equal(timers.size, 0);
    assert.equal(get("slip_enabled"), 0);
}
set("bpm", 120);
set("beat_next", get("beat_prev"));
pad(3);
assert.equal(timers.size, 0);
set("beat_next", position);
pad(2);
assert.equal(get("beatjump"), -4.25);
pad(2, 0);
assert.equal(tick(), 100);
assert.equal(tick(), 275);
assert.equal(get("slip_enabled"), 0);
for (const slip of [0, 1]) {
    for (const loop of [0, 1]) {
        set("slip_enabled", slip);
        set("loop_enabled", loop);
        pad(3);
        const stale = timers.values().next().value.callback;
        pad(6);
        pad(3, 0);
        stale();
        assert.equal(timers.size, 1);
        assert.equal(get("loop_enabled"), 0);
        tick();
        assert.equal(get("beatlooproll_1_activate"), 1);
        pad(6, 0);
        assert.equal(get("beatlooproll_1_activate"), 0);
        if (slip || loop) {
            tick();
        }
        assert.equal(get("slip_enabled"), slip);
        assert.equal(get("loop_enabled"), loop);
    }
}
pad(1);
tick();
decks[0].padSelectButtons[4].input(1, 0x12, 127, 0x91);
assert.equal(get("slip_enabled"), 1);
assert.equal(get("loop_enabled"), 1);
assert.equal(timers.size, 0);
const right = "[Channel2]";
for (const [key, value] of Object.entries({
    track_loaded: 1, play: 1, bpm: 128, beat_prev: 8712, beat_next: 50712,
    beat_in_bar: 3, beat_distance: 0.125,
})) {
    engine.setValue(right, key, value);
}
decks[1].slicerButtons[8].input(7, 0x27, 127, 0x97);
assert.equal(engine.getValue(right, "beatjump"), 4.875);
assert.equal(leds.get(0x9727), 0x62);
tick();
assert.equal(engine.getValue(right, "beatlooproll_1_activate"), 1);
decks[1].slicerButtons[1].input(7, 0x20, 127, 0x97);
assert.equal(engine.getValue(right, "beatlooproll_1_activate"), 0);
decks[1].slicerButtons[8].input(7, 0x27, 0, 0x97);
tick();
assert.equal(engine.getValue(right, "beatlooproll_1_activate"), 1);
engine.setValue(right, "track_loaded", 0);
assert.equal(engine.getValue(right, "slip_enabled"), 0);
assert.equal(timers.size, 0);
pad(8);
dj.shutdown();
assert.equal(leds.get(0x9004), 0);
assert.equal(timers.size, 0);
