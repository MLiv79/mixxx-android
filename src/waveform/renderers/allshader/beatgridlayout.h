#pragma once

#include <algorithm>

namespace mixxx::waveform::beatgrid {

// A vocal pickup or a section change must never restart the bar count.
struct Anchor {
    int beat;
    int bar;

    int barAt(int index) const {
        const int offset = index - beat;
        return offset >= 0 && offset % 4 == 0 ? bar + offset / 4 : 0;
    }
};

enum class Level { Beat, Bar, Eight, Sixteen, ThirtyTwo };

constexpr Level level(int bar) {
    if (bar <= 0) {
        return Level::Beat;
    }
    const int completed = bar - 1;
    if (completed % 32 == 0) {
        return Level::ThirtyTwo;
    }
    if (completed % 16 == 0) {
        return Level::Sixteen;
    }
    return completed % 8 == 0 ? Level::Eight : Level::Bar;
}

// Two hollow strokes, four sides, two triangles per side.
constexpr int kDiamondVertices = 2 * 4 * 2 * 3;

template<typename Triangle>
void diamond(float x, float height, Triangle triangle) {
    const float radius = std::min(8.f, height * 0.20f);
    const float y = radius + 1.f;
    for (float dx : {-1.f, 1.f}) {
        for (float dy : {-1.f, 1.f}) {
            auto stroke = [&](float outer, float inner, bool accent) {
                triangle(x + dx * outer, y, x, y + dy * outer, x + dx * inner, y, accent);
                triangle(x + dx * inner, y, x, y + dy * outer, x, y + dy * inner, accent);
            };
            stroke(radius, radius * 0.30f, false);
            stroke(radius * 0.88f, radius * 0.44f, true);
        }
    }
}

enum class Style { Full, Ticks, Dots };

constexpr Style styleFromSetting(int value) {
    return value == 1 ? Style::Ticks : value == 2 ? Style::Dots : Style::Full;
}

constexpr int verticesPerBeat(Style style) {
    // One rectangle, two rectangles, or two filled 12-sided discs.
    return style == Style::Dots ? 60 : style == Style::Ticks ? 12 : 6;
}

// Sizes are in logical waveform pixels. Keep the centre clear even in
// a very narrow slip lane. All coordinates share the same beat axis.
template<typename Rect, typename Triangle>
void marker(Style style, Level level, float x, float top, float bottom,
        float width, Rect rect, Triangle triangle) {
    if (style == Style::Full) {
        rect(x, top, x + width, bottom);
        return;
    }
    const float height = bottom - top;
    const int rank = static_cast<int>(level);
    const float limit = height * 0.30f;
    if (style == Style::Ticks) {
        const float fraction = 0.04f + 0.03f * rank;
        const float length = std::min(limit, std::clamp(height * fraction,
                4.f + 2.f * rank, 8.f + 4.f * rank));
        const float halfWidth = 1.f + 0.25f * rank;
        rect(x - halfWidth, top, x + halfWidth, top + length);
        rect(x - halfWidth, bottom - length, x + halfWidth, bottom);
        return;
    }

    const float diameter = std::min(limit, std::clamp(height * 0.05f, 5.f, 7.f) + rank);
    const float radius = diameter * 0.5f;
    const float inset = std::min(2.f, height * 0.04f);
    constexpr float points[][2] = {{1, 0}, {0.866f, 0.5f}, {0.5f, 0.866f},
            {0, 1}, {-0.5f, 0.866f}, {-0.866f, 0.5f}, {-1, 0},
            {-0.866f, -0.5f}, {-0.5f, -0.866f}, {0, -1}, {0.5f, -0.866f}, {0.866f, -0.5f}};
    for (float y : {top + inset + radius, bottom - inset - radius}) {
        for (int i = 1; i < 11; ++i) {
            triangle(x + radius, y,
                    x + points[i][0] * radius, y + points[i][1] * radius,
                    x + points[i + 1][0] * radius, y + points[i + 1][1] * radius);
        }
    }
}

// Tiny seven-segment digits use the line geometry itself. The counting
// and drawing passes visit exactly the same rectangles, including the backing.
template<typename Rect>
void label(int bar, Rect rect) {
    constexpr unsigned masks[] = {0x3f, 0x06, 0x5b, 0x4f, 0x66,
            0x6d, 0x7d, 0x07, 0x7f, 0x6f};
    constexpr int strokes[][4] = {{0, 0, 5, 1}, {4, 0, 5, 5}, {4, 4, 5, 9},
            {0, 8, 5, 9}, {0, 4, 1, 9}, {0, 0, 1, 5}, {0, 4, 5, 5}};
    int digits = 1;
    for (int n = bar; n >= 10; n /= 10) {
        ++digits;
    }
    rect(0, 0, 7 * digits + 2, 13, true);
    for (int x = 7 * (digits - 1) + 2; x >= 2; x -= 7, bar /= 10) {
        const unsigned mask = masks[bar % 10];
        for (int i = 0; i < 7; ++i) {
            if (mask & (1u << i)) {
                const auto& line = strokes[i];
                rect(x + line[0], 2 + line[1], x + line[2], 2 + line[3], false);
            }
        }
    }
}

} // namespace mixxx::waveform::beatgrid
