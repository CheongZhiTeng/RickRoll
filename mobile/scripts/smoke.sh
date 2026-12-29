#!/usr/bin/env bash
# For disposable emulator use. The network state is changed during this test.
set -euo pipefail
app=link.endfield.fold
adb install -r "${1:?APK path required}"
adb shell am start -W -n "$app/.MainActivity"
dump() {
  adb shell uiautomator dump /sdcard/fold.xml >/dev/null
  adb exec-out cat /sdcard/fold.xml > "$temp"
}
wait_for() {
  for _ in {1..12}; do
    if dump && grep -qi "$1" "$temp"; then return; fi
    sleep 2
  done
  echo "::error::Expected Android screen containing $1"
  adb logcat -d -b crash -t 24
  exit 1
}
network() {
  adb shell svc wifi "$1"
  adb shell svc data "$1"
}
temp=$(mktemp)
trap 'network enable; rm -f "$temp"' EXIT
wait_for 'START GAME'
! grep -qi 'Download for Android' "$temp" || exit 1
adb shell input keyevent BACK
sleep 2
if adb shell dumpsys activity activities | grep 'mResumedActivity' | grep -q "$app"; then
  echo '::error::Back did not leave the root page'
  exit 1
fi
adb shell am force-stop "$app"
adb shell pm clear "$app"
network disable
sleep 3
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Retry'
network enable
sleep 8
read -r x y < <(python3 - "$temp" <<'PY'
from xml.etree import ElementTree
import re, sys
for node in ElementTree.parse(sys.argv[1]).iter('node'):
    if 'Retry' in (node.get('text'), node.get('content-desc')):
        x, y, xx, yy = map(int, re.findall(r'\d+', node.get('bounds')))
        print((x + xx)//2, (y + yy)//2)
        break
PY
)
adb shell input tap "$x" "$y"
wait_for 'START GAME'
