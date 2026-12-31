import QtQuick
import Mixxx 1.0 as Mixxx

Rectangle {
    id: badge
    required property url trackUrl
    property bool openAssistant: false
    readonly property int level: {
        const revision = Mixxx.MobileLibrary.energyRevision;
        return visible ? Mixxx.MobileLibrary.energyFor(trackUrl) : 0;
    }
    readonly property bool manual: {
        const revision = Mixxx.MobileLibrary.energyRevision;
        return visible && Mixxx.MobileLibrary.manualEnergy(trackUrl);
    }
    readonly property color ink: ["#92a2b3", "#66abff", "#42d5cb", "#70d991",
                                  "#efda69", "#ffa354", "#ff7175"][level]
    implicitWidth: 32
    implicitHeight: 24
    radius: 4
    color: Qt.rgba(ink.r, ink.g, ink.b, 0.13)
    border.color: Qt.rgba(ink.r, ink.g, ink.b, 0.45)
    Accessible.role: Accessible.Button
    Accessible.name: openAssistant ? qsTr("Music Assistant") : qsTr("Edit energy")
    Accessible.onPressAction: activate()
    function activate() {
        if (openAssistant)
            assistant.value = 1;
        else
            Mixxx.MobileLibrary.editEnergy(trackUrl);
    }
    Mixxx.ControlProxy { id: assistant; group: "[MusicAssistant]"; key: "visible" }
    Text {
        anchors.centerIn: parent
        color: badge.ink
        font.bold: true
        font.pixelSize: Math.min(12, badge.height - 3)
        text: badge.level ? "E" + badge.level + (badge.manual ? "·" : "") : "E–"
    }
    MouseArea {
        anchors.fill: parent
        onClicked: badge.activate()
        onPressAndHold: Mixxx.MobileLibrary.editEnergy(badge.trackUrl)
    }
}
