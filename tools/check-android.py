"""Exercise the signed APK on a fresh Android emulator without Metro."""
import os
from pathlib import Path
import re
from subprocess import check_output
import time
import xml.etree.ElementTree as ET

out = Path("android-screens")
out.mkdir(exist_ok=True)
package = "com.mihirshiroya.playmint"


def adb(*args):
    return check_output(["adb", *args], timeout=90)


def screen(name, label, required=None):
    for _ in range(12):
        time.sleep(1)
        adb("shell", "uiautomator", "dump", "/sdcard/window.xml")
        xml = adb("exec-out", "cat", "/sdcard/window.xml")
        nodes = list(ET.fromstring(xml).iter("node"))
        labels = [n.get("text", "") + " " + n.get("content-desc", "") for n in nodes]
        for node, text in zip(nodes, labels):
            if label.lower() not in text.lower():
                continue
            if required and required not in " ".join(labels):
                continue
            (out / (name + ".png")).write_bytes(adb("exec-out", "screencap", "-p"))
            print("Verified", name, label, flush=True)
            x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
            return str((x + right) // 2), str((y + bottom) // 2)
    raise RuntimeError(f"Missing {label} on {name}. Found {labels}")


adb("shell", "wm", "size", "1080x2520")
adb("shell", "wm", "density", "400")
adb("install", "-r", str(next(Path(".").glob("Turntable-*.apk"))))
adb("shell", "am", "start", "-W", "-n", package + "/.MainActivity")
try:
    for name, label in [("01-welcome", "Set up a table"), ("02-players", "Review table"),
                        ("03-review", "Choose a game")]:
        revision = os.environ["GITHUB_SHA"][:7] if name == "01-welcome" else None
        adb("shell", "input", "tap", *screen(name, label, revision))
    screen("04-playroom", "Checkers")
except Exception as error:
    print(f"::error::{str(error)[:1200]}", flush=True)
    (out / "failure.png").write_bytes(adb("exec-out", "screencap", "-p"))
    (out / "log.txt").write_bytes(adb("logcat", "-d", "-s", "ReactNativeJS", "AndroidRuntime"))
    raise
