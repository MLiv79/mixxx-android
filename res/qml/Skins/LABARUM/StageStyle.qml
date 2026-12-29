import QtQuick

QtObject {
    required property string variant
    required property bool deckWaveforms

    readonly property bool onyx: variant !== ""
    readonly property bool digital: variant === "digital"
    readonly property color left: !onyx ? "#29a8ff" : digital ? "#578bc4" : "#8ea9be"
    readonly property color right: !onyx ? "#ff7b24" : digital ? "#c45960" : "#c8a56e"
    readonly property color accent: !onyx ? "#2b92ff" : digital ? "#729ac4" : "#bba477"
    readonly property color play: !onyx ? "#24e07a" : digital ? "#58b58a" : "#65ab8a"
    readonly property color cue: !onyx ? "#ff951c" : digital ? "#d7a34b" : "#d3a45e"
    readonly property bool tintWaves: onyx && deckWaveforms

    function tint(group) {
        if (!tintWaves)
            return "transparent";
        return group === "[Channel1]" ? left : group === "[Channel2]" ? right : "transparent";
    }

    readonly property color panel: !onyx ? "#0b0f17" : "#080808"
    readonly property color key: !onyx ? "#141923" : "#141414"
    readonly property color edge: !onyx ? "#283244" : "#292929"
    readonly property color text: !onyx ? "#dce6f5" : "#e4e4e4"
    readonly property color muted: !onyx ? "#8f9eb5" : "#929292"

    readonly property color fx: onyx ? accent : "#38bdf8"
    readonly property color effectParameter: onyx ? accent : "#b86bff"
    readonly property color filter: onyx ? accent : "#24d4ff"
    readonly property color loop: onyx ? cue : "#ff9d1c"
    readonly property color monitor: onyx ? cue : "#ffb020"
    readonly property color header: onyx ? panel : "#0e131d"
    readonly property color pad: onyx ? key : "#111622"
    readonly property color headerBorder: onyx ? edge : "#1e2738"
    readonly property color panelBorder: onyx ? edge : "#1e2636"
    readonly property color hint: onyx ? muted : "#7c8ba1"
}
