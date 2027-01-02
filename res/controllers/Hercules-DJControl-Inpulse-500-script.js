// DJControl_Inpulse_500_script.js
//
// ***************************************************************************
// * Mixxx mapping script file for the Hercules DJControl Inpulse 500.
// * Authors: Ev3nt1ne, DJ Phatso, resetreboot
// *    contributions by Kerrick Staley, Bentheshrubber, ThatOneRuffian
//
//  Version 1.6c: (August 2023) resetreboot
//  * Requires Mixxx >= 2.3.4
//  * Volume meters follow correctly the selected channel
//  * Use the full 14 bits for knobs for more precision
//  * Add effects to the PAD 7 mode
//  * Create decks for four channel mode
//  * Change the behavior of the FX buttons, use them as Channel selector, using the LEDs
//    as indicators of current channel.
//
//
//  * When enabling multichannel, ensure:
//    - Beat matching guide follows correctly the selected channels
//
//  * Move the sampler buttons to the Deck component as well as the new effect buttons
//  * Made the filter knob have a function with filter, effect and filter + effect
//  * Use the Hotcue component for hotcues
//  * Use components and add for the rest of the controls:
//    - Play
//    - Cue
//    - Sync
//    - Volume fader
//    - EQs
//    - PFL
//    - Pad Selectors
//    - Loop PADs
//    - Roll PADs
//    - Beat jump PADs
//    - Tone key PADs
//    - Slicer
//    - Loop pot
//    - In and Out loop
//    - Load button
//    - Vinyl
//    - Slip
//    - Quant
//    - Pitch fader
//    - Jog wheels (Using the new JogWheelBasic component!
//      - Also probably fixed the shift behavior not working properly
//
//  * Added option so the browser knob can behave with out of focus window
//
// * Version 1.5c (Summer 2023)
// * Forum: https://mixxx.discourse.group/t/hercules-djcontrol-inpulse-500/19739
// * Wiki: https://mixxx.org/wiki/doku.php/hercules_djcontrol_inpulse_500
//
//  Version 1.0c:
//  * Hot Cue: implementation of the Color API (Work in progress)
//    - Assigned color directly to pad (XML)
//  * Added DECK LED number - On when playing
//  * Moved Beatjump to Pad mode 3 (Slicer)
//  * Set different color for upper (Sampler 1-4) and lower (Sampler 5-8) sampler pads
//
//  Version 1.0 - Based upon Inpulse 300 v1.2 (official)
//
// TO DO:
//  * Browser knob has a ton of colors to do things!
//  * Vinyl + SHIFT led should reflect brake status
//  * Quant + SHIFT led should reflect key lock status
//  * Add beat jump + SHIFT jumps
//
// ****************************************************************************

var DJCi500 = {}; // eslint-disable-line

///////////////////////////////////////////////////////////////
//                       USER OPTIONS                        //
///////////////////////////////////////////////////////////////

// If you are spinning your set list and you have your Mixxx window out
// of focus and you want to be able to use the browser knob to traverse
// the current crate or playlist, set to true. Especially useful to spin
// when using Twitch, VRChat or Second Life
DJCi500.browserOffFocusMode = false;

// Set initial state for vinyl mode button
DJCi500.initialVinylMode = true;

// Colors
DJCi500.PadColorMapper = new ColorMapper({
    0xFF0000: 0x60,
    0xFFFF00: 0x7C,
    0x00FF00: 0x1C,
    0x00FFFF: 0x1F,
    0x0000FF: 0x03,
    0xFF00FF: 0x42,
    0xFF88FF: 0x63,
    0xFFFFFF: 0x7F,
    0x000088: 0x02,
    0x008800: 0x10,
    0x008888: 0x12,
    0x228800: 0x30,
    0x880000: 0x40,
    0x882200: 0x4C,
    0x888800: 0x50,
    0x888888: 0x52,
    0x88FF00: 0x5C,
    0xFF8800: 0x74,
});

// Constants
DJCi500.EFFECT_ONLY_MODE = 1;
DJCi500.FILTER_AND_EFFECT_MODE = 2;

// For key shift pads and beat jump pads
const pairColorsOn = [0x1F, 0x1F, 0x03, 0x03, 0x74, 0x74, 0x60, 0x60];
const pairColorsOff = [0x12, 0x12, 0x02, 0x02, 0x4C, 0x4C, 0x40, 0x40];

///////////////////////////////////////////////////////////////
//                          SLICER                           //
///////////////////////////////////////////////////////////////
DJCi500.slicers = {};

// Master VU Meter callbacks
DJCi500.vuMeterUpdateMaster = function(value, _group, control) {
    // Reserve the red led for peak indicator, this will in turn, make
    // the display more similar (I hope) to what Mixxx VU shows
    value = script.absoluteLinInverse(value, 0.0, 1.0, 0, 124);
    const ctrl = (control === "vu_meter_left") ? 0x40 : 0x41;
    midi.sendShortMsg(0xB0, ctrl, value);
};

DJCi500.vuMeterPeakLeftMaster = function(value, _group, _control) {
    if (value) {
        midi.sendShortMsg(0x90, 0x0A, 0x7F);
    } else {
        midi.sendShortMsg(0x90, 0x0A, 0x00);
    }
};

DJCi500.vuMeterPeakRightMaster = function(value, _group, _control) {
    if (value) {
        midi.sendShortMsg(0x90, 0x0F, 0x7F);
    } else {
        midi.sendShortMsg(0x90, 0x0F, 0x00);
    }
};

// Deck VU Meter callbacks
DJCi500.vuMeterUpdateDeck = function(value, group) {
    // Reserve the red led for peak indicator, this will in turn, make
    // the display more similar (I hope) to what Mixxx VU shows
    value = script.absoluteLinInverse(value, 0.0, 1.0, 0, 125);
    if (DJCi500.deckA.currentDeck === group) {
        midi.sendShortMsg(0xB1, 0x40, value);
    } else if (DJCi500.deckB.currentDeck === group) {
        midi.sendShortMsg(0xB2, 0x40, value);
    }
};

DJCi500.vuMeterPeakDeck = function(value, group, _control) {
    let channel = 0x00;
    if (DJCi500.deckA.currentDeck === group) {
        channel = 0x91;
    } else if (DJCi500.deckB.currentDeck === group) {
        channel = 0x92;
    }

    if (channel > 0x00) {
        if (value) {
            midi.sendShortMsg(channel, 0x39, 0x7F);
        } else {
            midi.sendShortMsg(channel, 0x39, 0x00);
        }
    }
};

DJCi500.numberIndicator = function(value, group, _control) {
    if (DJCi500.deckA.currentDeck === group) {
        midi.sendShortMsg(0x91, 0x30, value);
    } else if (DJCi500.deckB.currentDeck === group) {
        midi.sendShortMsg(0x92, 0x30, value);
    }
};

// Refresh only the pads belonging to the currently selected software decks.
DJCi500.fxSelIndicator = function() { DJCi500.refreshPadFx(); };
DJCi500.fxEnabledIndicator = function() { DJCi500.refreshPadFx(); };

DJCi500.Deck = function(deckNumbers, midiChannel) {
    components.Deck.call(this, deckNumbers);
    // Allow components to access deck variables
    const deckData = this;
    this.side = midiChannel;
    this.padMode = 1;

    // For loop and looprolls
    const fractions = ["0.125", "0.25", "0.5", "1", "2", "4", "8", "16"];
    const shiftFractions = ["0.03125", "0.0625", "32", "64", "128", "256", "512", "512"];

    // For beatjumps
    const jumpValues = ["1", "1", "2", "2", "4", "4", "8", "8"];
    const jumpValuesShift = ["16", "16", "32", "32", "64", "64", "128", "128"];

    // Brake status for this deck
    this.slowPauseSetState = [false, false, false, false];

    // Vinyl button state
    this.vinylButtonState = [DJCi500.initialVinylMode, DJCi500.initialVinylMode, DJCi500.initialVinylMode, DJCi500.initialVinylMode];

    // Pitch ranges and status
    this.pitchRanges = [0.08, 0.10, 0.15, 0.16, 0.24, 0.50, 0.90]; // Select pitch range
    this.pitchRangeId = 0; // id of the array, one for each deck

    // Effect section components
    this.effectEnabled = false;

    // Make sure the shift button remaps the shift actions
    this.shiftButton = new components.Button({
        midi: [0x90 + midiChannel, 0x04],
        input: function(_channel, _control, value, _status, _group) {
            if (value === 0x7F) {
                deckData.shift();
            } else {
                deckData.unshift();
            }
            engine.setValue(deckData.currentDeck, "hercules_shift", deckData.isShifted ? 1 : 0);
        },
    });

    this.loadButton = new components.Button({
        midi: [0x90 + midiChannel, 0x0D],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        unshift: function() {
            this.inKey = "LoadSelectedTrack";
        },
        shift: function() {
            this.inKey = "eject";
        },
    });

    // Transport section
    // Play button, for some reason the group is not correct on this one?
    this.playButton = new components.PlayButton({
        midi: [0x90 + midiChannel, 0x07],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        unshift: function() {
            this.input = function(_channel, _control, value, _status, _group) {
                if (value === 0x7F) {
                    if (engine.getValue(deckData.currentDeck, "play_latched")) {
                        const deck = script.deckFromGroup(deckData.currentDeck);
                        if (deckData.slowPauseSetState[deck - 1]) {
                            engine.brake(deck,
                                1,
                                54);
                        } else {
                            script.toggleControl(deckData.currentDeck, "play");
                        }
                    } else {
                        script.toggleControl(deckData.currentDeck, "play");
                    }
                }
            };
        },
        shift: function() {
            this.input = function(_channel, _control, _value, _status, _group) {
                engine.setValue(deckData.currentDeck, "play_stutter", true);
            };
        },
    });

    this.cueButton = new components.CueButton({
        midi: [0x90 + midiChannel, 0x06],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        shift: function() {
            this.inKey = "start_play";
        },
    });

    this.syncButton = new components.SyncButton({
        midi: [0x90 + midiChannel, 0x05],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        shift: function() {
            this.inKey = "sync_key";
        },
    });

    this.pflButton = new components.Button({
        midi: [0x90 + midiChannel, 0x0C],
        type: components.Button.prototype.types.toggle,
        key: "pfl",
    });

    // Top controls
    // Vinyl button
    this.vinylButton = new components.Button({
        midi: [0x90 + midiChannel, 0x03],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        unshift: function() {
            this.input = function(_channel, _control, value, _status, _group) {
                if (value === 0x7F) {
                    const deck = script.deckFromGroup(deckData.currentDeck);
                    const newStatus = !deckData.vinylButtonState[deck - 1];
                    deckData.jogWheel.vinylMode = newStatus;
                    deckData.jogWheelShift.vinylMode = newStatus;
                    deckData.vinylButtonState[deck] = newStatus;
                    const newMessage = newStatus ? 0x7F : 0x00;
                    midi.sendShortMsg(this.midi[0], 0x03, newMessage);
                }
            };
        },
        shift: function() {
            this.input = function(channel, control, value, _status, _group) {
                if (value === 0x7F) {
                    const deck = script.deckFromGroup(deckData.currentDeck);
                    deckData.slowPauseSetState[deck - 1] = !deckData.slowPauseSetState[deck - 1];

                }
            };
        }
    });

    // SLIP mode button
    this.slipButton = new components.Button({
        midi: [0x90 + midiChannel, 0x01],
        type: components.Button.prototype.types.toggle,
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        key: "slip_enabled",
    });

    // Quant button
    this.quantButton =  new components.Button({
        midi: [0x90 + midiChannel, 0x02],
        type: components.Button.prototype.types.toggle,
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        outKey: "quantize",
        unshift: function() {
            this.inKey = "quantize";
        },
        shift: function() {
            this.inKey = "keylock";
        },
    });

    // Knobs
    this.volume = new components.Pot({
        midi: [0xB0 + midiChannel, 0x00],
        inKey: "volume",
    });

    this.eqKnob = [];
    for (let k = 1; k <= 3; k++) {
        this.eqKnob[k] = new components.Pot({
            midi: [0xB0 + midiChannel, 0x01 + k],
            group: `[EqualizerRack1_${this.currentDeck}_Effect1]`,
            inKey: `parameter${k}`,
        });
    }

    this.gainKnob = new components.Pot({
        midi: [0xB0 + midiChannel, 0x05],
        key: "pregain",
    });

    // Pitch-tempo fader
    this.pitchFader = new components.Pot({
        midi: [0xB0 + midiChannel, 0x08],
        key: "rate",
    });

    // Jog Wheel
    // TODO: Handle with less repeat the shift key for this
    this.jogWheel = new components.JogWheelBasic({
        midi: [0xB0 + midiChannel, 0x0A],
        deck: midiChannel, // Whatever deck this jogwheel controls, in this case we ignore it
        wheelResolution: 720, // How many ticks per revolution the jogwheel has
        alpha: 5/6,
        beta: (5/6)/128,
        rpm: 33 + 1/3,
        group: `[Channel${midiChannel}]`,
        inputWheel: function(_channel, _control, value, _status, _group) {
            const deck = script.deckFromGroup(deckData.currentDeck);
            value = this.inValueScale(value);
            if (engine.isScratching(deck)) {
                engine.scratchTick(deck, value);
            } else {
                engine.setValue(`[Channel${deck}]`, "jog", value);
            }
        },
        inputTouch: function(_channel, _control, value, _status, _group) {
            const deck = script.deckFromGroup(deckData.currentDeck);
            if ((value === 0x7F) && deckData.vinylButtonState[deck - 1]) {
                engine.scratchEnable(deck,
                    this.wheelResolution,
                    this.rpm,
                    this.alpha,
                    this.beta);
            } else {
                engine.scratchDisable(deck);
            }
        },
    });

    this.jogWheelShift = new components.JogWheelBasic({
        midi: [0xB3 + midiChannel, 0x0A],
        deck: midiChannel, // whatever deck this jogwheel controls, in this case we ignore it
        wheelResolution: 720, // how many ticks per revolution the jogwheel has
        alpha: 5/6,
        beta: (5/6)/128,
        rpm: 33 + 1/3,
        group: `[Channel${midiChannel}]`,
        inputWheel: function(_channel, _control, value, _status, _group) {
            const deck = script.deckFromGroup(deckData.currentDeck);
            value = this.inValueScale(value) * 4;
            if (engine.isScratching(deck)) {
                engine.scratchTick(deck, value);
            } else {
                engine.setValue(`[Channel${deck}]`, "jog", value);
            }
        },
        inputTouch: function(channel, control, value, status, _group) {
            const deck = script.deckFromGroup(deckData.currentDeck);
            if (this.isPress(channel, control, value, status) && this.vinylMode) {
                engine.scratchEnable(deck,
                    this.wheelResolution,
                    this.rpm,
                    this.alpha,
                    this.beta);
            } else {
                engine.scratchDisable(deck);
            }
        },
    });

    // Loop controls
    this.loopInButton = new components.Button({
        midi: [0x90 + midiChannel, 0x09],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        outKey: "loop_enabled",    // TODO: Check with loop_in?
        unshift: function() {
            this.inKey = "loop_in";
        },
        shift: function() {
            this.inKey = "loop_in_goto";
        },
    });

    this.loopOutButton = new components.Button({
        midi: [0x90 + midiChannel, 0x0A],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        outKey: "loop_enabled",    // TODO: Check with loop_in?
        unshift: function() {
            this.inKey = "loop_out";
        },
        shift: function() {
            this.inKey = "loop_out_goto";
        },
    });

    // Loop rotary encoder functions
    //
    // Push the rotary encoder
    this.loopEncoderPush = new components.Button({
        midi: [0x90 + midiChannel, 0x2C],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        unshift: function() {
            this.inKey = "reloop_toggle";
        },
        shift: function() {
            this.inKey = "beatloop_4_activate";
        },
    });

    // Loop encoder
    this.loopEncoder = new components.Encoder({
        midi: [0xB0 + midiChannel, 0x0E],
        shiftOffset: 3,
        shiftControl: false,
        shiftChannel: true,
        sendShifted: true,
        input: function(channel, control, value, _status, _group) {
            // FIXME: Toggle for loop halve and double??
            const deckGroup = deckData.currentDeck;
            if (value >= 0x40) {
                engine.setValue(deckGroup, "loop_halve", true);
            } else {
                engine.setValue(deckGroup, "loop_double", true);
            }
        }
    });

    this.lastCueTap = 0;
    this.padSelectButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.padSelectButtons[i] = new components.Button({
            midi: [0x90 + midiChannel, 0x0F + (i - 1)],
            input: function(_channel, control, value) {
                if (value) {
                    deckData.padMode = control - 0x0F + 1;
                    DJCi500.publishMode(deckData);
                    DJCi500.selectSlicer(deckData.currentDeck, control === 0x11);
                    const now = Date.now();
                    const second = control === 0x0F && now - deckData.lastCueTap < 350;
                    deckData.lastCueTap = control === 0x0F && !second ? now : 0;
                    if (control === 0x0F) {
                        engine.setValue(deckData.currentDeck, "tracksense_bank", second ? 1 : 0);
                    }
                }
            },
        });
    }

    // Hotcue buttons (PAD Mode 1)
    this.hotcueButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.hotcueButtons[i] = new components.HotcueButton({
            midi: [0x95 + midiChannel, 0x00 + (i - 1)],
            number: i,
            shiftOffset: 8,
            shiftControl: true,
            sendShifted: true,
            colorMapper: DJCi500.PadColorMapper,
            off: 0x00,
        });
    };

    this.setHotcueBank = function(bank) {
        this.hotcueButtons.forEach((pad, index) => {
            const number = index + (bank ? 8 : 0);
            if (pad.number === number) {
                return;
            }
            if (engine.getValue(pad.group, pad.inKey)) {
                pad.inSetValue(0);
            }
            pad.disconnect();
            pad.number = number;
            pad.outKey = "hotcue_" + number + "_status";
            pad.colorKey = "hotcue_" + number + "_color";
            if (this.isShifted) {
                pad.shift();
            } else {
                pad.unshift();
            }
            pad.connect();
            pad.trigger();
        });
    };

    // Loop buttons (PAD Mode 2)
    this.loopButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.loopButtons[i] = new components.Button({
            midi: [0x95 + midiChannel, 0x10 + (i - 1)],
            number: i,
            shiftControl: false,
            sendShifted: false,
            on: 0x5C,
            off: 0x30,
            outKey: `beatloop_${fractions[i - 1]}_enabled`,
            inKey: `beatloop_${fractions[i - 1]}_toggle`,
        });
    };

    // A bit repeated code, but I want the leds to react accordingly
    this.loopShiftButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.loopShiftButtons[i] = new components.Button({
            midi: [0x95 + midiChannel, 0x10 + (i - 1) + 8],
            number: i,
            shiftControl: false,
            sendShifted: false,
            on: 0x5C,
            off: 0x30,
            outKey: `beatloop_${shiftFractions[i - 1]}_enabled`,
            inKey: `beatloop_${shiftFractions[i - 1]}_toggle`,
        });
    };

    // Slicer buttons (PAD Mode 3)
    this.slicerButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.slicerButtons[i] = new components.Button({
            midi: [0x95 + midiChannel, 0x20 + (i - 1)],
            number: i,
            shiftOffset: 8,
            shiftControl: true,
            sendShifted: true,
            input: function(channel, control, value, status, _group) {
                // This is kind of a hack... somehow this is not getting the group correctly!
                DJCi500.slicerButtonFunc(channel, control, value, status, deckData.currentDeck);
            },
        });
    };

    // Sampler buttons (PAD Mode 4)
    this.samplerButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.samplerButtons[i] = new components.SamplerButton({
            midi: [0x95 + midiChannel, 0x30 + (i - 1)],
            number: (midiChannel - 1) * 8 + i,
            shiftOffset: 8,
            shiftControl: true,
            sendShifted: true,
            loaded: 0x42,
            empty: 0x00,
            playing: 0x63,
            looping: 0x74,
        });
    };

    // Pitch buttons (SHIFT + pads in Mode 5)
    this.pitchDownTone = new components.Button({
        midi: [0x95 + midiChannel, 0x48],
        on: pairColorsOn[0],
        off: pairColorsOff[0],
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                engine.setValue(deckData.currentDeck, "pitch_down", 1);
                engine.setValue(deckData.currentDeck, "pitch_down", 1);
                midi.sendShortMsg(status, control, this.on);
            } else {
                midi.sendShortMsg(status, control, this.off);
            }
        },
    });

    this.pitchDownSemiTone = new components.Button({
        midi: [0x95 + midiChannel, 0x49],
        on: pairColorsOn[1],
        off: pairColorsOff[1],
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                engine.setValue(deckData.currentDeck, "pitch_down", 1);
                midi.sendShortMsg(status, control, this.on);
            } else {
                midi.sendShortMsg(status, control, this.off);
            }
        },
    });

    this.pitchUpSemiTone = new components.Button({
        midi: [0x95 + midiChannel, 0x4A],
        on: pairColorsOn[6],
        off: pairColorsOff[6],
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                engine.setValue(deckData.currentDeck, "pitch_up", 1);
                midi.sendShortMsg(status, control, this.on);
            } else {
                midi.sendShortMsg(status, control, this.off);
            }
        },
    });

    this.pitchUpTone = new components.Button({
        midi: [0x95 + midiChannel, 0x4B],
        on: pairColorsOn[6],
        off: pairColorsOff[6],
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                engine.setValue(deckData.currentDeck, "pitch_up", 1);
                engine.setValue(deckData.currentDeck, "pitch_up", 1);
                midi.sendShortMsg(status, control, this.on);
            } else {
                midi.sendShortMsg(status, control, this.off);
            }
        },
    });

    this.pitchSliderIncrease = new components.Button({
        midi: [0x95 + midiChannel, 0x4E],
        on: 0x63,
        off: 0x42,
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                deckData.pitchRangeId++;
                if (deckData.pitchRangeId > 6) {
                    deckData.pitchRangeId = 6;
                }
                engine.setValue(deckData.currentDeck, "rateRange", deckData.pitchRanges[deckData.pitchRangeId]);
                midi.sendShortMsg(status, control, this.on); //17 -- 3B
            } else {
                midi.sendShortMsg(status, control, this.off); //3B -- 33
            }
        },
    });

    this.pitchSliderDecrease = new components.Button({
        midi: [0x95 + midiChannel, 0x4D],
        on: pairColorsOn[3],
        off: pairColorsOff[3],
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                deckData.pitchRangeId = deckData.pitchRangeId - 1;
                if (deckData.pitchRangeId < 0) {
                    deckData.pitchRangeId = 0;
                }
                engine.setValue(deckData.currentDeck, "rateRange", deckData.pitchRanges[deckData.pitchRangeId]);
                midi.sendShortMsg(status, control, this.on); //17 -- 3B
            } else {
                midi.sendShortMsg(status, control, this.off); //3B -- 33
            }
        },
    });

    this.pitchSliderReset = new components.Button({
        midi: [0x95 + midiChannel, 0x4C],
        on: pairColorsOn[6],
        off: pairColorsOff[6],
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                deckData.pitchRangeId = 0;
                engine.setValue(deckData.currentDeck, "rateRange", deckData.pitchRanges[deckData.pitchRangeId]);
                midi.sendShortMsg(status, control, this.on); //17 -- 3B
            } else {
                midi.sendShortMsg(status, control, this.off); //3B -- 33
            }
        },
    });

    // Beatloop rolls buttons (PAD Mode 6)
    this.rollButtons = [];
    for (let i = 1; i <= 8; i++) {
        this.rollButtons[i] = new components.Button({
            midi: [0x95 + midiChannel, 0x50 + (i - 1)],
            number: i,
            shiftOffset: 8,
            shiftControl: true,
            sendShifted: true,
            on: 0x1F,
            off: 0x12,
            key: `beatlooproll_${fractions[i - 1]}_activate`,
        });
    };

    // Effect buttons (PAD Mode 7)
    this.effectButtons = [];
    for (let i = 1; i <= 3; i++) {
        // First top row effects buttons, just the effect, disable HPF/LPF knob
        this.effectButtons[i] = new components.Button({
            midi: [0x95 + midiChannel, 0x60 + (i - 1)],
            number: i,
            shiftOffset: 8,
            shiftControl: true,
            sendShifted: true,
            group: `[EffectRack1_EffectUnit${midiChannel}_Effect${i}]`,
            outKey: "enabled",
            output: function(value, _group, _control) {
                if (value) {
                    this.send(0x7F);
                } else {
                    this.send(0x7C);
                }
            },
            unshift: function() {
                // Normal effect button operation, toggling the effect assigned to it
                this.input = function(channel, control, value, _status, _group) {
                    if (value === 0x7F) {
                        DJCi500.focusEffect(deckData.currentDeck, i);
                        script.toggleControl(this.group, "enabled");
                    }
                };
            },
            shift: function() {
                // Shift button will change the effect to the next in the list
                this.input = function(channel, control, value, _status, _group) {
                    if (value === 0x7F) {
                        DJCi500.focusEffect(deckData.currentDeck, i);
                        engine.setValue(this.group, "effect_selector", +1);
                    }
                };
            }
        });
    };

    // Effect chain selectors
    this.effectButtons[5] = new components.Button({
        midi: [0x95 + midiChannel, 0x64],
        number: 5,
        shiftOffset: 8,
        shiftControl: true,
        sendShifted: true,
        group: `[QuickEffectRack1_[Channel${midiChannel}]]`,
        on: 0x5C,
        off: 0x30,
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                engine.setValue(this.group, "chain_preset_selector", -1);
                midi.sendShortMsg(status, control, this.on); //17 -- 3B
            } else {
                midi.sendShortMsg(status, control, this.off); //3B -- 33
            }
        }
    });

    this.effectButtons[6] = new components.Button({
        midi: [0x95 + midiChannel, 0x65],
        number: 6,
        shiftOffset: 8,
        shiftControl: true,
        sendShifted: true,
        group: `[QuickEffectRack1_[Channel${midiChannel}]]`,
        on: 0x5C,
        off: 0x30,
        input: function(channel, control, value, status, _group) {
            if (value === 0x7F) {
                engine.setValue(this.group, "chain_preset_selector", 1);
                midi.sendShortMsg(status, control, this.on); //17 -- 3B
            } else {
                midi.sendShortMsg(status, control, this.off); //3B -- 33
            }
        }
    });

    // Filter kill switch
    this.effectButtons[7] = new components.Button({
        midi: [0x95 + midiChannel, 0x66],
        number: 4,
        shiftOffset: 8,
        shiftControl: true,
        sendShifted: true,
        group: `[QuickEffectRack1_[Channel${midiChannel}]]`,
        input: function(_channel, _control, value, _status, _group) {
            if (value === 0x7F) {
                script.toggleControl(this.group, "enabled");
            }
        }
    });

    // Dedicated unit per software deck: pad 4 routes it, pad 8 bypasses it.
    this.effectButtons[4] = new components.Button({
        midi: [0x95 + midiChannel, 0x63],
        number: 4,
        shiftOffset: 8,
        shiftControl: true,
        sendShifted: true,
        group: `[EffectRack1_EffectUnit${midiChannel}]`,
        input: function(channel, _control, value, _status, _group) {
            if (value === 0x7F) {
                const deckGroup = deckData.currentDeck;
                script.toggleControl(this.group, `group_${deckGroup}_enable`);
            }
        }
    });

    this.effectButtons[8] = new components.Button({
        midi: [0x95 + midiChannel, 0x67],
        number: 8,
        shiftOffset: 8,
        shiftControl: true,
        sendShifted: true,
        group: `[EffectRack1_EffectUnit${midiChannel}]`,
        input: function(_channel, _control, value, _status, _group) {
            if (value === 0x7F) {
                script.toggleControl(this.group, "enabled");
            }
        }
    });

    // Filter knob is here since it is affected by effects pads
    this.filterKnob = new components.Pot({
        midi: [0xB0 + midiChannel, 0x01],
        number: midiChannel,
        group: `[QuickEffectRack1_[Channel${midiChannel}]]`,
        input: function(channel, control, value, _status, _group) {
            const rack = DJCi500.updateEffectStatus(deckData.currentDeck);
            const target = rack ? DJCi500.unitForDeck(deckData.currentDeck) : this.group;
            const position = value <= 64 ? value / 128 : 0.5 + (value - 64) / 126;
            const group = deckData.currentDeck;
            const direction = rack ? engine.getValue(group, "hercules_fx_side") : 0;
            const macro = engine.getParameter(target, "super1");
            // Match the displayed clockwise half until a side has been chosen.
            const sign = direction < 0 ? -1 : 1;
            const goal = rack ? (1 + sign * macro) / 2 : macro;
            const last = this.lastPosition;
            this.lastPosition = position;
            if (this.destination !== target || Math.abs(this.expected - goal) > 0.00001) {
                this.engaged = false;
            }
            this.destination = target;
            this.expected = goal;
            if (!this.engaged && Math.abs(position - goal) > 1 / 126) {
                if (last === undefined || (last - goal) * (position - goal) > 0) {
                    return;
                }
                // A coarse crossing picks up here, without jumping to the far side.
                this.engaged = true;
                return;
            }
            this.engaged = true;
            if (rack && position !== 0.5) {
                engine.setValue(group, "hercules_fx_side", position < 0.5 ? -1 : 1);
            }
            engine.setParameter(target, "super1", rack ? Math.abs(position * 2 - 1) : position);
            this.expected = position;
        },
    });

    // Beat jump (PAD Mode 8)
    this.beatJumpButtons = [];
    for (let i = 1; i <= 8; i++) {
        const movement = (i % 2 === 0) ? "_forward" : "_backward";
        const jmpVal = jumpValues[i - 1];
        const jmpValShft = jumpValuesShift[i - 1];
        this.beatJumpButtons[i] = new components.Button({
            midi: [0x95 + midiChannel, 0x70 + (i - 1)],
            number: i,
            shiftOffset: 8,
            shiftControl: true,
            sendShifted: true,
            on: pairColorsOn[i - 1],
            off: pairColorsOff[i - 1],
            jump: `beatjump_${jmpVal}${movement}`,
            jumpShift: `beatjump_${jmpValShft}${movement}`,
            unshift: function() {
                this.input = function(_channel, control, value, status, _group) {
                    if (value === 0x7F) {
                        engine.setValue(deckData.currentDeck, this.jump, true);
                        midi.sendShortMsg(status, control, this.on);
                    } else {
                        midi.sendShortMsg(status, control, this.off);
                    }
                };
            },
            shift: function() {
                this.input = function(_channel, control, value, status, _group) {
                    if (value === 0x7F) {
                        engine.setValue(deckData.currentDeck, this.jumpShift, true);
                        midi.sendShortMsg(status, control, this.on);
                    } else {
                        midi.sendShortMsg(status, control, this.off);
                    }
                };
            },
        });
    };

    // As per Mixxx wiki, set the group properties
    this.reconnectComponents(function(c) {
        if (c.group === undefined) {
            c.group = this.currentDeck;
        }
    });
    [this.volume, this.gainKnob, this.pitchFader, ...this.eqKnob.slice(1)].forEach(pot => {
        DJCi500.installPickup(pot);
    });
    this.filterKnob.disconnect = function() { this.destination = null; };
};

// Give the custom Deck all the methods of the generic deck
DJCi500.Deck.prototype = new components.Deck();

// INIT for the controller and decks
DJCi500.init = function() {
    DJCi500.AutoHotcueColors = true;

    // Take care of the status of the crossfader status
    DJCi500.crossfaderEnabled = true;
    DJCi500.xFaderScratch = false;

    // Setup Vinyl buttons LED(one for each deck).
    midi.sendShortMsg(0x91, 0x03, DJCi500.initialVinylMode ? 0x7F : 0x00);
    midi.sendShortMsg(0x92, 0x03, DJCi500.initialVinylMode ? 0x7F : 0x00);

    DJCi500.initEnergy();

    // Connect the VUMeters
    engine.makeConnection("[Channel1]", "vu_meter", DJCi500.vuMeterUpdateDeck);
    engine.getValue("[Channel1]", "vu_meter");
    engine.makeConnection("[Channel2]", "vu_meter", DJCi500.vuMeterUpdateDeck);
    engine.getValue("[Channel2]", "vu_meter");
    engine.makeConnection("[Channel3]", "vu_meter", DJCi500.vuMeterUpdateDeck);
    engine.getValue("[Channel3]", "vu_meter");
    engine.makeConnection("[Channel4]", "vu_meter", DJCi500.vuMeterUpdateDeck);
    engine.getValue("[Channel4]", "vu_meter");

    // Deck VU meters peak indicators
    engine.makeConnection("[Channel1]", "peak_indicator", DJCi500.vuMeterPeakDeck);
    engine.makeConnection("[Channel2]", "peak_indicator", DJCi500.vuMeterPeakDeck);
    engine.makeConnection("[Channel3]", "peak_indicator", DJCi500.vuMeterPeakDeck);
    engine.makeConnection("[Channel4]", "peak_indicator", DJCi500.vuMeterPeakDeck);

    // Connect number leds
    engine.makeConnection("[Channel1]", "play_indicator", DJCi500.numberIndicator);
    engine.getValue("[Channel1]", "play_indicator");
    engine.makeConnection("[Channel2]", "play_indicator", DJCi500.numberIndicator);
    engine.getValue("[Channel2]", "play_indicator");
    engine.makeConnection("[Channel3]", "play_indicator", DJCi500.numberIndicator);
    engine.getValue("[Channel3]", "play_indicator");
    engine.makeConnection("[Channel4]", "play_indicator", DJCi500.numberIndicator);
    engine.getValue("[Channel4]", "play_indicator");

    // Connect Master VU meter
    engine.makeConnection("[Main]", "vu_meter_left", DJCi500.vuMeterUpdateMaster);
    engine.makeConnection("[Main]", "vu_meter_right", DJCi500.vuMeterUpdateMaster);
    engine.makeConnection("[Main]", "peak_indicator_left", DJCi500.vuMeterPeakLeftMaster);
    engine.makeConnection("[Main]", "peak_indicator_right", DJCi500.vuMeterPeakRightMaster);

    engine.getValue("[Main]", "vu_meter_left");
    engine.getValue("[Main]", "vu_meter_right");

    // Turn on lights:
    for (let i = 0; i < 2; i++) {
        // SHIFT + Mode 5: key and tempo range controls
        midi.sendShortMsg(0x96+i, 0x48, 0x12);
        midi.sendShortMsg(0x96+i, 0x49, 0x12);
        midi.sendShortMsg(0x96+i, 0x4A, 0x40);
        midi.sendShortMsg(0x96+i, 0x4B, 0x40);
        midi.sendShortMsg(0x96+i, 0x4C, 0x40);
        midi.sendShortMsg(0x96+i, 0x4D, 0x02);
        midi.sendShortMsg(0x96+i, 0x4E, 0x42);

        midi.sendShortMsg(0x96+i, 0x4F, 0x12);

        // PAD 8 Beatjump leds
        midi.sendShortMsg(0x96+i, 0x70, pairColorsOff[0]);
        midi.sendShortMsg(0x96+i, 0x71, pairColorsOff[1]);
        midi.sendShortMsg(0x96+i, 0x72, pairColorsOff[2]);
        midi.sendShortMsg(0x96+i, 0x73, pairColorsOff[3]);
        midi.sendShortMsg(0x96+i, 0x74, pairColorsOff[4]);
        midi.sendShortMsg(0x96+i, 0x75, pairColorsOff[5]);
        midi.sendShortMsg(0x96+i, 0x76, pairColorsOff[6]);
        midi.sendShortMsg(0x96+i, 0x77, pairColorsOff[7]);
        // PAD 8 shift
        midi.sendShortMsg(0x96+i, 0x78, pairColorsOff[0]);
        midi.sendShortMsg(0x96+i, 0x79, pairColorsOff[1]);
        midi.sendShortMsg(0x96+i, 0x7A, pairColorsOff[2]);
        midi.sendShortMsg(0x96+i, 0x7B, pairColorsOff[3]);
        midi.sendShortMsg(0x96+i, 0x7C, pairColorsOff[4]);
        midi.sendShortMsg(0x96+i, 0x7D, pairColorsOff[5]);
        midi.sendShortMsg(0x96+i, 0x7E, pairColorsOff[6]);
        midi.sendShortMsg(0x96+i, 0x7F, pairColorsOff[7]);
        // Light up FX quick effect chain selector buttons
        midi.sendShortMsg(0x96+i, 0x64, 0x30);
        midi.sendShortMsg(0x96+i, 0x65, 0x30);
    }

    DJCi500.tempoTimer = engine.beginTimer(250, DJCi500.tempoLEDs);

    // Create the deck objects
    DJCi500.deckA = new DJCi500.Deck([1, 3], 1);
    DJCi500.deckB = new DJCi500.Deck([2, 4], 2);
    DJCi500.deckA.setCurrentDeck("[Channel1]");
    DJCi500.deckB.setCurrentDeck("[Channel2]");
    DJCi500.initFx();

    // Request physical positions only after both deck handlers are ready.
    midi.sendShortMsg(0xB0, 0x7F, 0x7F);

    DJCi500.refreshPadFx();
    DJCi500.refreshDeckLeds();
};

// Crossfader control, set the curve
DJCi500.crossfaderSetCurve = function(channel, control, value, _status, _group) {
    switch (value) {
    case 0x00:
        // Mix
        script.crossfaderCurve(0, 0, 127);
        DJCi500.xFaderScratch = false;
        break;
    case 0x7F:
        // Scratch
        script.crossfaderCurve(127, 0, 127);
        DJCi500.xFaderScratch = true;
        break;
    }
};

// Crossfader enable or disable
DJCi500.crossfaderEnable = function(channel, control, value, _status, _group) {
    if (value) {
        DJCi500.crossfaderEnabled = true;
    } else {
        DJCi500.crossfaderEnabled = false;
        engine.setValue("[Master]", "crossfader", 0);    // Set the crossfader in the middle
    }
};

// Crossfader function
DJCi500.crossfader = function(channel, control, value, status, group) {
    if (DJCi500.crossfaderEnabled) {
        // Eventine's crossfader scratch mode
        if (DJCi500.xFaderScratch) {
            let result = 0;
            if (value <= 0) {
                result = -1;
            } else if (value >= 127) {
                result = 1;
            } else {
                result = Math.tan((value-64)*Math.PI/2/63)/32;
            }
            engine.setValue(group, "crossfader", result);
        } else {
            engine.setParameter(group, "crossfader", script.absoluteLin(value, 0, 1, 0, 127));
        }
    }
};

// Browser button. We move it to a custom JS function to avoid having to focus the Mixxx window for it to respond
// Master PFL alternates between monitoring Main and the previous cue blend.
DJCi500.cueBlend = -1;
DJCi500.masterPfl = function(channel, control, value) {
    if (!value) {
        return;
    }
    const blend = engine.getValue("[Master]", "headMix");
    if (blend < 1) {
        DJCi500.cueBlend = blend;
    }
    engine.setValue("[Master]", "headMix", blend < 1 ? 1 : DJCi500.cueBlend);
};

const assistantGroup = "[MusicAssistant]";
// Hercules MIDI commands, B3: indexed full-bright colors, not RGB channels.
const energyColors = [0, 0x02, 0x06, 0x07, 0x08, 0x0A, 0x0C];
DJCi500.energyRing = function() {
    const key = DJCi500.energyHeld && DJCi500.energyTurned ? "target" : "master_energy";
    midi.sendShortMsg(0x90, 0x04, energyColors[engine.getValue(assistantGroup, key)] || 0);
};

DJCi500.initEnergy = function() {
    DJCi500.energyHeld = DJCi500.energyTurned = false;
    DJCi500.assistantTurned = false;
    DJCi500.energyConnection = engine.makeConnection(assistantGroup, "master_energy", DJCi500.energyRing);
    DJCi500.energyRing();
};

DJCi500.energyPush = function(channel, control, value) {
    if (value) {
        DJCi500.energyHeld = true;
        DJCi500.energyTurned = false;
        return;
    }
    if (!DJCi500.energyHeld) {
        return;
    }
    DJCi500.energyHeld = false;
    if (!DJCi500.energyTurned) {
        if (engine.getValue(assistantGroup, "visible")) {
            engine.setValue(assistantGroup, "visible", 0);
        } else {
            engine.setValue("[Library]", "MoveFocusForward", 1);
            engine.setValue("[Library]", "MoveFocusForward", 0);
        }
    }
    DJCi500.energyRing();
};

DJCi500.loadSelection = function(channel, control, value, status, group) {
    if (engine.getValue(assistantGroup, "visible")) {
        if (value) {
            engine.setValue(assistantGroup, "load", channel);
        }
        return;
    }
    const deck = channel === 1 ? DJCi500.deckA : DJCi500.deckB;
    deck.loadButton.input(channel, control, value, status, group);
};

DJCi500.assistant = function(channel, control, value) {
    if (value) {
        const visible = engine.getValue(assistantGroup, "visible");
        engine.setValue(assistantGroup, "visible", visible ? 0 : 1);
    }
};

DJCi500.browserModifier = function(channel, control, value) {
    DJCi500.browserOffFocusMode = value > 0;
};

DJCi500.toggleAutoDj = function(channel, control, value) {
    if (value) {
        const enabled = engine.getValue("[AutoDJ]", "enabled");
        engine.setValue("[AutoDJ]", "enabled", enabled ? 0 : 1);
    }
};

DJCi500.fastBrowse = function(channel, control, value) {
    if (value && value !== 64) {
        DJCi500.assistantTurned = true;
        engine.setValue("[Playlist]", "SelectTrackKnob", 10 * (value > 64 ? value - 128 : value));
    }
};

DJCi500.longLoop = function(channel, control, value) {
    const deck = channel === 1 ? DJCi500.deckA : DJCi500.deckB;
    engine.setValue(deck.currentDeck, "beatloop_4_activate", value ? 1 : 0);
};

DJCi500.holdMode = function(channel, control, value) {
    if (value) {
        const deck = channel === 1 ? DJCi500.deckA : DJCi500.deckB;
        DJCi500.selectSlicer(deck.currentDeck, control === 0x42);
        if (control === 0x40) {
            engine.setValue(deck.currentDeck, "tracksense_bank", 1);
        }
    }
};

// Mixxx separation writes Drums, Bass, Other, Vocals. Put vocals first
// for four stems, and keep the native order for shorter tracks.
DJCi500.stemGroups = function(group) {
    const count = Math.min(4, engine.getValue(group, "stem_count"));
    const order = count === 4 ? [4, 1, 2, 3] : [1, 2, 3].slice(0, count);
    return order.map(i => group.slice(0, -1) + "_Stem" + i + "]");
};

DJCi500.stemPad = function(channel, control, value) {
    if (!value) {
        return;
    }
    const deck = channel === 6 ? DJCi500.deckA : DJCi500.deckB;
    const groups = DJCi500.stemGroups(deck.currentDeck);
    const target = groups[control % 4];
    if (!target) {
        return;
    }
    if (control < 0x44) {
        script.toggleControl(target, "mute");
    } else {
        const solo = groups.every(group => !!engine.getValue(group, "mute") === (group !== target));
        groups.forEach(group => engine.setValue(group, "mute", solo || group === target ? 0 : 1));
    }
};

DJCi500.refreshStems = function(deck) {
    const groups = DJCi500.stemGroups(deck.currentDeck);
    const playing = groups.map(group => !engine.getValue(group, "mute"));
    const solo = playing.filter(Boolean).length === 1;
    for (let i = 0; i < 4; ++i) {
        const status = 0x95 + deck.side;
        midi.sendShortMsg(status, 0x40 + i, playing[i] ? 0x7F : groups[i] ? 0x12 : 0);
        midi.sendShortMsg(status, 0x44 + i, playing[i] && solo ? 0x5C : groups[i] ? 0x30 : 0);
    }
};

DJCi500.resetPitch = function(channel, control, value) {
    if (value) {
        const deck = channel === 6 ? DJCi500.deckA : DJCi500.deckB;
        engine.setValue(deck.currentDeck, "pitch_adjust", 0);
    }
};

DJCi500.moveLibrary = function(channel, control, value, _status, _group) {
    if (!value || value === 64) {
        return;
    }
    const delta = value > 64 ? value - 128 : value;
    if (DJCi500.energyHeld) {
        DJCi500.energyTurned = true;
        const level = engine.getValue(assistantGroup, "target") ||
                engine.getValue(assistantGroup, "master_energy") || 3;
        engine.setValue(assistantGroup, "target", Math.max(1, Math.min(6, level + delta)));
        DJCi500.energyRing();
        return;
    }
    if (DJCi500.browserOffFocusMode) {
        DJCi500.assistantTurned = true;
    }
    if (engine.getValue(assistantGroup, "visible")) {
        engine.setValue(assistantGroup, "scroll", engine.getValue(assistantGroup, "scroll") + delta);
        return;
    }
    if (value > 0x3F) {
        if (DJCi500.browserOffFocusMode) {
            engine.setValue("[Playlist]", "SelectTrackKnob", -1);
        } else {
            engine.setValue("[Library]", "MoveUp", 1);
        }
    } else {
        if (DJCi500.browserOffFocusMode) {
            engine.setValue("[Playlist]", "SelectTrackKnob", 1);
        } else {
            engine.setValue("[Library]", "MoveDown", 1);
        }
    }
};

DJCi500.spinbackButton = function(channel, control, value, status, group) {
    const deck = script.deckFromGroup(group);
    engine.spinback(deck, value > 0, 2.5); // use default starting rate of -10 but decrease speed more quickly
};

// Update the Tempo and phase sync leds
DJCi500.tempoLEDs = function() {
    // Current active decks
    const deckA = DJCi500.deckA.currentDeck;
    const deckB = DJCi500.deckB.currentDeck;

    // Tempo:
    const tempo1 = engine.getValue(deckA, "bpm");
    const tempo2 = engine.getValue(deckB, "bpm");
    let diff = tempo1 - tempo2;

    // Check double tempo:
    let doubleTempo = 0;
    if (diff > 0) {
        if ((tempo1 / tempo2) > 1.5) {
            doubleTempo = 1;
            diff = tempo1 / 2 - tempo2;
        }
    } else {
        if ((tempo2 / tempo1) > 1.5) {
            doubleTempo = 1;
            diff = tempo1 - tempo2 / 2;
        }
    }

    if (diff < -0.25) {
        // Deck1
        midi.sendShortMsg(0x91, 0x1E, 0x0);
        midi.sendShortMsg(0x91, 0x1F, 0x7F);
        midi.sendShortMsg(0x91, 0x2C, 0x0);
        // Deck2
        midi.sendShortMsg(0x92, 0x1F, 0x0);
        midi.sendShortMsg(0x92, 0x1E, 0x7F);
        midi.sendShortMsg(0x92, 0x2C, 0x0);

        // clear beatalign leds
        // Deck1
        midi.sendShortMsg(0x91, 0x1C, 0x0);
        midi.sendShortMsg(0x91, 0x1D, 0x0);
        midi.sendShortMsg(0x91, 0x2D, 0x0);
        // Deck2
        midi.sendShortMsg(0x92, 0x1C, 0x0);
        midi.sendShortMsg(0x92, 0x1D, 0x0);
        midi.sendShortMsg(0x92, 0x2D, 0x0);
    } else if (diff > 0.25) {
        // Deck1
        midi.sendShortMsg(0x91, 0x1F, 0x0);
        midi.sendShortMsg(0x91, 0x1E, 0x7F);
        midi.sendShortMsg(0x91, 0x2C, 0x0);
        // Deck2
        midi.sendShortMsg(0x92, 0x1E, 0x0);
        midi.sendShortMsg(0x92, 0x1F, 0x7F);
        midi.sendShortMsg(0x92, 0x2C, 0x0);

        // clear beatalign leds
        // Deck1
        midi.sendShortMsg(0x91, 0x1C, 0x0);
        midi.sendShortMsg(0x91, 0x1D, 0x0);
        midi.sendShortMsg(0x91, 0x2D, 0x0);
        // Deck2
        midi.sendShortMsg(0x92, 0x1C, 0x0);
        midi.sendShortMsg(0x92, 0x1D, 0x0);
        midi.sendShortMsg(0x92, 0x2D, 0x0);
    } else {
        // Deck1
        midi.sendShortMsg(0x91, 0x1E, 0x0);
        midi.sendShortMsg(0x91, 0x1F, 0x0);
        midi.sendShortMsg(0x91, 0x2C, 0x7F);
        // Deck2
        midi.sendShortMsg(0x92, 0x1E, 0x0);
        midi.sendShortMsg(0x92, 0x1F, 0x0);
        midi.sendShortMsg(0x92, 0x2C, 0x7F);

        // Do beat alignment only if the tracks are already on Tempo
        // and only if they are playing
        if (engine.getValue(deckA, "play_latched") && engine.getValue(deckB, "play_latched")) {
            let beat1 = engine.getValue(deckA, "beat_distance");
            let beat2 = engine.getValue(deckB, "beat_distance");
            if (doubleTempo) {
                if (tempo1 > tempo2) {
                    if (beat2 > 0.5) {
                        beat2 -= 0.5;
                    }
                    beat2 *= 2;
                } else { //tempo2 >(=) tempo1
                    if (beat1 > 0.5) {
                        beat1 -= 0.5;
                    }
                    beat1 *= 2;
                }
            }
            diff = beat1 - beat2;
            if (diff < 0) {
                diff = 1+diff;
            }
            if ((diff < 0.02) || (diff > 1-0.02)) {
                // Deck1
                midi.sendShortMsg(0x91, 0x1C, 0x0);
                midi.sendShortMsg(0x91, 0x1D, 0x0);
                midi.sendShortMsg(0x91, 0x2D, 0x7F);
                //Deck2
                midi.sendShortMsg(0x92, 0x1C, 0x0);
                midi.sendShortMsg(0x92, 0x1D, 0x0);
                midi.sendShortMsg(0x92, 0x2D, 0x7F);
            } else if (diff < 0.5) {
                // Deck1
                midi.sendShortMsg(0x91, 0x1C, 0x0);
                midi.sendShortMsg(0x91, 0x1D, 0x7F);
                midi.sendShortMsg(0x91, 0x2D, 0x0);
                // Deck2
                midi.sendShortMsg(0x92, 0x1D, 0x0);
                midi.sendShortMsg(0x92, 0x1C, 0x7F);
                midi.sendShortMsg(0x91, 0x2D, 0x0);
            } else {
                // Deck1
                midi.sendShortMsg(0x91, 0x1D, 0x0);
                midi.sendShortMsg(0x91, 0x1C, 0x7F);
                midi.sendShortMsg(0x91, 0x2D, 0x0);
                // Deck2
                midi.sendShortMsg(0x92, 0x1C, 0x0);
                midi.sendShortMsg(0x92, 0x1D, 0x7F);
                midi.sendShortMsg(0x92, 0x2D, 0x0);
            }
        // if playing
        } else {
            // Deck1
            midi.sendShortMsg(0x91, 0x1C, 0x0);
            midi.sendShortMsg(0x91, 0x1D, 0x0);
            midi.sendShortMsg(0x91, 0x2D, 0x0);
            // Deck2
            midi.sendShortMsg(0x92, 0x1C, 0x0);
            midi.sendShortMsg(0x92, 0x1D, 0x0);
            midi.sendShortMsg(0x92, 0x2D, 0x0);
        }
    }// else tempo
};

// Based on upstream Inpulse 500 v1.6c: FX buttons select decks, Mode 7
// operates effect slots. Unlike upstream's two shared units, unit N belongs
// exclusively to deck N. Pad 4 is routing; pad 8 is the unit bypass.
DJCi500.unitForDeck = function(group) {
    return `[EffectRack1_EffectUnit${script.deckFromGroup(group)}]`;
};

// Pickup uses normalized parameters (including logarithmic gain/EQ controls).
// Never reuse a previous destination's sample or a stale 14-bit MSB.
DJCi500.pickupWrite = function(source, group, key, value, tolerance) {
    const target = engine.getParameter(group, key);
    const address = group + key;
    let state = source.pickup;
    if (!state || state.address !== address) {
        state = {address, previous: null, latched: false, expected: target};
        source.pickup = state;
    }
    if (Math.abs(target - state.expected) > 0.000001) {
        state.latched = false;
        state.previous = null;
    }
    const crossed = state.previous !== null &&
        (state.previous - target) * (value - target) <= 0;
    state.latched = state.latched || Math.abs(value - target) <= tolerance || crossed;
    state.previous = value;
    if (state.latched) {
        engine.setParameter(group, key, value);
    }
    state.expected = engine.getParameter(group, key);
};

DJCi500.installPickup = function(pot) {
    pot.softTakeover = false; // The destination-aware pickup above owns this control.
    pot.connect = function() {};
    pot.disconnect = function() {
        this.pickup = null;
        this.MSB = undefined;
        this._firstLSB = undefined;
    };
    pot.inSetParameter = function(value) {
        DJCi500.pickupWrite(this, this.group, this.inKey, value, 1 / this.max);
    };
};

DJCi500.updateEffectStatus = function(group) {
    const unit = DJCi500.unitForDeck(group);
    for (let i = 1; i <= 3; ++i) {
        if (engine.getValue(unit.slice(0, -1) + `_Effect${i}]`, "enabled")) {
            return true;
        }
    }
    return false;
};

DJCi500.refreshPadFx = function() {
    for (const deck of [DJCi500.deckA, DJCi500.deckB]) {
        if (!deck) {
            continue;
        }
        const unit = DJCi500.unitForDeck(deck.currentDeck);
        const states = [
            engine.getValue(unit.slice(0, -1) + "_Effect1]", "enabled"),
            engine.getValue(unit.slice(0, -1) + "_Effect2]", "enabled"),
            engine.getValue(unit.slice(0, -1) + "_Effect3]", "enabled"),
            engine.getValue(unit, `group_${deck.currentDeck}_enable`),
            0, 0,
            engine.getValue(`[QuickEffectRack1_${deck.currentDeck}]`, "enabled"),
            engine.getValue(unit, "enabled"),
        ];
        const off = [0x7C, 0x7C, 0x7C, 0, 0x30, 0x30, 0x60, 0];
        const on = [0x7F, 0x7F, 0x7F, 0x74, 0x5C, 0x5C, 0x1C, 0x74];
        for (let pad = 0; pad < 8; ++pad) {
            for (const offset of [0, 8]) {
                midi.sendShortMsg(0x95 + deck.side, 0x60 + pad + offset,
                    states[pad] ? on[pad] : off[pad]);
            }
        }
    }
};

DJCi500.refreshDeckLeds = function() {
    for (let number = 1; number <= 4; ++number) {
        const deck = number % 2 ? DJCi500.deckA : DJCi500.deckB;
        const selected = deck && deck.currentDeck === `[Channel${number}]`;
        for (const status of [0x90, 0x93]) {
            midi.sendShortMsg(status, 0x13 + number, selected ? 0x7F : 0);
        }
    }
};

DJCi500.updateDeckStatus = function(deck) {
    const group = deck.currentDeck;
    const index = script.deckFromGroup(group) - 1;
    deck.jogWheel.vinylMode = deck.vinylButtonState[index];
    deck.jogWheelShift.vinylMode = deck.vinylButtonState[index];
    deck.pitchRangeId = Math.max(0, deck.pitchRanges.indexOf(engine.getValue(group, "rateRange")));
    midi.sendShortMsg(0x90 + deck.side, 0x03, deck.vinylButtonState[index] ? 127 : 0);
    DJCi500.vuMeterUpdateDeck(engine.getValue(group, "vu_meter"), group);
    DJCi500.vuMeterPeakDeck(engine.getValue(group, "peak_indicator"), group);
    DJCi500.numberIndicator(engine.getValue(group, "play_indicator") ? 127 : 0, group);
    DJCi500.refreshPadFx();
    DJCi500.refreshDeckLeds();
};

DJCi500.Deck.prototype.setCurrentDeck = function(group) {
    const previous = this.currentDeck;
    if (DJCi500.slicers[previous]) {
        DJCi500.selectSlicer(previous, false);
    }
    // Release held hotcues on the old deck before reconnecting their controls.
    if (previous !== group) {
        this.lastCueTap = 0;
        this.hotcueButtons.forEach(pad => {
            if (engine.getValue(pad.group, pad.inKey)) {
                pad.inSetValue(0);
            }
        });
        engine.setValue(previous, "hercules_controlled", 0);
        engine.setValue(previous, "hercules_shift", 0);
    }
    if (this.bankConnection) {
        this.bankConnection.disconnect();
    }
    components.Deck.prototype.setCurrentDeck.call(this, group);
    const number = script.deckFromGroup(group);
    this.effectButtons.forEach(button => {
        button.disconnect();
        button.group = button.group.replace(/EffectUnit\d+/, `EffectUnit${number}`);
        button.connect();
        button.trigger();
    });
    this.bankConnection = engine.makeConnection(group, "tracksense_bank",
        value => this.setHotcueBank(value));
    this.bankConnection.trigger();
    engine.setValue(group, "hercules_shift", this.isShifted ? 1 : 0);
    (this.stemConnections || []).forEach(connection => connection.disconnect());
    const refresh = () => DJCi500.refreshStems(this);
    const stemCount = engine.makeConnection(group, "stem_count", refresh);
    this.stemConnections = [];
    if (stemCount) {
        this.stemConnections.push(stemCount);
        for (let i = 1; i <= 4; ++i) {
            const mute = engine.makeConnection(group.slice(0, -1) + "_Stem" + i + "]", "mute", refresh);
            if (mute) {
                this.stemConnections.push(mute);
            }
        }
        refresh();
    }
    if (DJCi500.slicers[group]) {
        DJCi500.selectSlicer(group, this.padMode === 3);
    }
    engine.setValue(group, "hercules_controlled", this.side);
    DJCi500.updateDeckStatus(this);
};

DJCi500.publishMode = function(deck) {
    // Alternate the sign so reselecting a hardware mode after a touch edit
    // also generates a change, without a transient switch to another mode.
    const group = deck.currentDeck;
    const mode = deck.padMode;
    engine.setValue(group, "hercules_pad_mode",
        engine.getValue(group, "hercules_pad_mode") === mode ? -mode : mode);
    DJCi500.focusEffect(group);
};

DJCi500.focusEffect = function(group, slot) {
    if (slot) {
        engine.setValue(DJCi500.unitForDeck(group), "focused_effect", slot);
    }
    const number = script.deckFromGroup(group);
    engine.setValue("[Channel1]", "hercules_fx_focus",
        engine.getValue("[Channel1]", "hercules_fx_focus") === number ? -number : number);
};

DJCi500.deckSelector = function(_channel, control, value) {
    if (value !== 127) {
        return;
    }
    const number = control - 0x13;
    const count = Math.min(4, engine.getValue("[App]", "num_decks"));
    if (number < 1 || number > count) {
        return;
    }
    const deck = number % 2 ? DJCi500.deckA : DJCi500.deckB;
    const group = `[Channel${number}]`;
    if (deck.currentDeck !== group) {
        deck.setCurrentDeck(group);
    }
    DJCi500.publishMode(deck);
    DJCi500.refreshDeckLeds();
};

DJCi500.fxConnections = [];
DJCi500.fxConfigured = new Set();
DJCi500.fxRouteConnections = new Set();
DJCi500.configureFxDecks = function() {
    const count = Math.min(4, engine.getValue("[App]", "num_decks"));
    for (let number = 1; number <= count; ++number) {
        const group = `[Channel${number}]`;
        const unit = DJCi500.unitForDeck(group);
        if (!DJCi500.fxConfigured.has(number)) {
            DJCi500.fxConfigured.add(number);
            engine.setValue(group, "hercules_fx_unit", number);
            // Retire the separate Manu DeckFX audio path for this mapping.
            if (number <= 2) {
                engine.setValue(`[DeckFX_${group}]`, "selection", 0);
            }
            for (const [target, key] of [[unit, "enabled"],
                [unit, `group_${group}_enable`],
                [`[QuickEffectRack1_${group}]`, "enabled"],
                ...[1, 2, 3].map(i => [unit.slice(0, -1) + `_Effect${i}]`, "enabled"])]) {
                DJCi500.fxConnections.push(engine.makeConnection(target, key, DJCi500.refreshPadFx));
            }
            if (!DJCi500.slicers[group]) {
                DJCi500.initSlicer(group, number % 2 ? 0x96 : 0x97);
            }
        }
        // Enforce dedicated routing, including mix buses which could otherwise
        // apply a deck's FX to the other decks a second time downstream.
        const inputs = ["[Master]", "[MasterOutput]", "[Headphone]", "[BusLeft]", "[BusCenter]", "[BusRight]",
            ...Array.from({length: count}, (_, i) => `[Channel${i + 1}]`)];
        for (const input of inputs) {
            if (input === group) {
                continue;
            }
            const key = `group_${input}_enable`;
            const address = unit + key;
            if (!DJCi500.fxRouteConnections.has(address)) {
                DJCi500.fxRouteConnections.add(address);
                engine.setValue(unit, key, 0);
                DJCi500.fxConnections.push(engine.makeConnection(unit, key, value => {
                    if (value) {
                        engine.setValue(unit, key, 0);
                    }
                }));
            }
        }
    }
    for (const deck of [DJCi500.deckA, DJCi500.deckB]) {
        if (deck && script.deckFromGroup(deck.currentDeck) > count) {
            deck.setCurrentDeck(`[Channel${deck.side}]`);
        }
    }
    DJCi500.refreshDeckLeds();
};

DJCi500.initFx = function() {
    DJCi500.configureFxDecks();
    DJCi500.fxConnections.push(engine.makeConnection("[App]", "num_decks", DJCi500.configureFxDecks));
};

///////////////////////////////////////////////////////////////
//                          SLICER                           //
///////////////////////////////////////////////////////////////
DJCi500.initSlicer = function(group, status) {
    const state = {group, status, active: false, grid: null, beats: [], hit: null, restore: null};
    DJCi500.slicers[group] = state;
    engine.makeConnection(group, "beat_in_bar", () => {
        DJCi500.readSlicerGrid(state);
        DJCi500.paintSlicer(state);
    });
    engine.makeConnection(group, "track_loaded", () => {
        DJCi500.finishSlice(state, true);
        state.grid = null;
        state.beats = [];
        DJCi500.paintSlicer(state);
    });
    engine.makeConnection(group, "play", value => {
        if (!value) {
            DJCi500.finishSlice(state, true);
        }
    });
};

DJCi500.readSlicerGrid = function(state) {
    const group = state.group;
    const beat = engine.getValue(group, "beat_in_bar") - 1;
    const prev = engine.getValue(group, "beat_prev");
    const next = engine.getValue(group, "beat_next");
    if (!Number.isInteger(beat) || beat < 0 || beat > 3 ||
            !Number.isFinite(prev) || !Number.isFinite(next) || prev < 0 || next <= prev) {
        state.grid = null;
        return;
    }
    const last = state.grid;
    let index = beat;
    if (last && last.prev === prev && last.index % 4 === beat) {
        index = last.index;
    } else if (state.hit && state.hit.pad % 4 === beat) {
        index = state.hit.pad;
    } else if (last && last.next === prev && (last.index + 1) % 4 === beat) {
        index = (last.index + 1) % 8;
    } else if (last && last.prev === next && (last.index + 3) % 4 === beat) {
        index = (last.index + 7) % 8;
    } else if (state.beats[beat + 4] === prev) {
        index = beat + 4;
    }
    state.beats[index] = prev;
    state.grid = {prev, next, index};
};

DJCi500.paintSlicer = function(state) {
    if (!state.active) {
        return;
    }
    for (let i = 0; i < 8; ++i) {
        const color = state.hit && state.hit.pad === i ? 0x62 :
            state.grid && state.grid.index === i ? 0x7F : 0x03;
        midi.sendShortMsg(state.status, 0x20 + i, color);
    }
};

DJCi500.selectSlicer = function(group, active) {
    const state = DJCi500.slicers[group];
    state.active = active;
    if (active) {
        DJCi500.readSlicerGrid(state);
        DJCi500.paintSlicer(state);
    } else {
        DJCi500.finishSlice(state, true);
    }
};

DJCi500.cancelSliceHit = function(state) {
    const hit = state.hit;
    state.hit = null;
    if (hit.timer) {
        engine.stopTimer(hit.timer);
    }
    if (hit.rolling) {
        engine.setValue(state.group, "beatlooproll_1_activate", 0);
    }
};

DJCi500.restoreSlice = function(state) {
    const saved = state.restore;
    state.restore = null;
    if (saved.timer) {
        engine.stopTimer(saved.timer);
    }
    if (engine.getValue(state.group, "track_loaded")) {
        if (saved.loop) {
            engine.setValue(state.group, "loop_enabled", 1);
        }
        if (saved.slip) {
            engine.setValue(state.group, "slip_enabled", 1);
        }
    }
};

DJCi500.finishSlice = function(state, immediate) {
    if (state.hit) {
        const saved = state.hit.saved;
        DJCi500.cancelSliceHit(state);
        engine.setValue(state.group, "slip_enabled", 0);
        DJCi500.paintSlicer(state);
        if (saved.slip || saved.loop) {
            state.restore = saved;
            if (!immediate) {
                saved.timer = engine.beginTimer(40, () => {
                    if (state.restore === saved) {
                        saved.timer = 0;
                        DJCi500.restoreSlice(state);
                    }
                }, true);
                if (saved.timer) {
                    return;
                }
            }
        }
    }
    if (state.restore) {
        DJCi500.restoreSlice(state);
    }
};

DJCi500.slicerButtonFunc = function(_channel, control, value, _status, group) {
    const pad = control >= 0x28 ? control - 0x28 : control - 0x20;
    const state = DJCi500.slicers[group];
    if (!state || pad < 0 || pad >= 8) {
        return;
    }
    if (!value) {
        if (state.hit && state.hit.pad === pad) {
            state.hit.held = false;
            if (state.hit.rolling) {
                DJCi500.finishSlice(state, false);
            }
        }
        return;
    }
    const bpm = engine.getValue(group, "bpm");
    const phase = engine.getValue(group, "beat_distance");
    DJCi500.readSlicerGrid(state);
    if (!state.grid || !engine.getValue(group, "track_loaded") ||
            !Number.isFinite(bpm) || bpm < 1 || bpm > 1000 ||
            !Number.isFinite(phase) || phase < 0 || phase > 1) {
        DJCi500.finishSlice(state, true);
        return;
    }
    if (state.restore) {
        DJCi500.restoreSlice(state);
    }
    const saved = state.hit ? state.hit.saved : {
        slip: engine.getValue(group, "slip_enabled") > 0,
        loop: engine.getValue(group, "loop_enabled") > 0,
    };
    if (state.hit) {
        DJCi500.cancelSliceHit(state);
    }
    state.active = true;
    const hit = {pad, saved, held: true, rolling: false, timer: 0};
    state.hit = hit;
    if (engine.getValue(group, "loop_enabled") > 0) {
        engine.setValue(group, "loop_enabled", 0);
    }
    engine.setValue(group, "slip_enabled", 1);
    engine.setValue(group, "beatjump", pad - state.grid.index - phase);
    DJCi500.paintSlicer(state);

    const beatMs = 60000 / bpm;
    const holdMs = Math.max(20, Math.min(100, Math.round(beatMs / 5)));
    hit.timer = engine.beginTimer(holdMs, () => {
        if (state.hit !== hit) {
            return;
        }
        hit.timer = 0;
        if (hit.held && engine.getValue(group, "play")) {
            hit.rolling = true;
            engine.setValue(group, "beatlooproll_1_activate", 1);
            return;
        }
        const remaining = Math.round((phase >= 0.8 ? 2 - phase : 1 - phase) * beatMs) - holdMs;
        if (remaining >= 20 && engine.getValue(group, "play")) {
            hit.timer = engine.beginTimer(remaining, () => {
                if (state.hit === hit) {
                    hit.timer = 0;
                    DJCi500.finishSlice(state, false);
                }
            }, true);
        }
        if (!hit.timer) {
            DJCi500.finishSlice(state, false);
        }
    }, true);
    if (!hit.timer) {
        DJCi500.finishSlice(state, true);
    }
};

DJCi500.shutdown = function() {
    if (DJCi500.tempoTimer) {
        engine.stopTimer(DJCi500.tempoTimer);
        DJCi500.tempoTimer = 0;
    }
    DJCi500.fxConnections.forEach(connection => connection.disconnect());
    DJCi500.fxConnections = [];
    DJCi500.fxConfigured.clear();
    DJCi500.fxRouteConnections.clear();
    for (const deck of [DJCi500.deckA, DJCi500.deckB]) {
        if (deck && deck.stemConnections) {
            deck.stemConnections.forEach(connection => connection.disconnect());
        }
        if (deck && deck.bankConnection) {
            deck.bankConnection.disconnect();
        }
    }
    for (let number = 1; number <= Math.min(4, engine.getValue("[App]", "num_decks")); ++number) {
        engine.setValue(`[Channel${number}]`, "hercules_controlled", 0);
        engine.setValue(`[Channel${number}]`, "hercules_fx_unit", 0);
        engine.setValue(`[Channel${number}]`, "hercules_pad_mode", 0);
        engine.setValue(`[Channel${number}]`, "hercules_shift", 0);
        engine.setValue(`[Channel${number}]`, "hercules_fx_focus", 0);
    }
    for (const state of Object.values(DJCi500.slicers)) {
        DJCi500.finishSlice(state, true);
    }
    // Cleanup
    for (let number = 1; number <= 4; ++number) {
        midi.sendShortMsg(0x90, 0x13 + number, 0);
        midi.sendShortMsg(0x93, 0x13 + number, 0);
    }
    if (DJCi500.energyConnection) {
        DJCi500.energyConnection.disconnect();
    }
    midi.sendShortMsg(0x90, 0x04, 0);
    midi.sendShortMsg(0xB0, 0x7F, 0x7E);

};
