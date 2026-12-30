import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import Mixxx 1.0 as Mixxx

ColumnLayout {
    id: root

    readonly property var batch: Mixxx.MobileLibrary.trackSenseBatch
    readonly property int done: batch.saved + batch.failed + batch.skipped
    spacing: 8

    component ActionButton: Button {
        property color tint: "#16485d"
        Layout.fillWidth: true
        Layout.preferredHeight: 42
        background: Rectangle {
            radius: 5
            color: parent.down ? Qt.lighter(parent.tint, 1.3) : parent.tint
        }
        contentItem: Text {
            text: parent.text
            color: "white"
            font.bold: true
            font.pixelSize: 13
            fontSizeMode: Text.HorizontalFit
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
        }
    }

    ActionButton {
        text: qsTr("Mix Points · %1 bars").arg(Mixxx.Config.trackSenseMixBars)
        enabled: !root.batch.running
        onClicked: mixOptions.open()
    }
    Popup {
        id: mixOptions
        parent: Overlay.overlay
        anchors.centerIn: parent
        width: Math.min(390, parent.width - 24)
        height: Math.min(mixForm.implicitHeight + 24, parent.height - 24)
        modal: true
        focus: true
        padding: 12
        palette.windowText: "white"
        palette.text: "white"
        background: Rectangle { color: "#181e29"; radius: 8 }
        contentItem: Flickable {
            clip: true
            contentHeight: mixForm.implicitHeight
            ScrollBar.vertical: ScrollBar {}
            ColumnLayout {
                id: mixForm
                width: parent.width
                ActionButton {
                    text: qsTr("Primary / alternate · %1 / %2 bars")
                            .arg(Mixxx.Config.trackSenseMixBars).arg(Mixxx.Config.trackSenseMixBars / 2)
                    onClicked: Mixxx.Config.trackSenseMixBars = Mixxx.Config.trackSenseMixBars === 32 ? 16 : 32
                }
                CheckBox {
                    text: qsTr("Generate Mix Points")
                    checked: Mixxx.Config.trackSenseMixEnabled
                    onToggled: Mixxx.Config.trackSenseMixEnabled = checked
                }
                CheckBox {
                    text: qsTr("Waveform flags")
                    checked: Mixxx.Config.trackSenseMixFlags
                    onToggled: Mixxx.Config.trackSenseMixFlags = checked
                }
                CheckBox {
                    text: qsTr("Overview zones")
                    checked: Mixxx.Config.trackSenseMixOverview
                    onToggled: Mixxx.Config.trackSenseMixOverview = checked
                }
                CheckBox {
                    text: qsTr("Mix Out countdown")
                    checked: Mixxx.Config.trackSenseMixCountdown
                    onToggled: Mixxx.Config.trackSenseMixCountdown = checked
                }
                CheckBox {
                    text: qsTr("Show alternate markers")
                    checked: Mixxx.Config.trackSenseMixAlternatives
                    onToggled: Mixxx.Config.trackSenseMixAlternatives = checked
                }
                ActionButton {
                    text: Mixxx.Config.trackSenseMixEnabled
                            ? qsTr("Update mix pads only · v6 collection")
                            : qsTr("Remove automatic mix pads · v6 collection")
                    onClicked: {
                        mixOptions.close();
                        Mixxx.MobileLibrary.startTrackSenseBatch(Mixxx.MobileLibrary.MixOnly, false);
                    }
                }
            }
        }
    }

    ActionButton {
        tint: root.batch.running ? "#853c28" : "#16485d"
        enabled: !root.batch.stopping
        text: root.batch.stopping ? qsTr("Stopping…")
                : root.batch.running ? qsTr("Stop TrackSense Smart")
                : qsTr("TrackSense Smart · Analyze collection")
        onClicked: {
            if (root.batch.running)
                Mixxx.MobileLibrary.stopTrackSenseBatch();
            else
                options.open();
        }
    }
    ProgressBar {
        Layout.fillWidth: true
        visible: root.batch.running
        to: Math.max(1, root.batch.total)
        value: root.done
    }
    Text {
        Layout.fillWidth: true
        visible: root.batch.queryError || root.batch.total > 0
        wrapMode: Text.WordWrap
        color: root.batch.queryError || root.batch.failed ? "#ffc477" : "#b5d8e6"
        font.pixelSize: 12
        text: root.batch.queryError ? qsTr("Could not read the collection.")
                : (root.batch.stopped ? qsTr("Stopped") + " · " : "")
                    + qsTr("%1/%2 · Saved %3 · Skipped %4 · Failed %5")
                        .arg(root.done).arg(root.batch.total).arg(root.batch.saved)
                        .arg(root.batch.skipped).arg(root.batch.failed)
    }

    Popup {
        id: options
        parent: Overlay.overlay
        anchors.centerIn: parent
        width: Math.min(490, parent.width - 24)
        height: Math.min(form.implicitHeight + 32, parent.height - 24)
        modal: true
        focus: true
        padding: 16
        palette.windowText: "#e5edf8"
        palette.text: "#e5edf8"
        onAboutToShow: {
            outdated.checked = true;
            replace.checked = false;
            scroll.contentY = 0;
        }
        background: Rectangle {
            color: "#181e29"
            border.color: "#466277"
            radius: 10
        }
        contentItem: Flickable {
            id: scroll
            clip: true
            contentHeight: form.implicitHeight
            boundsBehavior: Flickable.StopAtBounds
            ScrollBar.vertical: ScrollBar {}

            ColumnLayout {
                id: form
                width: parent.width
                spacing: 6
                Text {
                    Layout.fillWidth: true
                    color: "#6de3ff"
                    font.bold: true
                    font.pixelSize: 17
                    text: "TrackSense Smart · v" + root.batch.version
                }
                Text {
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                    color: "#b8c6d6"
                    text: qsTr("Update sections and Hot Cues only. Stopping keeps completed tracks.")
                }
                RadioButton {
                    id: missing
                    Layout.fillWidth: true
                    text: qsTr("Only tracks without TrackSense")
                }
                RadioButton {
                    id: outdated
                    Layout.fillWidth: true
                    text: qsTr("Missing or outdated analyses")
                }
                RadioButton {
                    id: allTracks
                    Layout.fillWidth: true
                    text: qsTr("All tracks")
                }
                CheckBox {
                    id: replace
                    Layout.fillWidth: true
                    text: qsTr("Replace manual Hot Cues too")
                }
                Text {
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                    color: replace.checked ? "#ffbc80" : "#b8c6d6"
                    text: replace.checked
                            ? qsTr("This permanently replaces all Hot Cues on pads 1–8 for the selected tracks. Saved loops are kept.")
                            : qsTr("Manual, edited and unrecognized cues are kept. TrackSense updates its own cues and fills free pads.")
                }
                RowLayout {
                    Layout.fillWidth: true
                    ActionButton {
                        tint: "#303e50"
                        text: qsTr("Cancel")
                        onClicked: options.close()
                    }
                    ActionButton {
                        tint: replace.checked ? "#a33b27" : "#006658"
                        text: replace.checked ? qsTr("Replace and scan") : qsTr("Start")
                        onClicked: {
                            Mixxx.MobileLibrary.startTrackSenseBatch(
                                    missing.checked ? Mixxx.MobileLibrary.Missing
                                            : allTracks.checked ? Mixxx.MobileLibrary.AllTracks
                                            : Mixxx.MobileLibrary.Outdated,
                                    replace.checked);
                            options.close();
                        }
                    }
                }
            }
        }
    }
}
