import QtQuick
import QtCore as Core
import QtQuick.Controls 2.15
import QtQuick.Layouts
import Mixxx 1.0 as Mixxx
import "../../Theme"
import "../.." as Skin

Item {
    id: root

    component ChartMenu: ComboBox {
        id: menuControl
        Layout.preferredHeight: 34
        enabled: !root.isBusy
        textRole: "name"
        currentIndex: -1
        onActivated: root.openChart()
        background: Rectangle {
            color: menuControl.pressed ? (Theme.workspace.selected ?? "#512da8") : (Theme.workspace.button ?? "#261a40")
            border.color: (Theme.workspace.accent ?? "#9064cf")
            radius: 5
        }
        contentItem: Text {
            text: menuControl.displayText
            color: (Theme.workspace.text ?? "#e1bee7")
            font.bold: true
            font.pixelSize: 12
            verticalAlignment: Text.AlignVCenter
            elide: Text.ElideRight
        }
        indicator: Skin.Triangle {
            x: menuControl.width - width - 8
            anchors.verticalCenter: parent.verticalCenter
            rotation: 90
            color: (Theme.workspace.text ?? "#d1c4e9")
        }
        leftPadding: 10
        rightPadding: 24
        popup: Popup {
            y: menuControl.height + 3
            width: Math.max(menuControl.width, 170)
            implicitHeight: Math.min(320, root.height - 110, chartList.contentHeight + 4)
            padding: 2
            background: Rectangle {
                color: (Theme.workspace.button ?? "#211b33")
                border.color: (Theme.workspace.accent ?? "#9064cf")
                radius: 5
            }
            contentItem: ListView {
                id: chartList
                clip: true
                model: menuControl.delegateModel
                currentIndex: menuControl.highlightedIndex
                ScrollBar.vertical: ScrollBar {}
            }
        }
        delegate: ItemDelegate {
            width: chartList.width
            height: 40
            highlighted: menuControl.highlightedIndex === index
            contentItem: Text {
                text: modelData.name
                color: "#ffffff"
                font.pixelSize: 13
                verticalAlignment: Text.AlignVCenter
            }
            background: Rectangle {
                color: parent.highlighted ? (Theme.workspace.selected ?? "#512da8") : "transparent"
            }
        }
    }

    property string currentGenre: "Top"
    property var tracksModel: []
    property string statusMessage: ""
    property bool isBusy: false
    property bool showSettings: false
    // Keep transfer state independent of the ListView model so finishing a
    // download never resets the scroll position. Numbers are progress (0..1).
    property var downloads: ({})

    function setDownloadState(trackId, state) {
        const next = Object.assign({}, downloads);
        next[trackId] = state;
        downloads = next;
    }

    function requestTrack(track, deck) {
        root.setDownloadState(track.id, 0);
        Mixxx.StreamingManager.downloadAndLoad(
                track.streamUrl, "deezer", track.id, track.title, track.artist, deck, false);
    }

    property string previewId: ""
    property real previewPosition: 0
    property int chartIndex: -1
    readonly property var charts: [
        { name: qsTr("Worldwide"), deezer: "3155776842",
          spotify: "37i9dQZEVXbMDoHDwVN2tF", apple: "top-100-global/pl.d25f5d1181894928af76c85c967f8f31" },
        { name: qsTr("Italy"), deezer: "1116187241",
          spotify: "37i9dQZEVXbIQnj7RRhdSX", apple: "top-100-italy/pl.737e067787df485a8062e2c4927d94db" },
        { name: qsTr("United Kingdom"), deezer: "1111142221",
          spotify: "37i9dQZEVXbLnolsZ8PSNw", apple: "top-100-uk/pl.c2273b7e89b44121b3093f67228918e7" },
        { name: qsTr("USA"), deezer: "1313621735",
          spotify: "37i9dQZEVXbLRQDuF5jeBp", apple: "top-100-usa/pl.606afcbb70264d2eb2b51d8dbcfa6a12" },
        { name: qsTr("Spain"), deezer: "1116190041",
          spotify: "37i9dQZEVXbNFJfN1Vw8d9", apple: "top-100-spain/pl.0d656d7feae64198bc5fb1b02786ed75" },
        { name: qsTr("France"), deezer: "1109890291",
          spotify: "37i9dQZEVXbIPWwFssbupI", apple: "top-100-france/pl.6e8cfd81d51042648fa36c9df5236b8d" },
        { name: qsTr("Germany"), deezer: "1111143121",
          spotify: "37i9dQZEVXbJiZcmkrIHGU", apple: "top-100-germany/pl.c10a2c113db14685a0b09fa5834d8e8b" },
        { name: qsTr("Switzerland"), deezer: "1313617925",
          spotify: "37i9dQZEVXbJiyhoAPEfMK", apple: "top-100-switzerland/pl.bb1f5218a0f04de3877c4f9ccd63d260" },
        { name: qsTr("Austria"), deezer: "1313615765",
          spotify: "37i9dQZEVXbKNHh6NIXu36", apple: "top-100-austria/pl.f34430d010a843128337927bba98048b" },
        { name: qsTr("Belgium"), deezer: "1266968331",
          spotify: "37i9dQZEVXbJNSeeHswcKB", apple: "top-100-belgium/pl.cefe84f7916b4cae8b21b0a78e948380" },
        { name: qsTr("Netherlands"), deezer: "1266971851",
          spotify: "37i9dQZEVXbKCF6dqVpDkS", apple: "top-100-netherlands/pl.26fb1998d54a4b3192be548529a97f8e" },
        { name: qsTr("Portugal"), deezer: "1362519755",
          spotify: "37i9dQZEVXbKyJS56d1pgi", apple: "top-100-portugal/pl.5437c1490ac74e9e9505fc7d1f201655" },
        { name: qsTr("Brazil"), deezer: "1111141961",
          spotify: "37i9dQZEVXbMXbN3EUUhlg", apple: "top-100-brazil/pl.11ac7cc7d09741c5822e8c66e5c7edbb" },
        { name: qsTr("Argentina"), deezer: "1279119721",
          spotify: "37i9dQZEVXbMMy2roB9myp", apple: "top-100-argentina/pl.7ae8594e422f44658e58212d876d9323" },
        { name: qsTr("Mexico"), deezer: "1111142361",
          spotify: "37i9dQZEVXbO3qyFxbkOE1", apple: "top-100-mexico/pl.df3f10ca27b1479087de2cd3f9f6716b" },
        { name: qsTr("Canada"), deezer: "1652248171",
          spotify: "37i9dQZEVXbKj23U1GF4IR", apple: "top-100-canada/pl.79bac9045a2540e0b195e983df8ba569" },
        { name: qsTr("Australia"), deezer: "1313616925",
          spotify: "37i9dQZEVXbJPcfkRz0wJ0", apple: "top-100-australia/pl.18be1cf04dfd4ffb9b6b0453e8fae8f1" },
        { name: qsTr("Japan"), deezer: "1362508955",
          spotify: "37i9dQZEVXbKXQ4mDTEBXq", apple: "top-100-japan/pl.043a2c9876114d95a4659988497567be" }
    ]

    readonly property var providers: [
        { name: "Spotify · Top 50", key: "spotify" },
        { name: "Apple Music · Top 100", key: "apple" },
        { name: "Deezer · Top 100", key: "deezer" }
    ]
    property bool initialLoad: true
    property string pending: ""

    Core.Settings {
        id: preferences
        location: Core.StandardPaths.writableLocation(Core.StandardPaths.AppConfigLocation) + "/deezer-charts.ini"
        category: "DeezerCharts"
        property string provider: "spotify"
        property string country: "1116187241"
    }

    ChartLoader {
        id: chartLoader
        list: tracksList
        onLoaded: tracks => root.showChart(tracks)
        onFailed: {
            root.pending = "";
            root.isBusy = false;
            root.statusMessage = qsTr("Chart unavailable. Retry or select another source.");
        }
        onResolved: (row, track) => {
            if (track.id)
                track.isCached = Mixxx.StreamingManager.isTrackCached("deezer", track.id);
            chartLoader.update(row, track);
        }
    }

    function showChart(tracks) {
        root.pending = "";
        root.isBusy = false;
        root.chartIndex = chartsMenu.currentIndex;
        root.tracksModel = tracks;
        tracksList.positionViewAtBeginning();
        root.statusMessage = providerMenu.currentText + " · " + chartsMenu.currentText;
    }

    function openChart() {
        if (root.isBusy)
            return;
        root.initialLoad = false;
        root.beginRequest("chart");
        root.currentGenre = "";
        searchInput.clear();
        root.statusMessage = "";
        const country = charts[chartsMenu.currentIndex];
        const provider = providers[providerMenu.currentIndex].key;
        preferences.provider = provider;
        preferences.country = country.deezer;
        if (provider === "deezer") {
            pending = "playlist";
            Mixxx.StreamingManager.getDeezerPlaylist(country.deezer);
        } else {
            chartLoader.load(provider === "spotify", country[provider]);
        }
    }

    function loadWhenVisible() {
        if (visible && initialLoad && chartsMenu.currentIndex >= 0 && providerMenu.currentIndex >= 0)
            openChart();
    }

    function stopPreview() {
        if (root.previewId.length > 0) {
            Mixxx.StreamingManager.stopDeezerPreview();
            root.previewId = "";
        }
    }

    function togglePreview(track) {
        if (!track.id || !track.streamUrl)
            return;
        const sameTrack = root.previewId === track.id;
        root.stopPreview();
        if (!sameTrack) {
            root.previewPosition = 0;
            root.previewId = track.id;
            Mixxx.StreamingManager.previewDeezerTrack(track.id, track.streamUrl);
        }
    }

    onVisibleChanged: {
        if (!visible)
            root.stopPreview();
        else
            root.loadWhenVisible();
    }
    function beginRequest(kind) {
        root.stopPreview();
        chartLoader.cancel();
        // Fresh results supply their own cache flags. Keep in-flight requests.
        const active = {};
        for (const id in root.downloads) {
            if (typeof root.downloads[id] === "number")
                active[id] = root.downloads[id];
        }
        root.downloads = active;
        root.tracksModel = [];
        chartLoader.matches = {};
        root.chartIndex = -1;
        root.pending = kind;
        root.isBusy = true;
    }

    Component.onDestruction: root.stopPreview()

    Connections {
        target: Mixxx.MobileLibrary

        function onTrackFileDeleted(fileName) {
            // A second format or a legacy cached copy may still exist.
            const match = /(?:\[deezer_(-?\d+)(?:_[^\]]+)?\]|^deezer_(-?\d+))\.[^.]+$/i.exec(fileName);
            if (match) {
                const id = match[1] || match[2];
                if (typeof root.downloads[id] !== "number")
                    root.setDownloadState(id, Mixxx.StreamingManager.isTrackCached("deezer", id) ? "saved" : "missing");
            }
        }
    }

    Connections {
        target: Mixxx.StreamingManager

        function onDeezerPreviewProgress(position) {
            root.previewPosition = position;
        }

        function onDeezerPlaylistFinished(success, playlistTitle, tracks, errorString) {
            if (root.pending !== "playlist")
                return;
            if (success)
                root.showChart(tracks);
            else {
                root.pending = "";
                root.isBusy = false;
                root.statusMessage = qsTr("❌ Error: %1").arg(errorString);
            }
        }

        function onDeezerPreviewStopped(errorMessage) {
            root.previewId = "";
            root.previewPosition = 0;
            if (errorMessage)
                root.statusMessage = errorMessage;
        }

        function onDeezerSearchFinished(success, tracks, errorString) {
            if (root.pending !== "search")
                return;
            root.pending = "";
            root.isBusy = false;
            if (success) {
                root.tracksModel = tracks;
                tracksList.positionViewAtBeginning();
                root.statusMessage = qsTr("%1 tracks found on Deezer").arg(tracks.length);
            } else {
                root.statusMessage = qsTr("❌ Error: %1").arg(errorString);
            }
        }

        function onDownloadProgress(trackId, progress, bytesReceived, bytesTotal) {
            root.setDownloadState(trackId, progress);
        }

        function onDownloadFinished(trackId, localPath, targetDeck, autoPlay) {
            root.setDownloadState(trackId, "saved");
            root.statusMessage = targetDeck
                    ? qsTr("Track ready and loaded into %1").arg(targetDeck === "[Channel1]" ? qsTr("Deck 1") : qsTr("Deck 2"))
                    : qsTr("Track downloaded");
        }

        function onDownloadImportFailed(path) {
            root.statusMessage = qsTr("Downloaded, but could not add to the library: %1").arg(path);
        }

        function onDownloadFailed(trackId, errorMessage) {
            root.setDownloadState(trackId, "failed");
            root.statusMessage = qsTr("❌ Download error: %1").arg(errorMessage);
        }
    }

    Component.onCompleted: {
        providerMenu.currentIndex = Math.max(0, providers.findIndex(p => p.key === preferences.provider));
        const country = charts.findIndex(c => c.deezer === preferences.country);
        chartsMenu.currentIndex = country < 0 ? 1 : country;
        root.loadWhenVisible();
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: 0

        // ================= TOP HEADER & BRAND =================
        Rectangle {
            Layout.fillWidth: true
            Layout.preferredHeight: 46
            color: (Theme.workspace.panel ?? "#181424")
            border.color: (Theme.workspace.edge ?? "#2a1e44")
            border.width: 1

            RowLayout {
                anchors.fill: parent
                anchors.leftMargin: 10
                anchors.rightMargin: 10
                spacing: 8

                Text {
                    text: qsTr("🎧 DEEZER")
                    font.bold: true
                    font.pixelSize: 13
                    font.letterSpacing: 1
                    color: (Theme.workspace.accent ?? "#b388ff")
                }

                Rectangle {
                    Layout.preferredHeight: 22
                    Layout.preferredWidth: liveText.implicitWidth + 14
                    radius: 11
                    color: (Theme.workspace.selected ?? "#22b388ff")
                    visible: root.width >= 800
                    border.color: (Theme.workspace.accent ?? "#b388ff")
                    border.width: 1

                    Text {
                        id: liveText
                        anchors.centerIn: parent
                        font.pixelSize: 10
                        font.bold: true
                        color: (Theme.workspace.accent ?? "#b388ff")
                        text: qsTr("● Global Catalog & Charts")
                    }
                }

                Item { Layout.fillWidth: true }

                Text {
                    visible: root.statusMessage !== ""
                    text: root.statusMessage
                    font.pixelSize: 11
                    color: (Theme.workspace.text ?? "#b0bec5")
                    elide: Text.ElideRight
                    Layout.maximumWidth: 320
                }

                Skin.Button {
                    Layout.preferredHeight: 32
                    Layout.preferredWidth: 120
                    activeColor: (Theme.workspace.accent ?? "#b388ff")
                    backgroundColor: (Theme.workspace.selected ?? "#311b92")
                    normalColor: "#ffffff"
                    font.bold: true
                    font.pixelSize: 11
                    text: root.isBusy ? qsTr("🔄 Loading...") : qsTr("📈 Top Charts")
                    enabled: !root.isBusy
                    onClicked: root.openChart()
                }

                Skin.Button {
                    id: arlSettingsBtn
                    Layout.preferredHeight: 32
                    Layout.preferredWidth: 90
                    activeColor: (Theme.workspace.accent ?? "#b388ff")
                    backgroundColor: root.showSettings ? (Theme.workspace.selected ?? "#4a148c") : (Theme.workspace.button ?? "#241838")
                    normalColor: root.showSettings ? (Theme.workspace.text ?? "#e1bee7") : (Theme.workspace.accent ?? "#b388ff")
                    font.bold: true
                    font.pixelSize: 11
                    text: root.showSettings ? qsTr("✕ Cerrar") : qsTr("⚙️ ARL")
                    onClicked: root.showSettings = !root.showSettings
                }
            }
        }

        // ================= ARL & DEEMIX SETTINGS DRAWER =================
        Rectangle {
            Layout.fillWidth: true
            Layout.preferredHeight: root.showSettings ? settingsCol.implicitHeight + 16 : 0
            visible: root.showSettings
            clip: true
            color: (Theme.workspace.background ?? "#120e1c")
            border.color: (Theme.workspace.selected ?? "#311b92")
            border.width: root.showSettings ? 1 : 0

            ColumnLayout {
                id: settingsCol
                anchors.fill: parent
                anchors.margins: 10
                spacing: 8

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    Text {
                        text: qsTr("Cookie ARL de Deezer:")
                        font.pixelSize: 11
                        font.bold: true
                        color: (Theme.workspace.accent ?? "#b388ff")
                    }

                    Rectangle {
                        Layout.preferredHeight: 18
                        Layout.preferredWidth: arlBadgeText.implicitWidth + 10
                        radius: 9
                        color: (Mixxx.StreamingManager && Mixxx.StreamingManager.deezerArl.length > 20) ? "#00e67622" : "#ff525222"
                        border.color: (Mixxx.StreamingManager && Mixxx.StreamingManager.deezerArl.length > 20) ? (Theme.workspace.play ?? "#00e676") : "#ff5252"
                        border.width: 1

                        Text {
                            id: arlBadgeText
                            anchors.centerIn: parent
                            font.pixelSize: 9
                            font.bold: true
                            color: (Mixxx.StreamingManager && Mixxx.StreamingManager.deezerArl.length > 20) ? (Theme.workspace.play ?? "#00e676") : "#ff8a80"
                            text: (Mixxx.StreamingManager && Mixxx.StreamingManager.deezerArl.length > 20) ? qsTr("● Configurada") : qsTr("● Sin ARL (usando matching)")
                        }
                    }

                    Item { Layout.fillWidth: true }
                }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    TextField {
                        id: arlInput
                        Layout.fillWidth: true
                        Layout.preferredHeight: 34
                        placeholderText: qsTr("Pega aquí tu cookie ARL (192 caracteres)...")
                        color: "#ffffff"
                        font.pixelSize: 11
                        text: Mixxx.StreamingManager ? Mixxx.StreamingManager.deezerArl : ""
                        background: Rectangle {
                            color: (Theme.workspace.button ?? "#1c142c")
                            border.color: (Theme.workspace.edge ?? "#3d2466")
                            border.width: 1
                            radius: 4
                        }
                    }

                    Skin.Button {
                        Layout.preferredHeight: 34
                        Layout.preferredWidth: 80
                        activeColor: (Theme.workspace.accent ?? "#b388ff")
                        backgroundColor: (Theme.workspace.selected ?? "#4a148c")
                        normalColor: "#ffffff"
                        font.bold: true
                        font.pixelSize: 11
                        text: qsTr("Guardar")
                        onClicked: {
                            if (Mixxx.StreamingManager) {
                                Mixxx.StreamingManager.deezerArl = arlInput.text.trim();
                                root.statusMessage = qsTr("✔ Cookie ARL guardada correctamente");
                            }
                        }
                    }
                }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    Text {
                        text: qsTr("Audio quality:")
                        font.pixelSize: 11
                        font.bold: true
                        color: (Theme.workspace.accent ?? "#b388ff")
                    }

                    Skin.ComboBox {
                        id: deezerQualityCombo
                        Layout.preferredWidth: 210
                        Layout.preferredHeight: 34
                        font.pixelSize: 11
                        model: [qsTr("MP3 320 kbps (default)"), qsTr("FLAC"), qsTr("Automatic")]
                        onActivated: {
                            if (Mixxx.StreamingManager) {
                                Mixxx.StreamingManager.deezerAudioQuality = ["MP3_320", "FLAC", "AUTO"][index];
                            }
                        }
                        Component.onCompleted: {
                            var quality = Mixxx.StreamingManager ? Mixxx.StreamingManager.deezerAudioQuality : "MP3_320";
                            currentIndex = quality === "FLAC" ? 1 : (quality === "AUTO" ? 2 : 0);
                        }
                    }
                    Item { Layout.fillWidth: true }
                }

                Connections {
                    target: Mixxx.StreamingManager
                    function onDeezerAudioQualityChanged() {
                        var quality = Mixxx.StreamingManager.deezerAudioQuality;
                        deezerQualityCombo.currentIndex = quality === "FLAC" ? 1 : (quality === "AUTO" ? 2 : 0);
                    }
                }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    Text {
                        text: qsTr("Servidor Deemix (opcional):")
                        font.pixelSize: 11
                        color: (Theme.workspace.accent ?? "#9575cd")
                    }

                    TextField {
                        id: deemixInput
                        Layout.fillWidth: true
                        Layout.preferredHeight: 30
                        placeholderText: qsTr("http://192.168.0.X:6595 (opcional si usas Deemix relay local)")
                        color: "#ffffff"
                        font.pixelSize: 11
                        text: Mixxx.StreamingManager ? Mixxx.StreamingManager.deemixServerUrl : ""
                        background: Rectangle {
                            color: (Theme.workspace.button ?? "#1c142c")
                            border.color: (Theme.workspace.edge ?? "#3d2466")
                            border.width: 1
                            radius: 4
                        }
                    }

                    Skin.Button {
                        Layout.preferredHeight: 30
                        Layout.preferredWidth: 80
                        activeColor: (Theme.workspace.accent ?? "#b388ff")
                        backgroundColor: (Theme.workspace.selected ?? "#311b92")
                        normalColor: "#ffffff"
                        font.bold: true
                        font.pixelSize: 11
                        text: qsTr("Guardar")
                        onClicked: {
                            if (Mixxx.StreamingManager) {
                                Mixxx.StreamingManager.deemixServerUrl = deemixInput.text.trim();
                                root.statusMessage = qsTr("✔ Servidor Deemix guardado");
                            }
                        }
                    }
                }
            }
        }

        // ================= SEARCH & QUICK GENRES =================
        Rectangle {
            Layout.fillWidth: true
            Layout.preferredHeight: 46
            color: (Theme.workspace.panel ?? "#14111f")
            border.color: (Theme.workspace.edge ?? "#231a38")
            border.width: 1

            RowLayout {
                anchors.fill: parent
                anchors.margins: 5
                spacing: 6

                TextField {
                    id: searchInput
                    Layout.preferredWidth: Math.min(260, root.width * 0.32)
                    Layout.preferredHeight: 34
                    placeholderText: qsTr("Search millions of tracks & artists...")
                    color: "#ffffff"
                    font.pixelSize: 13
                    background: Rectangle {
                        color: (Theme.workspace.button ?? "#211b33")
                        border.color: searchInput.activeFocus ? (Theme.workspace.accent ?? "#b388ff") : (Theme.workspace.edge ?? "#372c54")
                        border.width: 1
                        radius: 4
                    }
                    onAccepted: {
                        if (!root.isBusy && text.trim() !== "") {
                            root.currentGenre = "";
                            root.beginRequest("search");
                            root.statusMessage = qsTr("Searching Deezer...");
                            Mixxx.StreamingManager.searchDeezer(text);
                        }
                    }
                }

                Skin.Button {
                    Layout.preferredHeight: 34
                    Layout.preferredWidth: 80
                    activeColor: (Theme.workspace.text ?? "#d1c4e9")
                    backgroundColor: (Theme.workspace.selected ?? "#512da8")
                    normalColor: "#ffffff"
                    font.bold: true
                    font.pixelSize: 11
                    text: qsTr("Search")
                    enabled: !root.isBusy
                    onClicked: {
                        if (searchInput.text.trim() !== "") {
                            root.currentGenre = "";
                            root.beginRequest("search");
                            root.statusMessage = qsTr("Searching Deezer...");
                            Mixxx.StreamingManager.searchDeezer(searchInput.text);
                        }
                    }
                }

                ChartMenu {
                    id: providerMenu
                    Layout.preferredWidth: Math.min(176, root.width * 0.25)
                    model: root.providers
                }

                ChartMenu {
                    id: chartsMenu
                    Layout.preferredWidth: Math.min(145, root.width * 0.21)
                    model: root.charts
                }

                Flickable {
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    contentWidth: genreRow.width
                    clip: true
                    boundsBehavior: Flickable.StopAtBounds

                    RowLayout {
                        id: genreRow
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 4

                        Repeater {
                            model: ["Dance", "Electronic", "House", "Techno", "Pop", "Rock", "Hip-Hop"]

                            delegate: Rectangle {
                                Layout.preferredHeight: 28
                                Layout.preferredWidth: genreLabel.implicitWidth + 16
                                radius: 14
                                color: root.currentGenre === modelData ? (Theme.workspace.selected ?? "#7c4dff") : (Theme.workspace.button ?? "#211a33")
                                border.color: root.currentGenre === modelData ? (Theme.workspace.accent ?? "#b388ff") : (Theme.workspace.edge ?? "#382959")
                                border.width: 1

                                Text {
                                    id: genreLabel
                                    anchors.centerIn: parent
                                    text: modelData
                                    font.pixelSize: 10
                                    font.bold: true
                                    color: root.currentGenre === modelData ? "#ffffff" : (Theme.workspace.text ?? "#d1c4e9")
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    enabled: !root.isBusy
                                    onClicked: {
                                        root.currentGenre = modelData;
                                        root.beginRequest("search");
                                        root.statusMessage = qsTr("Searching %1 on Deezer...").arg(modelData);
                                        searchInput.text = modelData;
                                        Mixxx.StreamingManager.searchDeezer(modelData);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // ================= TRACKS LIST =================
        Rectangle {
            Layout.fillWidth: true
            Layout.fillHeight: true
            color: (Theme.workspace.background ?? "#0f0d17")

            ListView {
                id: tracksList
                anchors.fill: parent
                clip: true
                spacing: 2
                model: root.tracksModel

                ScrollBar.vertical: ScrollBar {
                    id: dzScroll
                    width: 14
                    policy: ScrollBar.AsNeeded
                    contentItem: Rectangle {
                        implicitWidth: 10
                        implicitHeight: 40
                        radius: 5
                        color: dzScroll.pressed ? (Theme.workspace.accent ?? "#b388ff") : (Theme.workspace.edge ?? "#3d3257")
                    }
                }

                delegate: Rectangle {
                    id: trackDelegate
                    width: tracksList.width
                    height: 58
                    color: index % 2 === 0 ? (Theme.workspace.panel ?? "#151221") : (Theme.workspace.background ?? "#110e1a")
                    border.color: (Theme.workspace.edge ?? "#251d38")
                    border.width: 1

                    readonly property var track: chartLoader.matches[index] || modelData
                    readonly property bool previewActive: !!track.id && root.previewId === track.id
                    readonly property bool previewPlaying: previewActive && root.previewPosition > 0
                    readonly property var transfer: root.downloads[track.id]
                    readonly property bool isDownloading: typeof transfer === "number"
                    readonly property real downloadProg: isDownloading ? Math.max(0, Math.min(1, transfer)) : 0
                    readonly property bool saved: transfer === "saved" || (transfer === undefined && !!track.isCached)
                    readonly property bool failed: transfer === "failed"

                    RowLayout {
                        anchors.fill: parent
                        anchors.leftMargin: 8
                        anchors.rightMargin: 8
                        spacing: 8

                        Text {
                            visible: root.chartIndex >= 0
                            Layout.preferredWidth: 26
                            text: index + 1
                            horizontalAlignment: Text.AlignHCenter
                            font.pixelSize: 12
                            font.bold: true
                            color: (Theme.workspace.accent ?? "#b388ff")
                        }

                        Rectangle {
                            Layout.preferredWidth: 42
                            Layout.preferredHeight: 42
                            radius: 4
                            color: (Theme.workspace.edge ?? "#251d38")
                            clip: true

                            Image {
                                anchors.fill: parent
                                source: track.coverArtUrl ? track.coverArtUrl : ""
                                fillMode: Image.PreserveAspectCrop
                                asynchronous: true
                                visible: status === Image.Ready
                            }

                            TapHandler {
                                enabled: !!trackDelegate.track.streamUrl
                                onTapped: root.togglePreview(trackDelegate.track)
                            }
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2

                            Text {
                                Layout.fillWidth: true
                                text: track.title
                                font.bold: true
                                font.pixelSize: 13
                                color: "#ffffff"
                                elide: Text.ElideRight
                            }

                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 6

                                Text {
                                    text: track.id ? track.artist + (track.album ? (" • " + track.album) : "")
                                            : (track.error ? qsTr("Deezer error") : track.unavailable
                                               ? qsTr("No match on Deezer") : qsTr("Checking Deezer…")) + " · " + track.artist
                                    font.pixelSize: 11
                                    color: (Theme.workspace.accent ?? "#b388ff")
                                    elide: Text.ElideRight
                                    Layout.fillWidth: true
                                }
                            }
                        }

                        Rectangle {
                            visible: trackDelegate.width >= 630 && track.bpm !== undefined && track.bpm > 0
                            Layout.preferredHeight: 18
                            Layout.preferredWidth: bpmText.implicitWidth + 8
                            color: (Theme.workspace.button ?? "#261a40")
                            radius: 3

                            Text {
                                id: bpmText
                                anchors.centerIn: parent
                                text: Math.round(track.bpm) + " BPM"
                                font.pixelSize: 9
                                font.bold: true
                                color: (Theme.workspace.accent ?? "#b388ff")
                            }
                        }

                        Item {
                            Layout.preferredHeight: 44
                            Layout.preferredWidth: 44
                            enabled: !!trackDelegate.track.streamUrl
                            opacity: enabled ? 1 : 0.3
                            Accessible.role: Accessible.Button
                            Accessible.name: trackDelegate.previewActive ? qsTr("Stop preview") : qsTr("Play preview")
                            Accessible.onPressAction: root.togglePreview(trackDelegate.track)
                            Rectangle {
                                anchors.centerIn: parent
                                width: 34
                                height: 34
                                radius: 17
                                color: previewTap.pressed || trackDelegate.previewActive ? (Theme.workspace.selected ?? "#7e37c6") : (Theme.workspace.button ?? "#352052")
                                border.color: (Theme.workspace.accent ?? "#b388ff")
                                Skin.Triangle {
                                    anchors.centerIn: parent
                                    anchors.horizontalCenterOffset: 1
                                    color: "white"
                                    width: 12
                                    height: 14
                                    visible: !trackDelegate.previewActive
                                }
                                Rectangle {
                                    anchors.centerIn: parent
                                    width: 12
                                    height: 12
                                    color: "white"
                                    radius: 1
                                    visible: trackDelegate.previewPlaying
                                }
                                BusyIndicator {
                                    anchors.centerIn: parent
                                    width: 26
                                    height: 26
                                    running: trackDelegate.previewActive && !trackDelegate.previewPlaying
                                    visible: running
                                }
                            }
                            TapHandler {
                                id: previewTap
                                onTapped: root.togglePreview(trackDelegate.track)
                            }
                        }

                        Text {
                            text: {
                                var s = track.duration || 0;
                                var m = Math.floor(s / 60);
                                var sec = Math.floor(s % 60);
                                return m + ":" + (sec < 10 ? "0" : "") + sec;
                            }
                            font.pixelSize: 11
                            color: (Theme.workspace.muted ?? "#90a4ae")
                        }

                        Skin.Button {
                            Layout.preferredHeight: 34
                            Layout.preferredWidth: trackDelegate.width >= 600 ? 80 : 50
                            activeColor: (Theme.workspace.left ?? "#64b5f6")
                            backgroundColor: (Theme.workspace.leftBackground ?? "#1565c0")
                            normalColor: "#ffffff"
                            font.bold: true
                            font.pixelSize: 11
                            arrowLeft: true
                            text: "D1"
                            enabled: !!trackDelegate.track.id && !trackDelegate.isDownloading
                            onClicked: root.requestTrack(trackDelegate.track, "[Channel1]")
                        }

                        Skin.Button {
                            id: downloadButton

                            Layout.preferredWidth: 44
                            Layout.preferredHeight: 34
                            enabled: !!trackDelegate.track.id && !trackDelegate.isDownloading && !trackDelegate.saved
                            backgroundColor: trackDelegate.failed ? "#7f293b" : (Theme.workspace.button ?? "#352052")
                            activeColor: Theme.workspace.accent ?? "#ab74ff"
                            Accessible.name: trackDelegate.saved ? qsTr("Downloaded")
                                    : trackDelegate.isDownloading ? qsTr("Downloading %1%").arg(percent)
                                    : trackDelegate.failed ? qsTr("Retry download") : qsTr("Download")
                            readonly property int percent: Math.floor(trackDelegate.downloadProg * 100)
                            onClicked: root.requestTrack(trackDelegate.track, "")

                            Text {
                                anchors.centerIn: parent
                                visible: trackDelegate.isDownloading
                                text: downloadButton.percent + "%"
                                color: "white"
                                font.pixelSize: 11
                                font.bold: true
                            }

                            // Draw the arrow and tray without relying on Android emoji fonts.
                            Item {
                                anchors.centerIn: parent
                                width: 18
                                height: 18
                                visible: downloadButton.enabled
                                Rectangle { x: 8; width: 2; height: 12; color: "white" }
                                Rectangle { x: 3; y: 8; width: 8; height: 2; rotation: 45; color: "white" }
                                Rectangle { x: 7; y: 8; width: 8; height: 2; rotation: -45; color: "white" }
                                Rectangle { y: 16; width: 18; height: 2; color: "white" }
                            }

                            Rectangle {
                                visible: trackDelegate.saved
                                anchors.centerIn: parent
                                width: 18
                                height: 18
                                color: (Theme.workspace.play ?? "#00e676")
                                radius: 2
                                Rectangle {
                                    x: 4; width: 10; height: 7
                                    color: trackDelegate.color
                                    Rectangle { x: 6; y: 1; width: 2; height: 5; color: (Theme.workspace.play ?? "#00e676") }
                                }
                                Rectangle {
                                    x: 3; y: 10; width: 12; height: 7
                                    color: trackDelegate.color
                                    radius: 1
                                }
                            }
                        }

                        Skin.Button {
                            Layout.preferredHeight: 34
                            Layout.preferredWidth: trackDelegate.width >= 600 ? 80 : 50
                            activeColor: (Theme.workspace.right ?? "#ffb74d")
                            backgroundColor: (Theme.workspace.rightBackground ?? "#e65100")
                            normalColor: "#ffffff"
                            font.bold: true
                            font.pixelSize: 11
                            arrowRight: true
                            text: "D2"
                            enabled: !!trackDelegate.track.id && !trackDelegate.isDownloading
                            onClicked: root.requestTrack(trackDelegate.track, "[Channel2]")
                        }
                    }

                    Rectangle {
                        anchors.bottom: parent.bottom
                        anchors.bottomMargin: trackDelegate.isDownloading ? 4 : 0
                        anchors.left: parent.left
                        height: 3
                        visible: trackDelegate.previewPlaying
                        width: parent.width * root.previewPosition
                        color: (Theme.workspace.accent ?? "#ab74ff")
                    }

                    Rectangle {
                        anchors.bottom: parent.bottom
                        anchors.left: parent.left
                        height: 3
                        visible: trackDelegate.isDownloading
                        width: parent.width * Math.max(0.05, trackDelegate.downloadProg)
                        color: (Theme.workspace.accent ?? "#b388ff")
                    }
                }

                Rectangle {
                    anchors.centerIn: parent
                    width: parent.width * 0.7
                    height: 120
                    color: "transparent"
                    visible: tracksList.count === 0 && !root.isBusy

                    ColumnLayout {
                        anchors.centerIn: parent
                        spacing: 8

                        Text {
                            Layout.alignment: Qt.AlignHCenter
                            text: "🎧"
                            font.pixelSize: 32
                        }

                        Text {
                            Layout.alignment: Qt.AlignHCenter
                            text: qsTr("No Deezer tracks loaded yet")
                            color: "#ffffff"
                            font.bold: true
                            font.pixelSize: 14
                        }

                        Text {
                            Layout.alignment: Qt.AlignHCenter
                            text: qsTr("Search for tracks or browse top charts above")
                            color: (Theme.workspace.muted ?? "#78909c")
                            font.pixelSize: 12
                        }
                    }
                }
            }

            Rectangle {
                anchors.fill: parent
                color: "#aa000000"
                visible: root.isBusy

                ColumnLayout {
                    anchors.centerIn: parent
                    spacing: 12

                    BusyIndicator {
                        Layout.alignment: Qt.AlignHCenter
                        running: root.visible && root.isBusy
                    }

                    Text {
                        Layout.alignment: Qt.AlignHCenter
                        text: qsTr("Connecting to Deezer...")
                        color: (Theme.workspace.accent ?? "#b388ff")
                        font.bold: true
                        font.pixelSize: 13
                    }
                }
            }
        }
    }
}

