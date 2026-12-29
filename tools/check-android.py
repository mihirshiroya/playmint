"""Exercise the signed APK on a fresh Android emulator without Metro."""
import os
import hashlib
from PIL import Image
from pathlib import Path
import re
from subprocess import check_output
import time
import xml.etree.ElementTree as ET

out = Path("android-screens")
out.mkdir(exist_ok=True)
package = "com.mihirshiroya.playmint.preview"

# Sample the top gradient below the status bar. A beige layout must fail
# even if its accessibility text matches the redesigned screens.
tints = {
    "01-welcome": (255, 248, 78),
    "02-players": (203, 255, 76),
    "03-review": (96, 165, 255),
    "04-playroom": (203, 255, 76),
}


def check_theme(name, path):
    with Image.open(path) as image:
        width, height = image.size
        top = image.crop((0, height // 20, width, height // 5)).convert("RGB")
        samples = list(top.resize((80, 30)).getdata())
        matches = sum(max(abs(a - b) for a, b in zip(pixel, tints[name])) < 48
                      for pixel in samples)
        if matches < len(samples) * 0.30:
            raise RuntimeError(f"Unexpected startup theme on {name}: {matches} matching pixels")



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
            if name in tints:
                check_theme(name, out / (name + ".png"))
            print("Verified", name, label, flush=True)
            x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
            return str((x + right) // 2), str((y + bottom) // 2)
    raise RuntimeError(f"Missing {label} on {name}. Found {labels}")


adb("shell", "wm", "size", "1080x2520")
adb("shell", "wm", "density", "400")
apk, = Path(".").glob("Turntable-*.apk")
adb("install", "-r", str(apk))
installed = adb("shell", "pm", "path", package).decode().strip().removeprefix("package:")
digest = hashlib.sha256(apk.read_bytes()).hexdigest()
if not installed or not adb("shell", "sha256sum", installed).decode().startswith(digest):
    raise RuntimeError("Installed package does not match the output APK")
(out / "build.txt").write_text(f"{os.environ['GITHUB_SHA']}\n{digest}  {apk.name}\n")
adb("shell", "am", "start", "-W", "-n", package + "/.MainActivity")
try:
    for name, label in [("01-welcome", "Set up a table"), ("02-players", "Review table"),
                        ("03-review", "Choose a game")]:
        revision = os.environ["GITHUB_SHA"][:7] if name == "01-welcome" else None
        adb("shell", "input", "tap", *screen(name, label, revision))
    adb("shell", "input", "tap", *screen("04-playroom", "Sumo Clash", "Checkers"))
    adb("shell", "input", "tap", *screen("05-sumo", "Start bout"))
    adb("shell", "input", "tap", *screen("06-bout", "Pause game"))
    adb("shell", "input", "tap", *screen("07-pause", "Leave match"))
    adb("shell", "input", "tap", *screen("08-arcade", "Blade Spin"))
    adb("shell", "input", "tap", *screen("09-blade", "Throw knife"))
    time.sleep(0.45)
    (out / "10-impact.png").write_bytes(adb("exec-out", "screencap", "-p"))
except Exception as error:
    print(f"::error::{str(error)[:1200]}", flush=True)
    (out / "failure.png").write_bytes(adb("exec-out", "screencap", "-p"))
    (out / "log.txt").write_bytes(adb("logcat", "-d", "-s", "ReactNativeJS", "AndroidRuntime"))
    raise
