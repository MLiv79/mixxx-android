#pragma once

#include "rendergraph/geometrynode.h"
#include "util/class.h"
#include "waveform/renderers/allshader/waveformrenderersignalbase.h"

namespace allshader {
class WaveformRendererFiltered;
} // namespace allshader

class allshader::WaveformRendererFiltered final
        : public allshader::WaveformRendererSignalBase,
          public rendergraph::GeometryNode {
  public:
    explicit WaveformRendererFiltered(WaveformWidgetRenderer* waveformWidget,
            bool rgbStacked,
            ::WaveformRendererSignalBase::Options options);

    // Pure virtual from WaveformRendererSignalBase, not used
    void onSetup(const QDomNode& node) override;

    // Virtuals for rendergraph::Node
    void preprocess() override;

    void setDetailPercent(int percent) {
        m_detailPercent = percent == 25 || percent == 50 || percent == 75 ? percent : 100;
    }

  private:
    int m_detailPercent{100};
    const bool m_bRgbStacked;
    bool preprocessInner();

    DISALLOW_COPY_AND_ASSIGN(WaveformRendererFiltered);
};
