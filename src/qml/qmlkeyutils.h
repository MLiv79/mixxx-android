#pragma once

#include <QObject>
#include <QQmlEngine>
#include <QString>

#include "track/keyutils.h"

namespace mixxx {
namespace qml {

class QmlKeyUtils : public QObject {
    Q_OBJECT
    QML_NAMED_ELEMENT(KeyUtils)
    QML_SINGLETON
    Q_PROPERTY(bool libraryCamelotKeys READ libraryCamelotKeys WRITE setLibraryCamelotKeys
                    NOTIFY libraryCamelotKeysChanged)

  public:
    explicit QmlKeyUtils(QObject* parent = nullptr);

    bool libraryCamelotKeys() const {
        return m_libraryCamelotKeys;
    }
    void setLibraryCamelotKeys(bool enabled);
    Q_INVOKABLE QString camelotFromText(const QString& text) const;
    Q_INVOKABLE QString camelotFromKey(double numericKey) const;
    Q_INVOKABLE QString keyToString(double numericKey) const;
    Q_INVOKABLE QString keyToString(double numericKey, double notationValue) const;
    Q_INVOKABLE int keyToOpenKeyNumber(double numericKey) const;
    Q_INVOKABLE double scaleKeySteps(double numericKey, int steps) const;
    Q_INVOKABLE bool keyIsValid(double numericKey) const;

    static QmlKeyUtils* create(QQmlEngine* pQmlEngine, QJSEngine* pJsEngine);

  signals:
    void libraryCamelotKeysChanged();

  private:
    bool m_libraryCamelotKeys{false};
};

} // namespace qml
} // namespace mixxx
