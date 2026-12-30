#include <gtest/gtest.h>

#include <cmath>
#include <vector>

#include "analyzer/androidkickgrid.h"

namespace {

constexpr int kRate = 44100;

// Start with a misleading pickup, then repeat a short bass drum.
mixxx::android::KickGrid makePulseTrain(double bpm, int beats, bool bothSides = false) {
    const double period = 60.0 * kRate / bpm;
    std::vector<CSAMPLE> samples(static_cast<std::size_t>((beats + 2) * period));
    auto kick = [&](double beat) {
        const auto start = static_cast<std::size_t>(std::round(beat * period));
        for (int i = 0; i < kRate / 10; ++i) {
            const double seconds = static_cast<double>(i) / kRate;
            samples[start + i] = static_cast<CSAMPLE>(
                    std::sin(6.283185307179586 * 60 * seconds) * std::exp(-35 * seconds));
        }
    };
    kick(0.5);
    for (int i = 1; i <= beats; ++i) {
        kick(i);
        if (bothSides) {
            kick(i + 0.5);
        }
    }
    mixxx::android::KickGrid grid;
    grid.initialize(mixxx::audio::SampleRate(kRate));
    grid.process(samples.data(), static_cast<SINT>(samples.size()), 1);
    return grid;
}

TEST(KickGridTest, RecurringKicksOutweighOffbeatPickup) {
    const auto grid = makePulseTrain(120, 64);
    EXPECT_TRUE(grid.hasRecurringPulse());
    mixxx::Bpm bpm(120);
    mixxx::audio::FramePos first(kRate / 4);
    grid.estimateGrid(&first, &bpm);
    EXPECT_DOUBLE_EQ(0, first.value());
    grid.estimateGrid(&first, &bpm);
    EXPECT_DOUBLE_EQ(0, first.value());
    EXPECT_DOUBLE_EQ(120, bpm.value());
}

TEST(KickGridTest, ShortOrAmbiguousEvidencePreservesPhase) {
    for (const int beats : {16, 64}) {
        const auto grid = makePulseTrain(120, beats, beats == 64);
        mixxx::Bpm bpm(120);
        mixxx::audio::FramePos first(kRate / 4);
        grid.estimateGrid(&first, &bpm);
        EXPECT_DOUBLE_EQ(kRate / 4, first.value());
    }
}

TEST(KickGridTest, PreservesRealFractionalTempo) {
    const auto grid = makePulseTrain(128.08, 192);
    mixxx::Bpm bpm(128.08);
    mixxx::audio::FramePos first(0.0);
    grid.estimateGrid(&first, &bpm);
    EXPECT_DOUBLE_EQ(128.08, bpm.value());
    EXPECT_DOUBLE_EQ(0, first.value());
}

TEST(KickGridTest, AlternatingKicksResolveDoubleTempo) {
    const auto grid = makePulseTrain(120, 64);
    mixxx::Bpm bpm(240);
    mixxx::audio::FramePos first(0.0);
    grid.estimateGrid(&first, &bpm);
    EXPECT_DOUBLE_EQ(120, bpm.value());
}

} // namespace
