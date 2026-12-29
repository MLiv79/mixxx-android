import "." as Skin
import QtQuick 2.12

Skin.Button {
    id: root

    required property int hotcueNumber
    required property string group

    required property var padTools
    text: (padTools.deleting && hotcue.isSet ? "× " : "") + hotcueNumber
    activeColor: padTools.deleting ? "#ff5268" : hotcue.color
    highlight: hotcue.isSet

    Skin.Hotcue {
        id: hotcue
        group: root.group
        hotcueNumber: root.hotcueNumber
    }

    onPressed: padTools.press(hotcue)
    onReleased: hotcue.releasePad()
    onCanceled: hotcue.releasePad()
}
