import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Mixxx 1.0 as Mixxx

Item {
    id: root
    readonly property var library: Mixxx.MobileLibrary
    readonly property var colors: ["#95a8bb", "#66abff", "#42d5cb", "#70d991",
                                   "#efda69", "#ffa354", "#ff7175"]
    readonly property int desired: targetLevel.value || master.value || 3
    property int previousScroll: 0
    property url editing
    property bool saveFailed: false

    // getPlayer creates a proxy. Hold one per deck while open instead of
    // constructing new proxies on every change of the active deck or cues.
    readonly property var adviceA: panel.visible ? Mixxx.PlayerManager.getPlayer("[Channel1]") : null
    readonly property var adviceB: panel.visible ? Mixxx.PlayerManager.getPlayer("[Channel2]") : null
    // Compare the loaded decks only while the panel is open. The labels
    // are a proxy for vocal activity, not a vocal stem detector.
    function mixAdvice() {
        if (!panel.visible)
            return "";
        const reverse = playingB.value && (!playingA.value || leaderB.value);
        const a = reverse ? adviceB : adviceA;
        const b = reverse ? adviceA : adviceB;
        if (!a?.hasTrackSense || !b?.hasTrackSense)
            return "";
        const suggestions = [];
        for (const out of a.mixPoints) {
            if (out.incoming)
                continue;
            const entry = b.mixPoints.find(p => p.incoming && p.bars === out.bars);
            if (!entry)
                continue;
            const clash = (out.vocalBars & entry.vocalBars) !== 0;
            suggestions.push(out.bars + " · " + (clash ? qsTr("Possible vocal overlap") : qsTr("Low vocal risk")));
        }
        return suggestions.length ? (reverse ? "2 → 1    " : "1 → 2    ") + suggestions.join("     ") : "";
    }
    Mixxx.ControlProxy { id: leaderB; group: "[Channel2]"; key: "sync_leader" }

    function syncPanel() {
        if (show.value && !panel.visible) {
            previousScroll = scroll.value;
            panel.open();
        } else if (!show.value && panel.visible) {
            panel.close();
        }
        library.updateMusicAssistant();
    }
    function load(deck) {
        if (!panel.visible || debounce.running || library.ranking || list.currentIndex < 0 ||
                list.currentIndex >= list.count || (deck === 1 ? playingA.value : playingB.value))
            return;
        const row = list.model[list.currentIndex];
        if (!row)
            return;
        Mixxx.PlayerManager.getPlayer("[Channel" + deck + "]").loadTrackFromLocationUrl(row.url, false);
        show.value = 0;
    }
    Mixxx.ControlProxy { id: master; group: "[MusicAssistant]"; key: "master_energy" }
    Mixxx.ControlProxy { id: playingA; group: "[Channel1]"; key: "play" }
    Mixxx.ControlProxy { id: playingB; group: "[Channel2]"; key: "play" }
    Mixxx.ControlProxy {
        id: show
        group: "[MusicAssistant]"; key: "visible"
        onValueChanged: Qt.callLater(root.syncPanel)
    }
    Mixxx.ControlProxy {
        id: targetLevel
        group: "[MusicAssistant]"; key: "target"
        onValueChanged: {
            debounce.restart();
            if (!show.value && value > 0) {
                preview.open();
                hidePreview.restart();
            }
        }
    }
    Mixxx.ControlProxy {
        id: scroll
        group: "[MusicAssistant]"; key: "scroll"
        onValueChanged: {
            if (panel.visible && list.count > 0) {
                list.currentIndex = Math.max(0, Math.min(list.count - 1,
                        list.currentIndex + value - root.previousScroll));
                list.positionViewAtIndex(list.currentIndex, ListView.Contain);
            }
            root.previousScroll = value;
        }
    }
    Mixxx.ControlProxy {
        id: loadRequest
        group: "[MusicAssistant]"; key: "load"
        onValueChanged: {
            if (value > 0) {
                const deck = value;
                loadRequest.value = 0;
                root.load(deck);
            }
        }
    }
    Component.onCompleted: Qt.callLater(root.syncPanel)
    Timer { id: debounce; interval: 100; onTriggered: root.library.updateMusicAssistant() }
    // Only read deck state and cached levels here. Disk lookup and ranking run off-thread.
    Timer { interval: 450; running: true; repeat: true; onTriggered: root.library.updateMusicAssistant() }
    Timer { id: hidePreview; interval: 1200; onTriggered: preview.close() }
    Popup {
        id: preview
        parent: Overlay.overlay
        anchors.centerIn: parent
        padding: 14
        closePolicy: Popup.NoAutoClose
        background: Rectangle { radius: 8; color: "#ed101821"; border.color: root.colors[root.desired] }
        contentItem: Label {
            text: qsTr("Target energy  ·  %1 / 6").arg(root.desired)
            font.bold: true; color: root.colors[root.desired]
        }
    }
    Connections {
        target: root.library
        function onEnergyEditorRequested(url) {
            root.editing = url;
            root.saveFailed = false;
            editor.open();
        }
    }
    component LevelRow: RowLayout {
        property bool editingTrack: false
        property int activeLevel: 0
        spacing: 4
        Repeater {
            model: 7
            delegate: Button {
                required property int index
                Layout.fillWidth: true
                Layout.preferredWidth: index ? 38 : 57
                Layout.preferredHeight: 36
                text: index ? String(index) : qsTr("Auto")
                readonly property bool chosen: parent.activeLevel === index
                background: Rectangle {
                    radius: 5
                    color: parent.chosen ? root.colors[parent.index] : "#172432"
                    border.color: root.colors[parent.index]
                }
                contentItem: Text {
                    text: parent.text; color: parent.chosen ? "#0e1520" : root.colors[parent.index]
                    horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
                    font.bold: true; font.pixelSize: 13
                }
                onClicked: {
                    if (parent.editingTrack) {
                        root.saveFailed = !root.library.setEnergy(root.editing, index);
                        if (!root.saveFailed)
                            editor.close();
                    } else {
                        targetLevel.value = index;
                    }
                }
            }
        }
    }
    Popup {
        id: editor
        parent: Overlay.overlay
        anchors.centerIn: parent
        modal: true
        width: Math.min(390, parent.width - 16)
        padding: 14
        background: Rectangle { radius: 10; color: "#111b26"; border.color: "#43556a" }
        contentItem: ColumnLayout {
            spacing: 10
            Label {
                text: qsTr("Track energy")
                color: "white"; font.bold: true; font.pixelSize: 16
            }
            LevelRow {
                Layout.fillWidth: true
                editingTrack: true
                activeLevel: {
                    const revision = root.library.energyRevision;
                    return root.library.manualEnergy(root.editing) ? root.library.energyFor(root.editing) : 0;
                }
            }
            Label {
                Layout.fillWidth: true; wrapMode: Text.Wrap
                color: root.saveFailed ? "#ff8585" : "#b5c4d2"
                text: root.saveFailed ? qsTr("Could not save. Check that the track is in the library.")
                                      : qsTr("Auto uses TrackSense. A dot marks a manual level.")
            }
        }
    }
    Popup {
        id: panel
        parent: Overlay.overlay
        anchors.centerIn: parent
        modal: true
        focus: true
        width: Math.min(parent.width - 16, 720)
        height: Math.min(parent.height - 16, 550)
        padding: 12
        onOpened: preview.close()
        onClosed: show.value = 0
        background: Rectangle { radius: 10; color: "#0f1721"; border.color: "#43556a" }
        contentItem: ColumnLayout {
            spacing: 6
            RowLayout {
                Layout.fillWidth: true
                ColumnLayout {
                    Layout.fillWidth: true; spacing: 2
                    Label { text: qsTr("Music Assistant"); color: "white"; font.bold: true; font.pixelSize: 17 }
                    Label {
                        Layout.fillWidth: true; elide: Text.ElideRight
                        color: root.colors[master.value]; font.pixelSize: 12
                        text: "E" + (master.value || "–") + "  ·  " + (root.library.masterTitle || qsTr("No master track"))
                    }
                }
                Button {
                    text: "×"; Layout.preferredWidth: 42; Layout.preferredHeight: 38
                    Accessible.name: qsTr("Close Music Assistant")
                    font.pixelSize: 22
                    palette.buttonText: "#d8e6f4"
                    background: Rectangle { radius: 5; color: parent.down ? "#35485e" : "#1d2c3d" }
                    onClicked: show.value = 0
                }
            }
            LevelRow { Layout.fillWidth: true; activeLevel: targetLevel.value }
            Label {
                Layout.fillWidth: true
                visible: text.length > 0
                text: root.mixAdvice()
                color: "#8ee5da"
                font.pixelSize: 12
                wrapMode: Text.Wrap
            }
            Label {
                Layout.fillWidth: true; elide: Text.ElideRight; color: "#a7bdce"; font.pixelSize: 12
                text: root.library.ranking ? qsTr("Finding compatible tracks…")
                        : qsTr("Target E%1    ·    BPM    ·    Camelot    ·    Match").arg(root.desired)
            }
            ListView {
                id: list
                Layout.fillHeight: true; Layout.fillWidth: true
                clip: true; spacing: 2
                model: root.library.recommendations
                onModelChanged: currentIndex = count ? 0 : -1
                onCountChanged: if (count && currentIndex < 0) currentIndex = 0
                delegate: Rectangle {
                    id: row
                    required property int index
                    required property var modelData
                    width: list.width; height: 45; radius: 5
                    color: ListView.isCurrentItem ? "#243b52" : "#15212e"
                    RowLayout {
                        anchors.fill: parent; anchors.margins: 6; spacing: 7
                        Text { text: "E" + row.modelData.energy; color: root.colors[row.modelData.energy]; font.bold: true }
                        ColumnLayout {
                            Layout.fillWidth: true; spacing: 1
                            Text {
                                Layout.fillWidth: true; elide: Text.ElideRight; color: "#eef4fc"
                                text: row.modelData.title; font.bold: true; font.pixelSize: 13
                            }
                            Text {
                                Layout.fillWidth: true; elide: Text.ElideRight; color: "#a3b6c8"
                                text: row.modelData.artist; font.pixelSize: 11
                            }
                        }
                        Text { text: row.modelData.bpm > 0 ? row.modelData.bpm.toFixed(1) : "—"; color: "#c5d6e4" }
                        Text { text: row.modelData.wheel; color: "#c5d6e4"; Layout.preferredWidth: 31 }
                        Text { text: row.modelData.score + "%"; color: "#84e1bd"; font.bold: true }
                    }
                    MouseArea { anchors.fill: parent; onClicked: list.currentIndex = row.index }
                }
                Label {
                    anchors.centerIn: parent; width: parent.width - 20; wrapMode: Text.Wrap
                    horizontalAlignment: Text.AlignHCenter; color: "#bacbdb"
                    visible: !list.count && !root.library.ranking
                    text: root.library.assistantError || qsTr("No suggestions yet. Run TrackSense or assign energy levels in the library.")
                }
            }
            RowLayout {
                Layout.fillWidth: true
                Repeater {
                    model: 2
                    delegate: Button {
                        required property int index
                        Layout.fillWidth: true; Layout.preferredHeight: 35
                        text: qsTr("Load deck %1").arg(index + 1)
                        enabled: list.count > 0 && !debounce.running && !root.library.ranking &&
                                !(index === 0 ? playingA.value : playingB.value)
                        palette.buttonText: index ? "#ffbe83" : "#96ceff"
                        font.bold: true
                        background: Rectangle {
                            radius: 5
                            color: parent.down ? "#304762" : "#172534"
                            border.color: parent.enabled ? (parent.index ? "#966548" : "#40779d") : "#354250"
                        }
                        onClicked: root.load(index + 1)
                    }
                }
            }
        }
    }
}
