import QtQuick

// The parent jog owns both gesture zones, including cancellation and release.
Item {
    id: display

    required property color accent
    required property string bpm
    required property string pitch
    required property string timeText
    required property string status
    required property real position

    Text {
        anchors.horizontalCenter: parent.horizontalCenter
        y: 3
        visible: display.height >= 100
        text: display.status
        color: display.accent
        font.bold: true
        font.pixelSize: 10
    }

    Text {
        width: parent.width - 6
        anchors.horizontalCenter: parent.horizontalCenter
        y: display.height >= 100 ? 14 : 2
        height: parent.height * 0.44 - y
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        fontSizeMode: Text.Fit
        font.pixelSize: 44
        font.bold: true
        color: "#eeeeee"
        text: display.bpm
    }

    Row {
        x: 4
        y: parent.height * 0.44
        width: parent.width - 8
        height: parent.height * 0.22
        Repeater {
            model: [display.pitch, display.timeText]
            Text {
                required property int index
                required property string modelData
                width: parent.width / 2
                height: parent.height
                fontSizeMode: Text.Fit
                minimumPixelSize: 7
                font.pixelSize: 16
                font.bold: true
                color: index === 0 ? display.accent : "#dddddd"
                horizontalAlignment: Text.AlignHCenter
                verticalAlignment: Text.AlignVCenter
                text: modelData
            }
        }
    }

    Item {
        x: 8
        width: parent.width - 16
        y: parent.height * 0.68
        height: parent.height * 0.32 - 4
        Rectangle {
            width: parent.width
            height: 1
            color: "#343434"
        }
        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width
            height: 5
            color: Qt.darker(display.accent, 1.6)
        }
        Repeater {
            model: display.width < 160 ? 21 : 41
            Rectangle {
                required property int index
                x: index * (parent.width - 1) / (display.width < 160 ? 20 : 40)
                anchors.verticalCenter: parent.verticalCenter
                width: 1
                height: parent.height * (index % 5 === 0 ? 0.7 : 0.38)
                color: display.accent
            }
        }
        Rectangle {
            x: Math.max(0, Math.min(1, display.position)) * (parent.width - width)
            y: 2
            width: 3
            height: parent.height - 4
            color: "white"
        }
    }
}
