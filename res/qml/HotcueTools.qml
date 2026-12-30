import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

RowLayout {
    id: tools

    required property string group
    required property var currentTrack
    property bool deleting: false
    property bool coloring: false
    property bool showPalette: true
    readonly property int deleteButtonWidth: Math.ceil(deleteTool.labelWidth) + 6
    spacing: 3

    function reset() {
        deleting = false;
        coloring = false;
        palettePopup.close();
    }

    function press(cue) {
        if (deleting) {
            cue.deletePad();
        } else if (coloring) {
            if (cue.isSet) {
                selected.hotcueNumber = cue.hotcueNumber;
                coloring = false;
                palettePopup.open();
            }
        } else {
            cue.pressPad();
        }
    }

    onCurrentTrackChanged: reset()
    onVisibleChanged: if (!visible) reset()

    Hotcue {
        id: selected
        group: tools.group
        hotcueNumber: 1
        visible: false
    }
    HotcuePopup {
        id: palettePopup
        parent: Overlay.overlay
        anchors.centerIn: parent
        hotcue: selected
        allowClear: false
    }

    component Tool: Rectangle {
        readonly property real labelWidth: caption.implicitWidth
        required property string label
        required property bool active
        required property color accent
        signal clicked()
        Layout.fillHeight: true
        Layout.fillWidth: true
        Layout.minimumWidth: 24
        implicitWidth: 36
        implicitHeight: 24
        radius: 3
        color: active ? accent : "#1c232e"
        border.color: active ? "white" : "#495563"
        Accessible.role: Accessible.Button
        Accessible.name: label
        Accessible.checkable: true
        Accessible.checked: active
        Accessible.onPressAction: clicked()
        Text {
            id: caption
            anchors.fill: parent
            color: parent.active ? "#11151c" : parent.accent
            font.bold: true
            font.pixelSize: Math.min(13, parent.height * 0.6)
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
            text: parent.label
        }
        TapHandler { onTapped: parent.clicked() }
    }

    Tool {
        visible: tools.showPalette
        label: "◉"
        Accessible.name: qsTr("Hot cue color")
        active: tools.coloring
        accent: "#73d9ff"
        onClicked: {
            tools.deleting = false;
            tools.coloring = !tools.coloring;
        }
    }
    Tool {
        id: deleteTool
        label: "DEL"
        active: tools.deleting
        accent: "#ff5268"
        onClicked: {
            tools.coloring = false;
            tools.deleting = !tools.deleting;
        }
    }
}
