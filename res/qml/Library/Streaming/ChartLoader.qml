import QtQuick

Item {
    id: loader

    required property ListView list
    property var matches: ({})
    property var request: null
    property var callback: null
    property bool resolving: false

    signal loaded(var tracks)
    signal failed()
    signal resolved(int row, var track)

    function cancel() {
        timeout.stop();
        delay.stop();
        resolving = false;
        const previous = request;
        request = null;
        callback = null;
        if (previous && previous.readyState !== XMLHttpRequest.DONE)
            previous.abort();
    }

    Component.onDestruction: cancel()

    function finish(body) {
        const done = callback;
        cancel();
        done(body);
    }

    Timer {
        id: timeout
        interval: 15000
        onTriggered: loader.finish("")
    }

    function fetchText(url, done) {
        const xhr = new XMLHttpRequest();
        request = xhr;
        callback = done;
        xhr.onreadystatechange = function() {
            if (loader.request === xhr && xhr.readyState === XMLHttpRequest.DONE)
                loader.finish(xhr.status === 200 ? xhr.responseText : "");
        };
        xhr.open("GET", url);
        timeout.start();
        xhr.send();
    }

    function parseChart(html, spotify) {
        const marker = spotify ? 'id="__NEXT_DATA__"' : 'id="serialized-server-data"';
        const start = html.indexOf(marker);
        const end = html.indexOf("</script>", start);
        if (start < 0 || end < 0)
            return [];
        const data = JSON.parse(html.slice(html.indexOf(">", start) + 1, end));
        const items = spotify ? data.props.pageProps.state.data.entity.trackList
                : data.data[0].data.sections.find(s => String(s.id).startsWith("track-list - ")).items;
        return items.slice(0, spotify ? 50 : 100).map(item => {
            const artists = spotify ? String(item.subtitle || "").split(/,\s+/)
                                    : (item.subtitleLinks || []).map(a => a.title);
            return {
                title: item.title,
                artist: artists.join(", "),
                primary: artists[0] || "",
                duration: Math.round(item.duration / 1000),
                id: "",
                isCached: false
            };
        });
    }

    function load(spotify, playlist) {
        cancel();
        matches = {};
        const base = spotify ? "https://open.spotify.com/embed/playlist/"
                             : "https://music.apple.com/us/playlist/";
        fetchText(base + playlist, body => {
            let rows = [];
            try {
                rows = parseChart(body, spotify);
            } catch (error) {
                console.warn("Chart metadata", error);
            }
            if (!rows.length) {
                failed();
                return;
            }
            delay.interval = 300;
            loaded(rows);
            resolving = true;
            delay.start();
        });
    }

    function cleanTitle(title) {
        return title.replace(/[\[(](?:feat\.?|ft\.?|with)\s+[^\])]*[\])]/ig, "")
                    .replace(/\s+feat\.?\s+.*$/i, "").trim();
    }

    function normalized(text) {
        return text.toLowerCase().replace(/[\s.,'’"!?()\-:]/g, "");
    }

    function findMatch(row, results) {
        const artist = normalized(row.primary);
        const title = normalized(cleanTitle(row.title));
        if (!artist || !title)
            return null;
        return results.find(hit => hit.id && hit.artist && hit.title
                && normalized(hit.artist.name) === artist
                && normalized(cleanTitle(hit.title)) === title
                && Math.abs(hit.duration - row.duration) <= 5);
    }

    Timer {
        id: delay
        interval: 300
        onTriggered: loader.resolveVisible()
    }

    Connections {
        target: loader.list
        function onContentYChanged() { loader.schedule() }
        function onHeightChanged() { loader.schedule() }
    }

    onVisibleChanged: schedule()

    function schedule() {
        if (resolving && !request && !delay.running)
            delay.start();
    }

    function resolveVisible() {
        if (!visible || !resolving || request)
            return;
        for (let i = 0; i < list.count; ++i) {
            const item = list.itemAtIndex(i);
            if (!item || matches[i] || item.y + item.height <= list.contentY
                    || item.y >= list.contentY + list.height)
                continue;
            const row = list.model[i];
            if (!row.primary || !row.title) {
                resolved(i, Object.assign({}, row, { unavailable: true }));
                continue;
            }
            const query = 'artist:"' + row.primary.replace(/"/g, "") + '" track:"'
                        + cleanTitle(row.title).replace(/"/g, "") + '"';
            fetchText("https://api.deezer.com/search?limit=10&q=" + encodeURIComponent(query), body => {
                let match = null;
                let error = false;
                try {
                    match = findMatch(row, JSON.parse(body).data);
                } catch (e) {
                    error = true;
                }
                resolved(i, Object.assign({}, row, match ? {
                    id: String(match.id),
                    streamUrl: match.preview || "",
                    coverArtUrl: match.album ? match.album.cover_medium : ""
                } : { unavailable: true, error: error }));
                resolving = true;
                delay.interval = error ? 2000 : 300;
                delay.start();
            });
            return;
        }
    }

    function update(row, track) {
        const next = Object.assign({}, matches);
        next[row] = track;
        matches = next;
    }
}
