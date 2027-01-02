#pragma once

#include <functional>
#include <memory>

namespace mixxx::stems {
class DemucsNative {
  public:
    static constexpr int kFrames = 343980;
    DemucsNative();
    ~DemucsNative();
    bool load(const char* file);
    bool run(const float* input, float* output, const std::function<bool(double)>& progress);

  private:
    struct State;
    std::unique_ptr<State> m_state;
};
} // namespace mixxx::stems
