#pragma once

#include <algorithm>
#include <cmath>
#include <vector>

namespace mixxx::android {

// Require a persistent tempo change across multiple independent windows.
// An isolated fill, missing beat or half/double-tempo jump is not drift.
template<typename Positions>
bool hasTempoDrift(const Positions& beats) {
    constexpr int stride = 16;
    std::vector<double> periods;
    for (int i = stride; i < static_cast<int>(beats.size()); i += stride) {
        const double span = beats[i].value() - beats[i - stride].value();
        if (!(span > 0) || !std::isfinite(span)) {
            return false;
        }
        periods.push_back(span);
    }
    const int count = static_cast<int>(periods.size());
    if (count < 9) {
        return false;
    }
    auto median = [&](int start) {
        std::vector<double> window(periods.begin() + start, periods.begin() + start + count / 3);
        std::sort(window.begin(), window.end());
        return window[window.size() / 2];
    };
    const double opening = median(0);
    const double closing = median(count - count / 3);
    if (std::abs(closing / opening - 1) < 0.012) {
        return false;
    }
    for (double period : periods) {
        if (std::abs(period / opening - 1) > 0.08) {
            return false;
        }
    }
    return true;
}

} // namespace mixxx::android
