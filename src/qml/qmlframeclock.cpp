#include "qml/qmlframeclock.h"

#include <QCoreApplication>
#include <QDebug>
#include <QElapsedTimer>
#include <QPointer>
#include <QQuickWindow>
#include <QTimer>
#include <algorithm>
#include <atomic>
#include <cmath>
#include <memory>
#include <utility>
#include <vector>

namespace mixxx {
namespace qml {
namespace frameclock {

namespace {

// A 60 Hz display at 60 frames per second until a waveform tells better
std::atomic<qint64> s_periodMicros{16667};
std::atomic<qint64> s_intervalMicros{16667};
// The time of the last frame shown, in microseconds of epoch()
std::atomic<qint64> s_lastFrameMicros{0};
// The time of the last frame shown with a waveform drawn in it, 0 if none
std::atomic<qint64> s_lastTickMicros{0};
// GUI thread only. A shared batch can requeue controls before the next swap.
qint64 s_lastFlushMicros = 0;
qint64 s_totalFlushes = 0;
qint64 s_dueMicros = 0;
qint64 s_maxTimerLag = 0;

// Adapting to the device, see frameShown()
std::atomic<bool> s_everySecondRefresh{false};
std::atomic<qint64> s_everySecondRefreshSinceMicros{0};
// Frames looked at, and those that took longer than a refresh. Render
// thread only.
int s_frames = 0;
int s_lateFrames = 0;
constexpr int kFramesJudged = 90;
std::atomic<Pacing> s_pacing{Pacing::Original};
std::atomic<int> s_requestedRate{0};
std::atomic<unsigned> s_generation{0};
std::atomic<qint64> s_totalTicks{0};
std::atomic<qint64> s_maxGap{0};
std::atomic<quint64> s_slowestFrame{0};
thread_local bool s_collectDeckTimes = false;
thread_local qint64 s_deckMicros[2]{};
unsigned s_seenGeneration = 0;
// Every refresh is tried again after this long, three times longer after
// each try that was late again
constexpr qint64 kFirstRetryMicros = 10'000'000;
constexpr qint64 kLastRetryMicros = 300'000'000;
std::atomic<qint64> s_retryMicros{kFirstRetryMicros};

const QElapsedTimer& epoch() {
    static const QElapsedTimer s_epoch = []() {
        QElapsedTimer timer;
        timer.start();
        return timer;
    }();
    return s_epoch;
}

qint64 nowMicros() {
    return epoch().nsecsElapsed() / 1000;
}

} // namespace

void setDisplay(std::chrono::microseconds refreshPeriod, int frameRate, Pacing pacing) {
    const qint64 period = std::max<qint64>(1000, refreshPeriod.count());
    // AUTO and Fixed follow native refresh at 60+; only RC2 adapts.
    const bool changed = pacing != s_pacing.load() || frameRate != s_requestedRate.load() ||
            period != s_periodMicros.load();
    if (changed) {
        s_requestedRate = frameRate;
        s_periodMicros = period;
        s_pacing = pacing;
        s_everySecondRefresh = false;
        ++s_generation;
    }
    const double wanted = frameRate >= 60
            ? (pacing == Pacing::Original && s_everySecondRefresh.load() ? 2.0 * period : 0.0)
            : 1'000'000.0 / std::max(1, frameRate);
    const qint64 periods = std::max<qint64>(1,
            static_cast<qint64>(std::ceil(wanted / static_cast<double>(period) - 0.01)));
    s_intervalMicros = periods * period;
}

std::chrono::microseconds frameInterval() {
    return std::chrono::microseconds(s_intervalMicros.load());
}

std::chrono::microseconds refreshPeriod() {
    return std::chrono::microseconds(s_periodMicros.load());
}

void frameShown() {
    const qint64 now = nowMicros();
    const qint64 period = s_periodMicros.load();
    const qint64 interval = now - s_lastFrameMicros.exchange(now);
    const auto generation = s_generation.load();
    if (generation != s_seenGeneration) {
        s_seenGeneration = generation;
        s_frames = s_lateFrames = 0;
        s_retryMicros = kFirstRetryMicros;
        s_everySecondRefreshSinceMicros = 0;
        s_everySecondRefresh = false;
    }
    if (s_pacing.load() != Pacing::Original) {
        return;
    }
    if (interval < period / 2) {
        // Told by the other waveform already
        return;
    }
    if (s_everySecondRefresh.load()) {
        if (now - s_everySecondRefreshSinceMicros.load() > s_retryMicros.load()) {
            s_everySecondRefresh = false;
            s_frames = 0;
            s_lateFrames = 0;
        }
        return;
    }
    // Pauses (nothing moving) are not late frames
    if (interval > 4 * period) {
        return;
    }
    ++s_frames;
    if (interval > period * 3 / 2) {
        ++s_lateFrames;
    }
    if (s_frames >= kFramesJudged) {
        if (s_lateFrames * 5 > s_frames) {
            const bool retried = s_everySecondRefreshSinceMicros.load() > 0;
            s_everySecondRefresh = true;
            s_everySecondRefreshSinceMicros = now;
            if (retried) {
                s_retryMicros = std::min(kLastRetryMicros, s_retryMicros.load() * 3);
            }
            qInfo() << "Waveforms on every second refresh:" << s_lateFrames << "of"
                    << s_frames << "frames were late; trying every refresh again in"
                    << s_retryMicros.load() / 1'000'000 << "s";
        }
        s_frames = 0;
        s_lateFrames = 0;
    }
}

void tickShown() {
    const qint64 now = nowMicros();
    const qint64 previous = s_lastTickMicros.load();
    const qint64 gap = now - previous;
    s_lastTickMicros = now;
    ++s_totalTicks;
    if (previous && gap < 250000) {
        auto peak = s_maxGap.load();
        while (peak < gap && !s_maxGap.compare_exchange_weak(peak, gap)) {
        }
    }
}

qint64 beginDeckSync() {
    return s_collectDeckTimes ? nowMicros() : 0;
}

void endDeckSync(const QString& group, qint64 start) {
    const auto elapsed = nowMicros() - start;
    if (group == QStringLiteral("[Channel1]")) {
        s_deckMicros[0] += elapsed;
    } else if (group == QStringLiteral("[Channel2]")) {
        s_deckMicros[1] += elapsed;
    }
}

void observeFramePhases(QQuickWindow* window, QObject* context) {
    s_slowestFrame = 0;
    // Measure on the render thread, once per window rather than once per deck.
    // The first interval includes GUI work and waiting for the next frame.
    struct Phases {
        qint64 end = 0;
        qint64 sync = 0;
        qint64 synced = 0;
        qint64 rendered = 0;
    };
    auto phases = std::make_shared<Phases>();
    QObject::connect(window, &QQuickWindow::beforeSynchronizing, context, [phases] {
        s_deckMicros[0] = s_deckMicros[1] = 0;
        s_collectDeckTimes = true;
        phases->sync = nowMicros();
    }, Qt::DirectConnection);
    QObject::connect(window, &QQuickWindow::afterSynchronizing, context,
            [phases] {
                phases->synced = nowMicros();
                s_collectDeckTimes = false;
            }, Qt::DirectConnection);
    QObject::connect(window, &QQuickWindow::afterRendering, context,
            [phases] { phases->rendered = nowMicros(); }, Qt::DirectConnection);
    QObject::connect(window, &QQuickWindow::afterFrameEnd, context, [phases] {
        const auto now = nowMicros();
        const auto previous = std::exchange(phases->end, now);
        const auto gap = now - previous;
        if (!previous || gap >= 250000 || phases->sync < previous ||
                phases->synced < phases->sync || phases->rendered < phases->synced) {
            return;
        }
        // Rank by duration in 4 us units. Six bytes hold the two deck
        // contributions to sync and the four phases of that same frame (ms).
        auto sample = static_cast<quint64>(gap / 4) << 48;
        const auto ms = [](qint64 us) { return static_cast<quint64>((us + 500) / 1000); };
        sample |= ms(s_deckMicros[0]) << 40;
        sample |= ms(s_deckMicros[1]) << 32;
        sample |= ms(phases->sync - previous) << 24;
        sample |= ms(phases->synced - phases->sync) << 16;
        sample |= ms(phases->rendered - phases->synced) << 8;
        sample |= ms(now - phases->rendered);
        auto peak = s_slowestFrame.load();
        while (peak < sample && !s_slowestFrame.compare_exchange_weak(peak, sample)) {
        }
    }, Qt::DirectConnection);
}

QVariantList frameStats() {
    const auto peak = s_slowestFrame.exchange(0);
    const auto last = s_lastTickMicros.load();
    const auto target = s_requestedRate.load() >= 60
            ? s_periodMicros.load()
            : s_intervalMicros.load();
    return {s_totalTicks.load(),
            nowMicros() / 1000.0,
            s_maxGap.exchange(0) / 1000.0,
            1.0e6 / target,
            s_intervalMicros.load() > target,
            last > 0 && nowMicros() - last < 250000,
            s_totalFlushes,
            std::exchange(s_maxTimerLag, 0) / 1000.0,
            static_cast<int>((peak >> 24) & 255),
            static_cast<int>((peak >> 16) & 255),
            static_cast<int>((peak >> 8) & 255),
            static_cast<int>(peak & 255),
            static_cast<int>((peak >> 40) & 255),
            static_cast<int>((peak >> 32) & 255)};
}

int millisToNextTick(std::chrono::microseconds minDelay) {
    const qint64 interval = s_intervalMicros.load();
    const qint64 halfPeriod = s_periodMicros.load() / 2;
    const qint64 lastTick = s_lastTickMicros.load();
    const qint64 lastFrame = lastTick > 0 ? lastTick : s_lastFrameMicros.load();
    const qint64 now = nowMicros();
    // AUTO uses the same refresh grid as Original from the first frame.
    // Only Fixed may request an extra wakeup after the grid deadline.
    const bool allowCatchUp = s_pacing.load() == Pacing::Fixed;
    const qint64 deadline = lastTick + interval - halfPeriod;
    // Allow one late wakeup, but never poll every millisecond for a slot
    // already serviced by flushSharedTick(), even at the exact deadline.
    if (allowCatchUp && minDelay.count() <= 0 && lastTick > 0 &&
            s_lastFlushMicros < deadline && now >= deadline &&
            now < lastTick + interval) {
        return 1;
    }
    const qint64 earliest = std::max(now + std::max<qint64>(0, minDelay.count()),
            allowCatchUp ? s_lastFlushMicros + 1 : now);
    // Ticks are half a period before the refreshes a whole number of
    // intervals after the last frame shown: an update there is drawn on
    // that refresh. Not the frame shown itself (k >= 1).
    const qint64 k = std::max<qint64>(1,
            (earliest - lastFrame + halfPeriod + interval - 1) / interval);
    const qint64 tick = lastFrame + k * interval - halfPeriod;
    const qint64 delayMicros = tick - now;
    return static_cast<int>(std::max<qint64>(1, (delayMicros + 999) / 1000));
}

// [AI-GENERATED DISCLAIMER START: Autonomously generated by an AI agent]
namespace {
struct TickSubscriber {
    QPointer<QObject> context;
    std::function<void()> callback;
};

QPointer<QTimer> s_pSharedTickTimer;
std::vector<TickSubscriber> s_pendingSubscribers;

// Both decks receive afterFrameEnd. Drain controls once per completed
// waveform frame, on the GUI thread, before the next scene sync.
qint64 s_consumedTick = 0;

bool followsWaveform() {
    return s_pacing.load() == Pacing::Optimized && s_requestedRate.load() >= 60;
}

void flushSharedTick() {
    s_lastFlushMicros = nowMicros();
    s_consumedTick = s_totalTicks.load();
    ++s_totalFlushes;
    s_maxTimerLag = std::max(s_maxTimerLag, s_lastFlushMicros - s_dueMicros);
    auto batch = std::move(s_pendingSubscribers);
    s_pendingSubscribers.clear();
    for (auto& sub : batch) {
        if (!sub.context.isNull() && sub.callback) {
            sub.callback();
        }
    }
}
} // namespace

void dispatchFrameControls() {
    if (!followsWaveform() || s_consumedTick == s_totalTicks.load()) {
        return;
    }
    s_consumedTick = s_totalTicks.load();
    if (!s_pendingSubscribers.empty() && s_pSharedTickTimer) {
        s_pSharedTickTimer->stop();
        flushSharedTick();
    }
}

void scheduleOnNextTick(QObject* context, std::function<void()> callback) {
    if (!context || !callback) {
        return;
    }
    for (const auto& sub : s_pendingSubscribers) {
        if (sub.context == context) {
            return;
        }
    }
    s_pendingSubscribers.push_back(TickSubscriber{QPointer<QObject>(context), std::move(callback)});

    if (s_pSharedTickTimer.isNull()) {
        auto* pApp = QCoreApplication::instance();
        auto* pTimer = new QTimer(pApp);
        pTimer->setSingleShot(true);
        pTimer->setTimerType(Qt::PreciseTimer);
        QObject::connect(pTimer, &QTimer::timeout, pTimer, &flushSharedTick);
        s_pSharedTickTimer = pTimer;
    }
    const bool active = s_pSharedTickTimer->isActive();
    // Only Fixed can advance an already scheduled batch.
    if (active && s_pacing.load() != Pacing::Fixed) {
        return;
    }
    // When frames are flowing, the timer is only a safety net for the
    // last batch if playback stops. Hidden/idle decks and explicit frame
    // caps still use the ordinary refresh grid.
    int delay = 0;
    if (followsWaveform()) {
        const auto period = s_periodMicros.load();
        const auto last = s_lastTickMicros.load();
        const auto now = nowMicros();
        if (last > 0 && now - last < period) {
            delay = static_cast<int>((last + 2 * period - now + 999) / 1000);
        }
    }
    if (!delay) {
        delay = millisToNextTick();
    }
    if (!active || s_pSharedTickTimer->remainingTime() > delay + 1) {
        s_dueMicros = nowMicros() + delay * 1000;
        s_pSharedTickTimer->start(delay);
    }
}
// [AI-GENERATED DISCLAIMER END: Autonomously generated by an AI agent]

} // namespace frameclock
} // namespace qml
} // namespace mixxx
