const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

module.exports = function createController(count = 4) {
    const values = new Map(), listeners = new Map(), leds = new Map();
    const writes = [];
    const engine = {
        getValue(group, key) { return values.get(group + key) ?? 0; },
        getParameter(group, key) { return this.getValue(group, key); },
        setParameter(group, key, value) { this.setValue(group, key, value); },
        setValue(group, key, value) {
            writes.push([group, key, value]);
            if (this.getValue(group, key) === value) { return; }
            values.set(group + key, value);
            for (const fn of [...(listeners.get(group + key) ?? [])]) {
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
        beginTimer() { return 1; },
        stopTimer() {},
    };
    const context = vm.createContext({
        engine,
        ColorMapper: function() {},
        script: {
            deckFromGroup: group => Number(group?.match(/\d+/)?.[0]),
            absoluteLinInverse: (value, min, max, low, high) => low + (value - min) / (max - min) * (high - low),
            toggleControl: (group, key) => engine.setValue(group, key, engine.getValue(group, key) ? 0 : 1),
        },
        midi: {sendShortMsg: (status, note, value) => leds.set(status * 256 + note, value)},
    });
    for (const file of ["midi-components-0.0.js", "Hercules-DJControl-Inpulse-500-script.js"]) {
        vm.runInContext(fs.readFileSync("res/controllers/" + file, "utf8"), context, {filename: file});
    }
    const dj = context.DJCi500;
    engine.setValue("[App]", "num_decks", count);
    for (let n = 1; n <= 4; ++n) {
        engine.setValue(`[EffectRack1_EffectUnit${n}]`, "enabled", 1);
        engine.setValue(`[EffectRack1_EffectUnit${n}]`, "mix", 0.5);
        engine.setValue(`[QuickEffectRack1_[Channel${n}]]`, "super1", 0.5);
    }
    // Exercise full init as well as the actual XML dispatch.
    dj.init();
    const xml = fs.readFileSync("res/controllers/Hercules_DJControl_Inpulse_500.midi.xml", "utf8");
    const bindings = new Map();
    for (const [, block] of xml.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<control>([\s\S]*?)<\/control>/g)) {
        const field = name => block.match(new RegExp("<" + name + ">(.*?)</" + name + ">"))[1];
        const address = Number(field("status")) * 256 + Number(field("midino"));
        assert.ok(!bindings.has(address), `Duplicate binding ${address.toString(16)}`);
        bindings.set(address, {key: field("key"), group: field("group"), scripted: block.includes("<script-binding")});
    }
    function send(status, note, value) {
        const binding = bindings.get(status * 256 + note);
        assert.ok(binding?.scripted, `Missing script binding ${status.toString(16)}:${note.toString(16)}`);
        const path = binding.key.replace(/\[(\d+)\]/g, ".$1").split(".");
        const name = path.pop();
        const owner = path.reduce((object, part) => object[part], context);
        owner[name](status & 15, note, value, status, binding.group);
    }
    function button(status, note) { send(status, note, 127); send(status, note, 0); }
    return {engine, dj, leds, values, writes, send, button, context};
};
