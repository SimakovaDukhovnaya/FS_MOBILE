#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=android-env.sh
source "$SCRIPT_DIR/android-env.sh"

if adb devices 2>/dev/null | grep -qE '^emulator-[0-9]+\s+device$'; then
  echo "Эмулятор уже запущен"
  adb wait-for-device
  exit 0
fi

if ! avdmanager list avd 2>/dev/null | grep -q "Name: $AVD_NAME"; then
  echo "AVD '$AVD_NAME' не найден. Запустите: npm run setup:android"
  exit 1
fi

echo "Запускаем эмулятор $AVD_NAME (окно должно появиться на экране)..."
emulator -avd "$AVD_NAME" -no-snapshot-load >/tmp/fsmobile-emulator.log 2>&1 &
EMULATOR_PID=$!

echo "Ждём загрузки Android..."
adb wait-for-device

TRIES=0
until [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; do
  TRIES=$((TRIES + 1))
  if [[ $TRIES -gt 90 ]]; then
    echo "Эмулятор не загрузился за 3 минуты. Лог: /tmp/fsmobile-emulator.log"
    kill "$EMULATOR_PID" 2>/dev/null || true
    exit 1
  fi
  sleep 2
done

echo "Эмулятор готов (pid $EMULATOR_PID)"
