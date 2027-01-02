"""Reject Android packages missing runtime resources before upload."""
import sys
from zipfile import ZipFile

REQUIRED = (
    "schema.xml",
    "qml/main.qml",
    "qml/MainWindow.qml",
    "qml/Skins/LABARUM/LabarumDeckCard.qml",
    "qml/Skins/ONYX/MainWindow.qml",
    "controllers/Hercules-DJControl-Inpulse-500-script.js",
    "controllers/Hercules_DJControl_Inpulse_500.midi.xml",
    "translations/mixxx-android_it.qm",
)


def check_assets(apk):
    files = {f.filename for f in apk.infolist() if f.file_size}
    missing = ["assets/" + name for name in REQUIRED if "assets/" + name not in files]
    if missing:
        raise SystemExit("Missing or empty APK resources: " + ", ".join(missing))


if __name__ == "__main__":
    with ZipFile(sys.argv[1]) as package:
        check_assets(package)
