#include "waveform/renderers/waveformrendermarkbase.h"

#include "moc_waveformrendermarkbase.cpp"
#include "analyzer/tracksensedsp.h"
#include "track/track.h"
#include "util/assert.h"
#include "waveform/renderers/waveformwidgetrenderer.h"

WaveformRenderMarkBase::WaveformRenderMarkBase(
        WaveformWidgetRenderer* pWaveformWidgetRenderer,
        bool updateImagesImmediately)
        : WaveformRendererAbstract(pWaveformWidgetRenderer),
          m_updateImagesImmediately(updateImagesImmediately) {
}

void WaveformRenderMarkBase::setup(const QDomNode& node, const SkinContext& context) {
    WaveformSignalColors signalColors = *m_waveformRenderer->getWaveformSignalColors();
    m_marks.setup(m_waveformRenderer->getGroup(), node, context, signalColors);
    m_marks.connectVisibleChanged(this, &WaveformRenderMarkBase::onMarkChanged);
}

void WaveformRenderMarkBase::onSetTrack() {
    // The renderer survives track switches. A cached track may also be
    // loaded on another deck, or loaded here again later.
    QObject::disconnect(m_cuesUpdatedConnection);
    updateMarksFromCues();

    const TrackPointer pTrackInfo = m_waveformRenderer->getTrackInfo();
    if (!pTrackInfo) {
        return;
    }

    // IMPORTANT: make this a QueuedConnection so the slot is called AFTER
    // objects with DirectConnection (eg. CueControl, which updates the position
    // COs we need when we iterate over the cues and update marks)
    m_cuesUpdatedConnection = connect(pTrackInfo.get(),
            &Track::cuesUpdated,
            this,
            &WaveformRenderMarkBase::slotCuesUpdated,
            Qt::QueuedConnection);
}

void WaveformRenderMarkBase::onResize() {
    m_marks.setBreadth(m_waveformRenderer->getBreadth());
    if (m_updateImagesImmediately) {
        updateMarkImages();
    }
}

void WaveformRenderMarkBase::onMarkChanged(double v) {
    Q_UNUSED(v);

    updateMarks();
}

void WaveformRenderMarkBase::slotCuesUpdated() {
    updateMarksFromCues();
}

void WaveformRenderMarkBase::updateMarksFromCues() {
    const TrackPointer pTrackInfo = m_waveformRenderer->getTrackInfo();
    if (!pTrackInfo) {
        return;
    }

    const int dimBrightThreshold = m_waveformRenderer->getDimBrightThreshold();
    const QList<CuePointer> loadedCues = pTrackInfo->getCuePoints();
    for (const CuePointer& pCue : loadedCues) {
        const int hotCue = pCue->getHotCue();
        if (hotCue == Cue::kNoHotCue) {
            continue;
        }

        // Here we assume no two cues can have the same hotcue assigned,
        // because WaveformMarkSet stores one mark for each hotcue.
        WaveformMarkPointer pMark = m_marks.getHotCueMark(hotCue);
        if (pMark.isNull()) {
            continue;
        }

        QString newLabel = pCue->getLabel();
        QColor newColor = mixxx::RgbColor::toQColor(pCue->getColor());
        const bool mix = pCue->getType() == mixxx::CueType::HotCue &&
                mixxx::analyzer::isMixPoint(hotCue, newLabel);
        const auto primary = mix && hotCue % 2
                ? pTrackInfo->findHotcueByIndex(hotCue - 1)
                : CuePointer{};
        pMark->setMixPoint(mix, primary && primary->getType() == mixxx::CueType::HotCue &&
                mixxx::analyzer::isMixPoint(hotCue - 1, primary->getLabel()));
        pMark->setText(newLabel);
        pMark->setBaseColor(newColor, dimBrightThreshold);
        if (pMark->isJump()) {
            pMark->setNeedsImageUpdate();
        }
    }

    updateMarks();
}

void WaveformRenderMarkBase::updateMarks() {
    m_marks.update();
    if (m_updateImagesImmediately) {
        updateMarkImages();
    }
}

void WaveformRenderMarkBase::updateMarkImages() {
    for (const auto& pMark : m_marks) {
        if (pMark->needsImageUpdate()) {
            updateMarkImage(pMark);
            DEBUG_ASSERT(!pMark->needsImageUpdate());
        }
        if (pMark->needsEndImageUpdate()) {
            updateEndMarkImage(pMark);
            DEBUG_ASSERT(!pMark->needsEndImageUpdate());
        }
    }
}
