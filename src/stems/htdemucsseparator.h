#pragma once

#include <vector>

#include "stems/stemseparator.h"
#include "stems/demucsnative.h"

namespace mixxx {
namespace stems {

/// Shared 7.8 s segmentation and 25% overlap-add for native and ONNX HTDemucs.
class HTDemucsSeparator : public StemSeparator {
  public:
    explicit HTDemucsSeparator(bool native = false) {
        if (native) {
            m_native = std::make_unique<DemucsNative>();
        }
    }
    bool load(const QString& modelDir, const Options& options) override;
    bool separate(const float* pStereo,
            SINT frameCount,
            const StemSink& sink,
            const ProgressCallback& progress) override;

  private:
    std::unique_ptr<DemucsNative> m_native;
    std::unique_ptr<Ort::Session> m_pSession;
};

} // namespace stems
} // namespace mixxx
