import Mixxx 1.0 as Mixxx
import QtQuick 2.12
import "Theme"

Item {
    id: root

    required property int hotcueNumber
    required property string group
    property alias activate: hotcueActivateControl.value
    property alias clear: hotcueClearControl.value
    readonly property bool isSet: hotcueStatusControl.value != 0
    readonly property color color: {
        if (hotcueColorControl.value < 0)
            return Theme.deckActiveColor;

        return "#" + hotcueColorControl.value.toString(16).padStart(6, "0");
    }

    // Only release an activation started by this pad. Changing DEL while
    // holding a cue must never turn the release into a different action.
    property bool held: false
    property int heldNumber: 0

    function pressPad() {
        if (!held) {
            heldNumber = hotcueNumber;
            held = true;
            hotcueActivateControl.value = 1;
        }
    }

    function releasePad() {
        if (held) {
            hotcueActivateControl.value = 0;
            held = false;
        }
    }

    function deletePad() {
        if (isSet)
            hotcueClearControl.trigger();
    }

    onVisibleChanged: if (!visible) releasePad()
    Component.onDestruction: releasePad()

    function setColor(newColor) {
        hotcueColorControl.value = (parseInt(newColor.r * 255) << 16) | (parseInt(newColor.g * 255) << 8) | parseInt(newColor.b * 255);
    }

    Mixxx.ControlProxy {
        id: hotcueColorControl

        group: root.group
        key: "hotcue_" + root.hotcueNumber + "_color"
    }

    Mixxx.ControlProxy {
        id: hotcueActivateControl

        group: root.group
        key: "hotcue_" + (root.held ? root.heldNumber : root.hotcueNumber) + "_activate"
    }

    Mixxx.ControlProxy {
        id: hotcueStatusControl

        group: root.group
        key: "hotcue_" + root.hotcueNumber + "_status"
    }

    Mixxx.ControlProxy {
        id: hotcueClearControl

        group: root.group
        key: "hotcue_" + root.hotcueNumber + "_clear"
    }
}
