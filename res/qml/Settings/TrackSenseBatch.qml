import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import Mixxx 1.0 as Mixxx

Category {
    id: root

    readonly property var batch: Mixxx.MobileLibrary.trackSenseBatch
    readonly property int done: batch.saved + batch.failed + batch.skipped
    readonly property bool busy: Mixxx.MobileLibrary.backupRunning || Mixxx.MobileLibrary.restoreRunning
    label: qsTr("TrackSense")
    tabs: [qsTr("Mix Points"), qsTr("Hot Cues"), qsTr("BPM & key")]
    onSelectedIndexChanged: page.contentY = 0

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

    component Note: Text {
        Layout.fillWidth: true
        wrapMode: Text.WordWrap
        font.pixelSize: 13
        color: "#b5c9db"
    }

    component Toggle: CheckBox {
        Layout.fillWidth: true
        palette.windowText: "#e5edf8"
        palette.text: "#e5edf8"
    }

    Flickable {
        id: page
        anchors.fill: parent
        clip: true
        contentWidth: width
        contentHeight: body.implicitHeight + 24
        boundsBehavior: Flickable.StopAtBounds
        ScrollBar.vertical: ScrollBar {}

        ColumnLayout {
            id: body
            x: 12
            y: 12
            width: Math.max(0, page.width - 24)
            spacing: 8

            ColumnLayout {
                Layout.fillWidth: true
                visible: root.selectedIndex === 0
                enabled: !root.batch.running && !root.busy
                Note {
                    text: qsTr("Mix IN / OUT · Primary and alternate lengths")
                    color: "#6de3ff"
                    font.bold: true
                }
                RowLayout {
                    Layout.fillWidth: true
                    Repeater {
                        model: [32, 16]
                        ActionButton {
                            required property int modelData
                            readonly property bool selected: Mixxx.Config.trackSenseMixBars === modelData
                            Layout.preferredWidth: 1
                            tint: selected ? "#00765f" : "#303e50"
                            text: (selected ? "✓  " : "") + qsTr("%1 / %2 bars").arg(modelData).arg(modelData / 2)
                            onClicked: Mixxx.Config.trackSenseMixBars = modelData
                        }
                    }
                }
                Repeater {
                    model: 2
                    delegate: RowLayout {
                        id: strategy
                        required property int index
                        readonly property bool incoming: index === 0
                        Layout.fillWidth: true
                        Note { text: strategy.incoming ? "IN" : "OUT" }
                        Repeater {
                            model: strategy.incoming ? [qsTr("Smart"), qsTr("Vocal"), qsTr("Drop / Chorus")]
                                                     : [qsTr("Smart"), qsTr("Outro"), qsTr("Vocal end")]
                            delegate: ActionButton {
                                required property int index
                                required property string modelData
                                Layout.preferredWidth: 1
                                readonly property bool chosen: index === (strategy.incoming
                                        ? Mixxx.Config.trackSenseMixInMode : Mixxx.Config.trackSenseMixOutMode)
                                text: (chosen ? "✓  " : "") + modelData
                                tint: chosen ? "#00765f" : "#303e50"
                                onClicked: {
                                    if (strategy.incoming)
                                        Mixxx.Config.trackSenseMixInMode = index;
                                    else
                                        Mixxx.Config.trackSenseMixOutMode = index;
                                }
                            }
                        }
                    }
                }
                Toggle {
                    text: qsTr("Generate Mix Points on pads 13–16")
                    checked: Mixxx.Config.trackSenseMixEnabled
                    onToggled: Mixxx.Config.trackSenseMixEnabled = checked
                }
                Note {
                    text: qsTr("Scan outdated tracks for v8. Then update mix pads only after changing strategy. Vocal positions are estimates. Missing windows stay empty. Manual cues are kept.")
                }
                ActionButton {
                    text: Mixxx.Config.trackSenseMixEnabled
                            ? qsTr("Update mix pads only · collection")
                            : qsTr("Remove automatic mix pads · collection")
                    tint: Mixxx.Config.trackSenseMixEnabled ? "#16485d" : "#853c28"
                    onClicked: Mixxx.MobileLibrary.startTrackSenseBatch(Mixxx.MobileLibrary.MixOnly, false)
                }
                Note {
                    Layout.topMargin: 8
                    color: "#6de3ff"
                    font.bold: true
                    text: qsTr("Waveform display")
                }
                Toggle {
                    text: qsTr("Waveform flags and transition diamonds")
                    checked: Mixxx.Config.trackSenseMixFlags
                    onToggled: Mixxx.Config.trackSenseMixFlags = checked
                }
                Toggle {
                    text: qsTr("Overview zones")
                    checked: Mixxx.Config.trackSenseMixOverview
                    onToggled: Mixxx.Config.trackSenseMixOverview = checked
                }
                Toggle {
                    text: qsTr("Mix IN / OUT countdown to diamond")
                    checked: Mixxx.Config.trackSenseMixCountdown
                    onToggled: Mixxx.Config.trackSenseMixCountdown = checked
                }
                Toggle {
                    text: qsTr("Show alternate markers")
                    checked: Mixxx.Config.trackSenseMixAlternatives
                    onToggled: Mixxx.Config.trackSenseMixAlternatives = checked
                }
            }

            ColumnLayout {
                visible: root.selectedIndex === 1
                Layout.fillWidth: true
                Note {
                    text: qsTr("Automatic analysis")
                    font.bold: true
                    color: "#6de3ff"
                }
                Toggle {
                    text: qsTr("Scan missing TrackSense data on load")
                    checked: Mixxx.Config.trackSenseAutoScan
                    onToggled: Mixxx.Config.trackSenseAutoScan = checked
                }
                Toggle {
                    text: qsTr("Create automatic Hot Cues")
                    checked: Mixxx.Config.trackSenseAutoMagicCues
                    onToggled: Mixxx.Config.trackSenseAutoMagicCues = checked
                }
                Note {
                    text: qsTr("Automatic cues are added to tracks without Hot Cues. A manual TrackSense scan can update existing tracks. Double-tap CUE for pads 9–16.")
                }
                ActionButton {
                    visible: !root.batch.running
                    enabled: !root.busy
                    text: qsTr("TrackSense Smart · Analyze collection")
                    onClicked: options.open()
                }
            }

            ColumnLayout {
                visible: root.selectedIndex === 2
                Layout.fillWidth: true
                enabled: !root.batch.running && !root.busy
                spacing: 12
                Note {
                    color: "#6de3ff"
                    font.bold: true
                    text: qsTr("Collection pre-analysis")
                }
                Note {
                    text: qsTr("Re-analyze beatgrids for adaptive tempo detection on live tracks. After it finishes, scan Hot Cues again to update sections and mix points.")
                }
                ActionButton {
                    tint: "#006658"
                    text: qsTr("Analyze tracks without BPM/key")
                    onClicked: Mixxx.MobileLibrary.analyzeUnanalyzedTracks()
                }
                ActionButton {
                    text: qsTr("Re-analyze the whole collection")
                    onClicked: reanalyzePopup.open()
                }
            }

            ActionButton {
                visible: root.batch.running
                tint: "#853c28"
                enabled: !root.batch.stopping
                text: root.batch.stopping ? qsTr("Stopping…") : qsTr("Stop TrackSense Smart")
                onClicked: Mixxx.MobileLibrary.stopTrackSenseBatch()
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

        }
    }

    Popup {
        id: reanalyzePopup
        parent: Overlay.overlay
        anchors.centerIn: parent
        width: Math.min(490, parent.width - 24)
        height: Math.min(gridForm.implicitHeight + 32, parent.height - 24)
        modal: true
        focus: true
        padding: 16
        background: Rectangle { color: "#181e29"; radius: 10; border.color: "#ffab40" }
        contentItem: Flickable {
            clip: true
            contentHeight: gridForm.implicitHeight
            boundsBehavior: Flickable.StopAtBounds
            ScrollBar.vertical: ScrollBar {}
            ColumnLayout {
                id: gridForm
                width: parent.width
                spacing: 10
                Note {
                    text: qsTr("Re-analyze the whole collection?")
                    font.bold: true
                    color: "white"
                }
                Note {
                    text: qsTr("The waveforms, keys and the rest of the analysis are done again in the background. You can keep the beatgrids or analyze them again too.")
                }
                Note {
                    color: "#ffcc80"
                    text: qsTr("Analyzing the beatgrids again replaces the ones you corrected by hand, unless you locked them. Locked beatgrids and those of Rekordbox are always kept.")
                }
                ActionButton {
                    text: qsTr("Keep beatgrids")
                    tint: "#006658"
                    onClicked: {
                        Mixxx.MobileLibrary.analyzeAllTracks(false);
                        reanalyzePopup.close();
                    }
                }
                ActionButton {
                    text: qsTr("Also re-analyze beatgrids")
                    tint: "#853c28"
                    onClicked: {
                        Mixxx.MobileLibrary.analyzeAllTracks(true);
                        reanalyzePopup.close();
                    }
                }
                ActionButton {
                    text: qsTr("Cancel")
                    tint: "#303e50"
                    onClicked: reanalyzePopup.close()
                }
            }
        }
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
