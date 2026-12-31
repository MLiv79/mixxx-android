#pragma once

#include <algorithm>
#include <cmath>

namespace mixxx::analyzer {

// Keys are signed Camelot numbers: positive B (major), negative A (minor).
// Unknown metadata contributes no points and never counts as a perfect match.
inline double musicCompatibility(int target, int level, double masterBpm,
        double bpm, int masterKey, int key) {
    double score = 45.0 * (1.0 - std::abs(target - level) / 5.0);
    if (masterBpm > 0 && bpm > 0) {
        const double ratio = bpm / masterBpm;
        const double gap = std::min({std::abs(ratio - 1), std::abs(ratio * 2 - 1),
                std::abs(ratio / 2 - 1)});
        score += 30.0 * std::max(0.0, 1.0 - gap / 0.12);
    }
    if (masterKey && key) {
        const int distance = std::abs(std::abs(masterKey) - std::abs(key));
        if (masterKey == key) {
            score += 25;
        } else if (distance == 0) {
            score += 23;
        } else if ((distance == 1 || distance == 11) && masterKey * key > 0) {
            score += 21;
        }
    }
    return score;
}

} // namespace mixxx::analyzer
