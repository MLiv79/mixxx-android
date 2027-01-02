.pragma library

// Texts shared by the stem separation screens (Android)

// The error codes of StemsWorker
function errorText(code) {
    if (code && code.startsWith("ram:")) {
        const parts = code.split(":");
        return qsTr("Available RAM: %1 MiB. Required: %2 MiB.").arg(parts[1]).arg(parts[2]);
    }
    if (code === "ram-unknown")
        return qsTr("Cannot measure available RAM. Separation stopped.");
    if (code === "processing")
        return qsTr("Separation failed. See mixxx.log for details.");
    switch (code) {
    case "":
        return "";
    case "canceled":
        return qsTr("Canceled");
    case "model":
        return qsTr("The model is missing or damaged: download it again in Settings → Stems");
    case "not-found":
        return qsTr("The file can't be found");
    case "decode":
        return qsTr("The audio of the file can't be read");
    case "too-long":
        return qsTr("Too long: up to 20 minutes per track");
    case "write":
        return qsTr("The stem file can't be saved");
    case "memory":
        return qsTr("Not enough memory: close other apps or use Spleeter");
    case "runtime":
        return qsTr("The AI engine can't be loaded on this device");
    default:
        return code;
    }
}

function duration(seconds) {
    if (seconds < 90) {
        return qsTr("%1 s").arg(Math.max(1, Math.round(seconds)));
    }
    return qsTr("%1 min").arg(Math.round(seconds / 60));
}

// Time to separate a 5 minute track at a measured speed (seconds of audio
// per second)
function trackTime(speed) {
    return duration(300 / speed);
}

function jobFor(stems, track) {
    if (!track || !String(track).length)
        return null;
    const path = stems.jobLocation(track);
    return stems.jobs.find(job => job.location === path) || null;
}

function jobStatus(stems, job) {
    if (!job)
        return "";
    if (job.state === "failed")
        return errorText(job.error);
    if (job.state === "done")
        return qsTranslate("StemsQueue", "Ready: reload the track to use its stems");
    const prefix = modelLabel(job.model) + " · ";
    switch (stems.hold) {
    case "paused":
        return prefix + qsTranslate("StemsQueue", "Paused");
    case "playing":
        return prefix + qsTranslate("StemsQueue", "Waiting until the decks stop playing");
    case "charging":
        return prefix + qsTranslate("StemsQueue", "Waiting for the charger");
    }
    if (job.state === "queued")
        return prefix + qsTranslate("StemsQueue", "Queued");
    const percent = Math.round(stems.progress * 100);
    switch (stems.stage) {
    case "decoding":
        return prefix + qsTranslate("StemsQueue", "Reading the audio") + (percent ? " " + percent + "%" : "…");
    case "loading":
        return prefix + qsTranslate("StemsQueue", "Loading the model") + "…";
    case "saving":
        return prefix + qsTranslate("StemsQueue", "Saving") + "…";
    default:
        return prefix + qsTranslate("StemsQueue", "Separating") + " " + percent + "%";
    }
}

function modelLabel(model) {
    if (model === "demucscpp")
        return "Demucs.cpp";
    return model === "htdemucs" ? "HTDemucs" : "Spleeter + Wiener";
}
