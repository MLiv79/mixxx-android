#include "demucsnative.h"

#include <cmath>
#include <stdexcept>
#include "model.hpp"

namespace mixxx::stems {
struct DemucsNative::State {
    demucscpp::demucs_model model;
    demucscpp::demucs_segment_buffers buffers{2, kFrames, 4};
    demucscpp::stft_buffers fft{buffers.padded_segment_samples};
};

DemucsNative::DemucsNative() = default;
DemucsNative::~DemucsNative() = default;

bool DemucsNative::load(const char* file) {
    m_state = std::make_unique<State>();
    return demucscpp::load_demucs_model(file, &m_state->model) && m_state->model.is_4sources;
}

bool DemucsNative::run(const float* input, float* output,
        const std::function<bool(double)>& progress) {
    auto& buffers = m_state->buffers;
    for (int i = 0; i < kFrames; ++i) {
        buffers.mix(0, i) = input[i];
        buffers.mix(1, i) = input[i + kFrames];
    }
    struct Stop {};
    try {
        demucscpp::model_inference(m_state->model, buffers, m_state->fft,
                [&](float fraction, const std::string&) {
                    if (!progress(fraction)) {
                        throw Stop{};
                    }
                }, 0, 1);
    } catch (const Stop&) {
        return false;
    }
    for (int s = 0; s < 4; ++s) {
        for (int c = 0; c < 2; ++c) {
            for (int i = 0; i < kFrames; ++i) {
                const float sample = buffers.targets_out(s, c, i);
                if (!std::isfinite(sample)) {
                    throw std::runtime_error("Invalid Demucs output");
                }
                output[(2 * s + c) * kFrames + i] = sample;
            }
        }
    }
    return true;
}
} // namespace mixxx::stems
