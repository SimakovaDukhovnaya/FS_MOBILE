#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=android-env.sh
source "$SCRIPT_DIR/android-env.sh"

echo "==> Android SDK: $ANDROID_HOME"

if ! command -v sdkmanager >/dev/null 2>&1; then
  echo "Установите SDK: brew install --cask android-commandlinetools"
  exit 1
fi

echo "==> Принимаем лицензии..."
yes | sdkmanager --licenses >/dev/null

echo "==> Ставим platform-tools, emulator, Android 33..."
sdkmanager "platform-tools" "emulator" "platforms;android-33" "build-tools;33.0.2" "system-images;android-33;google_apis;arm64-v8a"

if ! avdmanager list avd 2>/dev/null | grep -q "Name: $AVD_NAME"; then
  echo "==> Создаём AVD: $AVD_NAME"
  echo "no" | avdmanager create avd -n "$AVD_NAME" -k "system-images;android-33;google_apis;arm64-v8a" -d pixel_6 --force
fi

echo "==> Готово. Запуск UI-тестов: npm run test:ui"
