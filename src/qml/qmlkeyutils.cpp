#include "qml/qmlkeyutils.h"

#include <QQmlEngine>

#include "control/controlobject.h"
#include "library/library_prefs.h"
#include "moc_qmlkeyutils.cpp"
#include "qml/qmlconfigproxy.h"
#include "track/keyutils.h"

namespace mixxx {
namespace qml {
namespace {
const ConfigKey kLibraryCamelotKeys(QStringLiteral("[Library]"), QStringLiteral("AndroidCamelotKeys"));

void updateKeySortOrder(bool camelot) {
    ControlObject::set(library::prefs::kKeyNotationConfigKey,
            static_cast<double>(camelot ? KeyUtils::KeyNotation::Lancelot
                                        : KeyUtils::KeyNotation::Traditional));
}
}

QmlKeyUtils::QmlKeyUtils(QObject* parent)
        : QObject(parent) {
#ifdef Q_OS_ANDROID
    if (const auto config = QmlConfigProxy::get()) {
        m_libraryCamelotKeys = config->getValue(kLibraryCamelotKeys, true);
        updateKeySortOrder(m_libraryCamelotKeys);
    }
#endif
}

void QmlKeyUtils::setLibraryCamelotKeys(bool enabled) {
    if (enabled == m_libraryCamelotKeys) {
        return;
    }
    if (const auto config = QmlConfigProxy::get()) {
        config->setValue(kLibraryCamelotKeys, enabled);
    }
    m_libraryCamelotKeys = enabled;
    updateKeySortOrder(enabled);
    emit libraryCamelotKeysChanged();
}

QString QmlKeyUtils::camelotFromText(const QString& text) const {
    auto key = KeyUtils::guessKeyFromText(text);
    if (key == track::io::key::INVALID && text.contains(QLatin1Char('/'))) {
        const auto first = KeyUtils::guessKeyFromText(text.section(QLatin1Char('/'), 0, 0));
        if (first == KeyUtils::guessKeyFromText(text.section(QLatin1Char('/'), 1))) {
            key = first;
        }
    }
    return key == track::io::key::INVALID
            ? text
            : KeyUtils::keyToString(key, KeyUtils::KeyNotation::Lancelot);
}

QString QmlKeyUtils::camelotFromKey(double numericKey) const {
    return KeyUtils::keyToString(
            KeyUtils::keyFromNumericValue(numericKey), KeyUtils::KeyNotation::Lancelot);
}

QString QmlKeyUtils::keyToString(double numericKey) const {
    const auto key = KeyUtils::keyFromNumericValue(numericKey);
    return KeyUtils::keyToString(key);
}

QString QmlKeyUtils::keyToString(double numericKey, double notationValue) const {
    const auto key = KeyUtils::keyFromNumericValue(numericKey);
    const auto notation = KeyUtils::keyNotationFromNumericValue(notationValue);
    return KeyUtils::keyToString(key, notation);
}

int QmlKeyUtils::keyToOpenKeyNumber(double numericKey) const {
    const auto key = KeyUtils::keyFromNumericValue(numericKey);
    return KeyUtils::keyToOpenKeyNumber(key);
}

double QmlKeyUtils::scaleKeySteps(double numericKey, int steps) const {
    const auto key = KeyUtils::keyFromNumericValue(numericKey);
    const auto scaledKey = KeyUtils::scaleKeySteps(key, steps);
    return KeyUtils::keyToNumericValue(scaledKey);
}

bool QmlKeyUtils::keyIsValid(double numericKey) const {
    const auto key = KeyUtils::keyFromNumericValue(numericKey);
    return key != mixxx::track::io::key::INVALID;
}

// static
QmlKeyUtils* QmlKeyUtils::create(QQmlEngine* pQmlEngine, [[maybe_unused]] QJSEngine* pJsEngine) {
    return new QmlKeyUtils(pQmlEngine);
}

} // namespace qml
} // namespace mixxx
