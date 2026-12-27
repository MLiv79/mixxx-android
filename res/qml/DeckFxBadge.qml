import QtQuick
import Mixxx 1.0 as Mixxx

Rectangle {
    id: badge

    required property string deckGroup
    readonly property bool supported: deckGroup === "[Channel1]" || deckGroup === "[Channel2]"
    readonly property string fxGroup: supported ? "[DeckFX_" + deckGroup + "]" : ""
    readonly property color accent: deckGroup === "[Channel1]" ? "#54ccff" : "#ffad59"
    readonly property var names: ["", "ECHO", "REVERB", "FLANGER", "PHASER"]

    anchors.horizontalCenter: parent.horizontalCenter
    anchors.top: parent.top
    anchors.topMargin: 2
    z: 100
    visible: supported && selection.value > 0 && selection.value < names.length
    width: Math.min(148, parent.width)
    height: 22
    radius: 4
    color: "#ed10151d"
    border.color: accent

    Mixxx.ControlProxy {
        id: selection
        group: badge.fxGroup
        key: badge.supported ? "selection" : ""
    }
    Mixxx.ControlProxy {
        id: intensity
        group: badge.fxGroup
        key: badge.supported ? "mix" : ""
    }
    Text {
        anchors.fill: parent
        anchors.margins: 3
        anchors.bottomMargin: 5
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        color: badge.accent
        font.bold: true
        font.pixelSize: 12
        fontSizeMode: Text.Fit
        text: badge.visible ? "FX" + selection.value + "  " + badge.names[selection.value]
                + "  " + Math.round(intensity.value * 100) + "%" : ""
    }
    Rectangle {
        x: 4
        y: parent.height - 4
        height: 2
        width: Math.max(0, parent.width - 8) * intensity.value
        color: badge.accent
    }
}
