import ".." as Skin
import Mixxx 1.0 as Mixxx
import QtQuick 2.12
import QtQuick.Controls 2.12
import QtQuick.Layouts
import QtQuick.Shapes
import "../Theme"

ColumnLayout {
    id: root

    required property var currentTrack
    required property string group
    property bool minimized: false

    RowLayout {
        Layout.fillWidth: true
        height: 28

        Skin.ControlButton {
            id: pitchDownButton

            activeColor: Theme.deckActiveColor
            group: root.group
            implicitHeight: 28
            implicitWidth: 24
            key: "pitch_down"

            contentItem: Item {
                anchors.fill: parent

                Shape {
                    anchors.centerIn: parent
                    antialiasing: true
                    height: 10
                    width: 12

                    ShapePath {
                        fillColor: '#626262'
                        startX: 0
                        startY: 5
                        strokeColor: 'transparent'

                        PathLine {
                            x: 12
                            y: 0
                        }
                        PathLine {
                            x: 12
                            y: 10
                        }
                        PathLine {
                            x: 0
                            y: 5
                        }
                    }
                }
            }
        }
        Skin.KeyShiftLabel {
            Layout.fillWidth: true
            Layout.preferredHeight: 28
            group: root.group
            color: enabled ? Theme.white : Theme.midGray3
            font.pixelSize: 10
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
        }
        Skin.ControlButton {
            id: pitchUpButton

            activeColor: Theme.deckActiveColor
            group: root.group
            implicitHeight: 28
            implicitWidth: 24
            key: "pitch_up"

            contentItem: Item {
                anchors.fill: parent

                Shape {
                    anchors.centerIn: parent
                    antialiasing: true
                    height: 10
                    width: 12

                    ShapePath {
                        capStyle: ShapePath.RoundCap
                        fillColor: '#626262'
                        fillRule: ShapePath.WindingFill
                        startX: 0
                        startY: 0
                        strokeColor: 'transparent'

                        PathLine {
                            x: 12
                            y: 5
                        }
                        PathLine {
                            x: 0
                            y: 10
                        }
                        PathLine {
                            x: 0
                            y: 0
                        }
                    }
                }
            }
        }
    }
    Skin.ControlFader {
        id: rateSlider

        Layout.fillHeight: true
        Layout.fillWidth: true
        bar.color: Theme.bpmSliderBarColor
        bar.margin: 0
        bar.start: 0.5
        bg: Theme.imgBpmSliderBackground
        group: root.group
        key: "rate"
        visible: !root.minimized

        Skin.FadeBehavior on visible {
            fadeTarget: rateSlider
        }
    }
    Skin.SyncButton {
        id: syncButton

        Layout.alignment: Qt.AlignHCenter
        Layout.fillWidth: true
        group: root.group
        height: 22
    }
    // Manual beatmatching: hold to bend the tempo (also works while sync is
    // locked, the offset is kept), and quantize, which snaps play/cue/hotcues
    // to the beat grid when enabled.
    RowLayout {
        Layout.fillWidth: true
        spacing: 2

        Skin.ControlButton {
            Layout.fillWidth: true
            activeColor: Theme.deckActiveColor
            group: root.group
            implicitHeight: 28
            arrowLeft: true
            key: "rate_temp_down"
        }
        Skin.ControlButton {
            Layout.fillWidth: true
            activeColor: Theme.deckActiveColor
            group: root.group
            implicitHeight: 28
            key: "quantize"
            text: "Q"
            toggleable: true
        }
        Skin.ControlButton {
            Layout.fillWidth: true
            activeColor: Theme.deckActiveColor
            group: root.group
            implicitHeight: 28
            arrowRight: true
            key: "rate_temp_up"
        }
    }
    Skin.RangeButton {
        id: rangeButton

        Layout.alignment: Qt.AlignHCenter
        Layout.fillWidth: true
        group: root.group
        height: 22
    }
}
