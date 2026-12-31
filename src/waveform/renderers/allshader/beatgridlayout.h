#pragma once

namespace mixxx::waveform::beatgrid {

// Number bars from one. A new section can end a partial bar, but it
// must not reset the running count when the eight-bar HUD wraps.
struct Anchor {
    int beat;
    int bar;

    int barAt(int index) const {
        const int offset = index - beat;
        return offset >= 0 && offset % 4 == 0 ? bar + offset / 4 : 0;
    }

    Anchor next(int index) const {
        return {index, bar + (index - beat + 3) / 4};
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
