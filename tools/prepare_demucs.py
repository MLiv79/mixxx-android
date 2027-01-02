"""Prepare the pinned MIT demucs.cpp sources in the Android build directory."""
from pathlib import Path
import sys

source, dest = map(Path, sys.argv[1:])
dest.mkdir(parents=True, exist_ok=True)
for path in source.glob("*.*pp"):
    if path.name == "model_apply.cpp":
        continue  # Mixxx supplies streaming overlap-add.
    code = path.read_text(encoding="utf-8")
    if "std::exit(1);" in code:
        code = "#include <stdexcept>\n" + code.replace(
            "std::exit(1);", 'throw std::runtime_error("Invalid Demucs dimensions");')
    if path.name == "model_load.cpp":
        # Upstream checks EOF only after consuming an uninitialized length.
        code = code.replace("fread(&n_dims, sizeof(int32_t), 1, f);",
                            "if (fread(&n_dims, sizeof(int32_t), 1, f) != 1) break;")
    if path.name == "conv.hpp":
        # Preserve upstream's expanded row indexing and weight layout. Generate
        # only a tile of the zero-inserted matrix at a time (4 MiB target).
        start = code.index("Eigen::MatrixXf im2col_transposed")
        end = code.index("template <", start)
        code = code[:start] + """
Eigen::MatrixXf tiled_transpose(const Eigen::Tensor3dXf& input,
                               const Eigen::MatrixXf& weights, int rows) {
    const int height = input.dimension(1), width = input.dimension(2);
    const int expanded = (width - 1) * stride_width +
            (kernel_width - 1) * dilation_width + 1;
    const int cols = weights.cols();
    const int tile = std::max(1, std::min(rows, 1048576 / cols));
    Eigen::MatrixXf result(rows, weights.rows()), block(tile, cols);
    for (int base = 0; base < rows; base += tile) {
        const int count = std::min(tile, rows - base);
        auto part = block.topRows(count);
        part.setZero();
        for (int r = 0; r < count; ++r) {
            const int y = (base + r) / expanded + pad_height;
            const int x = (base + r) % expanded + pad_width;
            for (int ky = 0; ky < kernel_height; ++ky) {
                const int h = y - ky * dilation_height;
                if (h < 0 || h % stride_height || h / stride_height >= height) continue;
                for (int kx = 0; kx < kernel_width; ++kx) {
                    const int w = x - kx * dilation_width;
                    if (w < 0 || w % stride_width || w / stride_width >= width) continue;
                    for (int c = 0; c < input.dimension(0); ++c)
                        part(r, (c * kernel_height + ky) * kernel_width + kx) =
                                input(c, h / stride_height, w / stride_width);
                }
            }
        }
        result.middleRows(base, count).noalias() = part * weights.transpose();
    }
    return result;
}

""" + code[end:]
        for _ in range(2):
            start = code.index("//  Apply an adapted im2col")
            end = code.index("//  Reshape", start)
            code = code[:start] + code[end:]
            expr = "im2col_matrix * reshaped_weights.transpose()"
            pos = code.index(expr, start)
            code = code[:pos] + """tiled_transpose<kernel_height, kernel_width,
            stride_height, stride_width, pad_height, pad_width, dilation_height,
            dilation_width>(x, reshaped_weights, out_height * out_width)""" + code[pos+len(expr):]
    target = dest / path.name
    if not target.exists() or target.read_text(encoding="utf-8") != code:
        target.write_text(code, encoding="utf-8")
