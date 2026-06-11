#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# shellcheck source=android-env.sh
source "$SCRIPT_DIR/android-env.sh"

cd "$PROJECT_DIR"

export UI_MODE=true
export SLOW_MO="${SLOW_MO:-1500}"
export ACTION_PAUSE="${ACTION_PAUSE:-800}"

SPEC="${1:-./tests/search/search-results-guest.spec.js}"

echo "==> UI-режим: SLOW_MO=${SLOW_MO}ms, ACTION_PAUSE=${ACTION_PAUSE}ms"
echo "==> Смотрите окно эмулятора — там видны все действия теста"
echo ""

"$SCRIPT_DIR/start-emulator.sh"

ANDROID_DEVICE_NAME="$(adb devices | awk '/^emulator-/{print $1; exit}')"
export ANDROID_DEVICE_NAME
export ANDROID_PLATFORM_VERSION=13.0

echo "==> Устройство: $ANDROID_DEVICE_NAME"
echo "==> Запуск теста: $SPEC"
echo ""

npx wdio run config/wdio.conf.js --spec "$SPEC"
