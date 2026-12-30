#include "analyzer/androidkickgrid.h"

#include <algorithm>
#include <cmath>

namespace mixxx {
namespace android {

namespace {

constexpr double kLowPassHz = 120;
// About 23 ms at 44.1 kHz, longer than a period of the low frequencies
constexpr std::size_t kSmoothingHops = 4;
// Doubled house and techno; drum & bass (~175 BPM, kicks often on every
// second beat) is left alone
constexpr double kMinBpmToHalve = 200;
} // namespace

void KickGrid::initialize(audio::SampleRate sampleRate) {
    m_sampleRate = sampleRate;
    m_lowPassCoefficient = std::exp(-2 * M_PI * kLowPassHz / sampleRate.value());
    m_lowPass1 = 0;
    m_lowPass2 = 0;
    m_hopEnergy = 0;
    m_hopFrames = 0;
    m_maxHops = static_cast<SINT>(kSecondsKept * sampleRate.value() / kHopFrames);
    m_envelope.clear();
    m_envelope.reserve(m_maxHops);
}

void KickGrid::process(const CSAMPLE* pSamples, SINT frames, int channels) {
    if (channels < 1 || static_cast<SINT>(m_envelope.size()) >= m_maxHops) {
        return;
    }
    const double a = m_lowPassCoefficient;
    for (SINT frame = 0; frame < frames; ++frame) {
        double mono = 0;
        for (int channel = 0; channel < channels; ++channel) {
            mono += pSamples[frame * channels + channel];
        }
        mono /= channels;
        // Two one-pole low-passes
        m_lowPass1 = (1 - a) * mono + a * m_lowPass1;
        m_lowPass2 = (1 - a) * m_lowPass1 + a * m_lowPass2;
        m_hopEnergy += m_lowPass2 * m_lowPass2;
        if (++m_hopFrames == kHopFrames) {
            m_envelope.push_back(static_cast<float>(std::sqrt(m_hopEnergy / kHopFrames)));
            m_hopEnergy = 0;
            m_hopFrames = 0;
            if (static_cast<SINT>(m_envelope.size()) >= m_maxHops) {
                return;
            }
        }
    }
}

std::vector<double> KickGrid::smoothedLevels() const {
    // The level over the last few hops: a hop is shorter than a period of a
    // kick's low frequencies, so the level of single hops jumps up and down
    // while a kick sounds, which would look like onsets after the kick
    std::vector<double> level(m_envelope.size(), 0);
    double sum = 0;
    for (std::size_t i = 0; i < m_envelope.size(); ++i) {
        sum += static_cast<double>(m_envelope[i]) * m_envelope[i];
        if (i >= kSmoothingHops) {
            sum -= static_cast<double>(m_envelope[i - kSmoothingHops]) *
                    m_envelope[i - kSmoothingHops];
        }
        level[i] = std::sqrt(std::max(0.0, sum) / kSmoothingHops);
    }
    return level;
}

bool KickGrid::hasRecurringPulse() const {
    // Test normalized autocorrelation of bass attacks over 80–180 BPM.
    // Only used once at the fast-analysis cutoff, before BPM is known.
    auto attacks = smoothedLevels();
    double energy = 0;
    for (std::size_t i = attacks.size(); i-- > 0;) {
        attacks[i] = i >= kSmoothingHops
                ? std::max(0.0, attacks[i] - attacks[i - kSmoothingHops])
                : 0.0;
        energy += attacks[i] * attacks[i];
    }
    if (energy <= 0) {
        return false;
    }
    const double hopsPerMinute = 60.0 * m_sampleRate.value() / kHopFrames;
    for (std::size_t lag = static_cast<std::size_t>(hopsPerMinute / 180);
            lag <= hopsPerMinute / 80; ++lag) {
        double correlation = 0;
        for (auto i = lag; i < attacks.size(); ++i) {
            correlation += attacks[i] * attacks[i - lag];
        }
        if (correlation > 0.5 * energy) {
            return true;
        }
    }
    return false;
}

void KickGrid::estimateGrid(audio::FramePos* pFirstBeat, Bpm* pBpm) const {
    if (m_envelope.size() < 3 || !m_sampleRate.isValid() || !pBpm->isValid() ||
            !pFirstBeat->isValid()) {
        return;
    }
    const auto level = smoothedLevels();
    // Onsets: the rise of the low frequencies from one hop to the next
    std::vector<double> onset(m_envelope.size(), 0);
    double strongest = 0;
    for (std::size_t i = 1; i < level.size(); ++i) {
        onset[i] = std::max(0.0, level[i] - level[i - 1]);
        strongest = std::max(strongest, onset[i]);
    }
    if (strongest <= 0) {
        return;
    }
    // Compare the same onset window on both subdivisions. Allow for
    // tracker jitter before the beat and filter delay after the attack.
    const double rate = m_sampleRate.value();
    const double beatLength = 60.0 * rate / pBpm->value();
    const double first = pFirstBeat->value();
    const double duration = onset.size() * static_cast<double>(kHopFrames);
    auto attack = [&](double frame) {
        const auto begin = static_cast<std::size_t>(
                std::max(0.0, frame - 0.025 * rate) / kHopFrames);
        const auto end = static_cast<std::size_t>((frame + 0.070 * rate) / kHopFrames);
        double peak = 0;
        for (auto i = begin; i <= end && i < onset.size(); ++i) {
            peak = std::max(peak, onset[i]);
        }
        return peak;
    };

    // Vote in independent four-bar windows. An isolated fill, a loud
    // pickup or a breakdown with no kick must not determine the phase.
    auto preferredSide = [&](double period) {
        constexpr int kWindow = 16;
        int even = 0;
        int odd = 0;
        for (double start = first; start + (kWindow - 0.5) * period < duration;
                start += kWindow * period) {
            double balance = 0;
            int votes = 0;
            for (int i = 0; i < kWindow; ++i) {
                const double position = start + i * period;
                const double a = attack(position);
                const double b = attack(position + 0.5 * period);
                if (std::max(a, b) < 0.18 * strongest) {
                    continue;
                }
                // Normalize per beat so one accent cannot outweigh a
                // recurring kick. Tied attacks contribute no preference.
                balance += (a - b) / (a + b);
                ++votes;
            }
            if (votes >= 8) {
                even += balance > 0.22 * votes;
                odd += balance < -0.22 * votes;
            }
        }
        if (odd >= 2 && odd > 2 * even) {
            return 1;
        }
        if (even >= 2 && even > 2 * odd) {
            return -1;
        }
        return 0;
    };

    // A doubled tempo has a stable preference for alternating beats.
    // Pick the stronger parity as the anchor of the slower grid.
    if (pBpm->value() >= kMinBpmToHalve) {
        const int parity = preferredSide(2 * beatLength);
        if (parity != 0) {
            *pBpm = Bpm(pBpm->value() * 0.5);
            if (parity > 0) {
                *pFirstBeat = audio::FramePos(first + beatLength);
            }
            return;
        }
    }
    if (preferredSide(beatLength) > 0) {
        const double half = beatLength * 0.5;
        *pFirstBeat = audio::FramePos(first < half ? first + half : first - half);
    }

    // A small tempo error spreads otherwise coincident attacks over
    // several hops. Only prefer an integer tempo when the audio gives
    // substantially tighter timing, preserving genuine fractional BPMs.
    const double rounded = std::round(pBpm->value());
    if (rounded < 80 || rounded > 180 || rounded == pBpm->value() ||
            std::abs(rounded - pBpm->value()) > 0.1) {
        return;
    }
    const double anchor = pFirstBeat->value();
    const double roundedLength = 60.0 * rate / rounded;
    const double middleBeat = (duration * 0.5 - anchor) / beatLength;
    const double candidate = anchor + middleBeat * (beatLength - roundedLength);
    if (std::abs(candidate - anchor) > 0.06 * rate) {
        return;
    }
    auto concentration = [&](double origin, double period) {
        double best = 0;
        const int radius = static_cast<int>(0.06 * rate / kHopFrames);
        for (int offset = -radius; offset <= radius; ++offset) {
            double score = 0;
            for (double frame = origin + offset * kHopFrames; frame < duration; frame += period) {
                if (frame < kHopFrames || frame + 2 * kHopFrames >= duration) {
                    continue;
                }
                const auto i = static_cast<std::size_t>(std::round(frame / kHopFrames));
                score += onset[i - 1] + onset[i] + onset[i + 1];
            }
            best = std::max(best, score);
        }
        return best;
    };
    const double evidence = concentration(candidate, roundedLength);
    if (evidence > 16 * strongest && evidence > 1.25 * concentration(anchor, beatLength)) {
        *pBpm = Bpm(rounded);
        *pFirstBeat = audio::FramePos(std::fmod(candidate + roundedLength, roundedLength));
    }
}

} // namespace android
} // namespace mixxx
