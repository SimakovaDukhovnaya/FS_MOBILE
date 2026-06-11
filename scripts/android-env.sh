#!/usr/bin/env bash
# Подключить Android SDK (для bash-скриптов: setup, emulator).
# npm run test* использует helpers/android-env.js (кросс-платформенно).
export ANDROID_HOME="${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"

export AVD_NAME="${AVD_NAME:-mobile_ui}"
