#!/usr/bin/env bash
# Снять скрин + UI dump с подключённого устройства (приложение уже открыто на нужном экране).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/screenshots"
mkdir -p "$OUT"

STAMP="$(date +%s)"
PNG="$OUT/inspect-$STAMP.png"
XML="$OUT/inspect-$STAMP.xml"

echo "==> Устройство:"
adb devices | sed -n '2p'

echo "==> Скриншот → $PNG"
adb exec-out screencap -p > "$PNG"

echo "==> UI dump → $XML"
adb shell uiautomator dump /sdcard/window_dump.xml >/dev/null
adb pull /sdcard/window_dump.xml "$XML" >/dev/null

echo "==> Готово. Откройте файлы:"
echo "   $PNG"
echo "   $XML"

echo ""
echo "==> Элементы с «Отел» / hotel / search:"
grep -iE 'отел|hotel|search|луп|find' "$XML" | head -40 || echo "(ничего по тексту — RN без labels)"
