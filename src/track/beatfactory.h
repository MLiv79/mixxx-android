#pragma once

#include <QHash>
#include <functional>

#include "audio/frame.h"
#include "audio/types.h"
#include "track/beats.h"
#include "track/bpm.h"

class Track;

class BeatFactory {
  public:
    using GridEstimator = std::function<void(mixxx::audio::FramePos*, mixxx::Bpm*)>;
    static QString getPreferredVersion(bool fixedTempo);

    static QString getPreferredSubVersion(
            const QHash<QString, QString>& extraVersionInfo);

    static mixxx::BeatsPointer makePreferredBeats(
            const QVector<mixxx::audio::FramePos>& beats,
            const QHash<QString, QString>& extraVersionInfo,
            bool fixedTempo,
            mixxx::audio::SampleRate sampleRate,
            const GridEstimator& estimateGrid = {});
};
