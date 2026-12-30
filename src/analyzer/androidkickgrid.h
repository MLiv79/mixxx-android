#pragma once

#include <vector>

#include "audio/frame.h"
#include "audio/types.h"
#include "track/bpm.h"
#include "util/types.h"

namespace mixxx {
namespace android {

/// Collect bass attacks for constant-tempo grid generation.
class KickGrid {
  public:
    void initialize(audio::SampleRate sampleRate);
    /// Interleaved samples of the analysis
    void process(const CSAMPLE* pSamples, SINT frames, int channels);
    /// Is the fast-analysis excerpt rhythmic enough to estimate tempo?
    bool hasRecurringPulse() const;
    /// Select the phase and tempo before constructing the beat grid.
    void estimateGrid(audio::FramePos* pFirstBeat, Bpm* pBpm) const;

  private:
    std::vector<double> smoothedLevels() const;
    static constexpr SINT kHopFrames = 256;
    static constexpr double kSecondsKept = 360;

    audio::SampleRate m_sampleRate;
    double m_lowPassCoefficient = 0;
    double m_lowPass1 = 0;
    double m_lowPass2 = 0;
    double m_hopEnergy = 0;
    SINT m_hopFrames = 0;
    SINT m_maxHops = 0;
    /// RMS of the low frequencies per hop
    std::vector<float> m_envelope;
};

} // namespace android
} // namespace mixxx
