import Mixxx 1.0 as Mixxx
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Text {
    id: label

    required property string group
    property bool showWheelButton: false
    signal wheelRequested()

    readonly property var player: Mixxx.PlayerManager.getPlayer(group)
    readonly property string camelot: Mixxx.KeyUtils.camelotFromKey(liveKey.value)
    text: camelot || "–"
    enabled: !!player?.isLoaded
    Accessible.role: Accessible.Button
    Accessible.name: qsTr("Key Shift %1").arg(camelot)
    Accessible.onPressAction: openPanel()

    Mixxx.ControlProxy { id: liveKey; group: label.group; key: "key" }

    function openPanel() {
        if (enabled)
            panel.createObject(label).open();
    }

    MouseArea {
        anchors.fill: parent
        anchors.margins: -4
        cursorShape: Qt.PointingHandCursor
        onClicked: label.openPanel()
    }

    Component {
        id: panel

        Popup {
            id: popup

            parent: Overlay.overlay
            anchors.centerIn: parent
            width: Math.min(344, parent.width - 12)
            height: Math.min(body.implicitHeight + 24, parent.height - 12)
            padding: 12
            modal: true
            focus: true
            onClosed: destroy()
            background: Rectangle {
                radius: 12
                color: "#141b27"
                border.color: "#425168"
            }

            Connections {
                target: label.player
                function onTrackChanged() { popup.close(); }
            }

            Mixxx.ControlProxy { id: original; group: label.group; key: "file_key" }
            // Absolute semitones from the file key, including any unlocked tempo change.
            Mixxx.ControlProxy { id: shift; group: label.group; key: "pitch" }
            Mixxx.ControlProxy { id: lock; group: label.group; key: "keylock" }
            Mixxx.ControlProxy { id: resetKey; group: label.group; key: "reset_key" }
            Mixxx.ControlProxy { id: syncKey; group: label.group; key: "sync_key" }
            Mixxx.ControlProxy { id: decks; group: "[App]"; key: "num_decks" }

            component Pad: Button {
                property bool lit: false
                Layout.fillWidth: true
                Layout.preferredHeight: 42
                Layout.minimumWidth: 0
                padding: 4
                background: Rectangle {
                    radius: 6
                    color: parent.down ? "#416588" : parent.lit ? "#136958" : "#28374c"
                }
                contentItem: Text {
                    text: parent.text
                    color: parent.enabled ? "#ffffff" : "#8192a8"
                    font.bold: true
                    font.pixelSize: 14
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                }
            }

            contentItem: Flickable {
                clip: true
                contentHeight: body.implicitHeight
                boundsBehavior: Flickable.StopAtBounds

                ColumnLayout {
                    id: body
                    width: parent.width
                    spacing: 6

                    RowLayout {
                        Layout.fillWidth: true
                        Text {
                            Layout.fillWidth: true
                            color: "#e5ecfa"
                            font.bold: true
                            text: qsTr("Key Shift · Deck %1").arg(label.group.replace(/\D/g, ""))
                        }
                        Pad {
                            Layout.preferredWidth: 42
                            Layout.fillWidth: false
                            text: "✕"
                            Accessible.name: qsTr("Close")
                            onClicked: popup.close()
                        }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        Text {
                            color: "#a7b8cf"
                            text: qsTr("Original %1").arg(Mixxx.KeyUtils.camelotFromKey(original.value) || "–")
                        }
                        Text {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignHCenter
                            font.pixelSize: 28
                            font.bold: true
                            color: "#66e3c4"
                            text: label.camelot || "–"
                        }
                        Text {
                            color: "#ffffff"
                            text: (shift.value > 0 ? "+" : "") + Number(shift.value.toFixed(2)) + " st"
                        }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        Pad {
                            text: "−1"
                            enabled: shift.value > -6
                            onClicked: shift.value = Math.max(-6, shift.value - 1)
                        }
                        Pad {
                            text: qsTr("Reset")
                            onClicked: resetKey.trigger()
                        }
                        Pad {
                            text: "+1"
                            enabled: shift.value < 6
                            onClicked: shift.value = Math.min(6, shift.value + 1)
                        }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        Pad {
                            text: "Key Lock"
                            lit: lock.value > 0
                            Accessible.checkable: true
                            Accessible.checked: lit
                            onClicked: lock.toggle()
                        }
                        Pad {
                            text: "Key Sync"
                            enabled: !!label.camelot
                            onClicked: syncKey.trigger()
                        }
                    }
                    Repeater {
                        model: decks.value
                        delegate: Text {
                            required property int index
                            readonly property string deckGroup: "[Channel" + (index + 1) + "]"
                            Mixxx.ControlProxy { id: other; group: deckGroup; key: "key" }
                            readonly property string keyName: Mixxx.KeyUtils.camelotFromKey(other.value)
                            readonly property int distance: keyName && label.camelot
                                    ? Math.abs(parseInt(keyName, 10) - parseInt(label.camelot, 10)) : -1
                            readonly property bool compatible: distance === 0 ||
                                    (keyName.slice(-1) === label.camelot.slice(-1) && (distance === 1 || distance === 11))
                            visible: deckGroup !== label.group && !!keyName && !!label.camelot
                            Layout.alignment: Qt.AlignHCenter
                            color: compatible ? "#66e3c4" : "#b2bfd2"
                            text: qsTr("Deck %1 · %2 · %3").arg(index + 1).arg(keyName)
                                    .arg(compatible ? qsTr("Compatible") : qsTr("Not compatible"))
                        }
                    }
                    Pad {
                        visible: label.showWheelButton
                        text: qsTr("Keywheel")
                        onClicked: {
                            popup.close();
                            label.wheelRequested();
                        }
                    }
                }
            }
        }
    }
}
