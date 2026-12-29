import QtQuick
import QtQuick.Controls 2.15
import QtQuick.Layouts
import Mixxx 1.0 as Mixxx
import "../../Theme"
import "../.." as Skin

Item {
    id: root

    property string targetDeck: "[Channel1]"
    // 0: SoundCloud, 1: Deezer, 2: Beatport, 3: Spotify/Apple, 4: Subsonic, 5: Audius, 6: Custom URL
    property int activePlatform: 1
    // Keep all platform implementations and background matching intact, while showing only Deezer in the UI
    property bool showAllPlatforms: false

    ColumnLayout {
        anchors.fill: parent
        spacing: 0

        // ================= MULTI-PLATFORM SELECTOR BAR =================
        Rectangle {
            Layout.fillWidth: true
            Layout.preferredHeight: root.showAllPlatforms ? 48 : 0
            visible: root.showAllPlatforms
            color: (Theme.workspace.panel ?? "#12151c")
            border.color: (Theme.workspace.edge ?? "#222734")
            border.width: root.showAllPlatforms ? 1 : 0
            clip: true

            RowLayout {
                anchors.fill: parent
                anchors.leftMargin: 6
                anchors.rightMargin: 8
                spacing: 8

                // Horizontal scrollable platforms tabs
                Flickable {
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    contentWidth: tabsRow.width
                    clip: true
                    boundsBehavior: Flickable.StopAtBounds

                    RowLayout {
                        id: tabsRow
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 6

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 145
                            activeColor: (Theme.workspace.accent ?? "#ff5500")
                            backgroundColor: root.activePlatform === 0 ? (Theme.workspace.selected ?? "#4a1c0d") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 0 ? (Theme.workspace.accent ?? "#ff7733") : (Theme.workspace.muted ?? "#ffab91")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("☁️ SOUNDCLOUD")
                            onClicked: root.activePlatform = 0
                        }

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 125
                            activeColor: (Theme.workspace.accent ?? "#b388ff")
                            backgroundColor: root.activePlatform === 1 ? (Theme.workspace.selected ?? "#311b92") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 1 ? (Theme.workspace.accent ?? "#b388ff") : (Theme.workspace.muted ?? "#d1c4e9")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("🎧 DEEZER")
                            onClicked: root.activePlatform = 1
                        }

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 135
                            activeColor: (Theme.workspace.accent ?? "#00ff88")
                            backgroundColor: root.activePlatform === 2 ? (Theme.workspace.selected ?? "#004d40") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 2 ? (Theme.workspace.accent ?? "#00ff88") : (Theme.workspace.muted ?? "#a7ffeb")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("⚡ BEATPORT")
                            onClicked: root.activePlatform = 2
                        }

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 165
                            activeColor: (Theme.workspace.accent ?? "#1db954")
                            backgroundColor: root.activePlatform === 3 ? (Theme.workspace.selected ?? "#0f381c") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 3 ? (Theme.workspace.accent ?? "#1db954") : (Theme.workspace.muted ?? "#a5d6a7")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("🟢 SPOTIFY / APPLE")
                            onClicked: root.activePlatform = 3
                        }

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 175
                            activeColor: (Theme.workspace.accent ?? "#00e5ff")
                            backgroundColor: root.activePlatform === 4 ? (Theme.workspace.selected ?? "#00363a") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 4 ? (Theme.workspace.accent ?? "#00e5ff") : (Theme.workspace.muted ?? "#80d8ff")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("🏠 NAVIDROME / SUBSONIC")
                            onClicked: root.activePlatform = 4
                        }

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 120
                            activeColor: (Theme.workspace.accent ?? "#ea80fc")
                            backgroundColor: root.activePlatform === 5 ? (Theme.workspace.selected ?? "#4a148c") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 5 ? (Theme.workspace.accent ?? "#ea80fc") : (Theme.workspace.muted ?? "#e1bee7")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("🔥 AUDIUS")
                            onClicked: root.activePlatform = 5
                        }

                        Skin.Button {
                            Layout.preferredHeight: 36
                            Layout.preferredWidth: 140
                            activeColor: (Theme.workspace.accent ?? "#ffb300")
                            backgroundColor: root.activePlatform === 6 ? (Theme.workspace.selected ?? "#4a3b00") : (Theme.workspace.button ?? "#1a212d")
                            normalColor: root.activePlatform === 6 ? (Theme.workspace.accent ?? "#ffb300") : (Theme.workspace.muted ?? "#ffe082")
                            font.bold: true
                            font.pixelSize: 11
                            text: qsTr("🔗 DIRECT URL")
                            onClicked: root.activePlatform = 6
                        }
                    }
                }

                // Quick Deck Destination Indicator
                Rectangle {
                    Layout.preferredHeight: 34
                    Layout.preferredWidth: 105
                    radius: 4
                    color: root.targetDeck === "[Channel1]" ? (Theme.workspace.leftBackground ?? "#0d47a1") : (Theme.workspace.rightBackground ?? "#bf360c")
                    border.color: root.targetDeck === "[Channel1]" ? (Theme.workspace.left ?? "#00b0ff") : (Theme.workspace.right ?? "#ff6d00")
                    border.width: 1

                    RowLayout {
                        anchors.fill: parent
                        anchors.margins: 4
                        spacing: 4

                        Text {
                            text: qsTr("Target:")
                            color: (Theme.workspace.text ?? "#b0bec5")
                            font.pixelSize: 10
                        }

                        Text {
                            text: root.targetDeck === "[Channel1]" ? "DECK 1" : "DECK 2"
                            color: "#ffffff"
                            font.bold: true
                            font.pixelSize: 11
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        onClicked: {
                            root.targetDeck = (root.targetDeck === "[Channel1]") ? "[Channel2]" : "[Channel1]";
                        }
                    }
                }
            }
        }

        // ================= PLATFORM VIEWS CONTAINER =================
        Item {
            Layout.fillWidth: true
            Layout.fillHeight: true

            SoundCloudView {
                anchors.fill: parent
                visible: root.showAllPlatforms && root.activePlatform === 0
            }

            DeezerView {
                anchors.fill: parent
                visible: root.activePlatform === 1
            }

            BeatportView {
                anchors.fill: parent
                visible: root.showAllPlatforms && root.activePlatform === 2
            }

            PlaylistImportView {
                anchors.fill: parent
                visible: root.showAllPlatforms && root.activePlatform === 3
            }

            SubsonicView {
                anchors.fill: parent
                visible: root.showAllPlatforms && root.activePlatform === 4
            }

            OnlineStreamView {
                anchors.fill: parent
                visible: root.showAllPlatforms && root.activePlatform === 5
            }

            CustomUrlView {
                anchors.fill: parent
                targetDeck: root.targetDeck
                visible: root.showAllPlatforms && root.activePlatform === 6
            }
        }
    }
}
