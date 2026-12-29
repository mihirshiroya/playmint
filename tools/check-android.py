"""Exercise the signed APK on a fresh Android emulator without Metro."""
import os
import hashlib
from PIL import Image, ImageChops
from io import BytesIO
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


def blade_preview():
    # UIAutomator waits for accessibility events to go idle. An animated
    # target can time out a dump and leave the previous screen's XML behind.
    # Verify the actual playfield and movement instead.
    def capture():
        png = adb("exec-out", "screencap", "-p")
        return png, Image.open(BytesIO(png)).convert("RGB").resize((108, 252))

    for attempt in range(3):
        x, y = screen("08-arcade", "Blade Spin", "Sumo Clash")
        adb("shell", "input", "tap", x, y)
        time.sleep(1.5)
        png, first = capture()
        pixels = list(first.getdata())
        teal = sum(r < 65 and g > r + 22 and b > r + 22 for r,g,b in pixels)
        wood = sum(r > 165 and g > 85 and r > b + 65 for r,g,b in pixels)
        if teal > len(pixels) * 0.30:
            if wood < len(pixels) * 0.035:
                raise RuntimeError(f"Blade arena loaded without wooden target ({teal}, {wood})")
            (out / "09-blade.png").write_bytes(png)
            for _ in range(4):
                time.sleep(0.35)
                _, second = capture()
                diff = ImageChops.difference(first, second).crop((5, 58, 103, 176))
                if sum(max(c) > 18 for c in diff.getdata()) > 100:
                    adb("shell", "input", "tap", "540", "1200")
                    time.sleep(0.32)
                    (out / "10-impact.png").write_bytes(adb("exec-out", "screencap", "-p"))
                    print("Verified Blade Spin target and rotation", flush=True)
                    return
            raise RuntimeError("Blade Spin target is stationary")
    raise RuntimeError(f"Blade Spin did not open ({teal}, {wood})")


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
    adb("shell", "input", "tap", *screen("04-playroom", "Chess", "Checkers"))
    adb("shell", "input", "tap", *screen("04a-chess", "e2 White pawn"))
    adb("shell", "input", "tap", *screen("04b-selected", "e4"))
    adb("shell", "input", "tap", *screen("04c-opening", "Match options", "e4 White pawn"))
    adb("shell", "input", "tap", *screen("04d-menu", "Leave match"))
    adb("shell", "input", "tap", *screen("04e-games", "Sumo Clash", "Checkers"))
    adb("shell", "input", "tap", *screen("05-sumo", "Start bout"))
    adb("shell", "input", "tap", *screen("06-bout", "Pause game"))
    adb("shell", "input", "tap", *screen("07-pause", "Leave match"))
    blade_preview()
except Exception as error:
    print(f"::error::{str(error)[:1200]}", flush=True)
    (out / "failure.png").write_bytes(adb("exec-out", "screencap", "-p"))
    (out / "log.txt").write_bytes(adb("logcat", "-d", "-s", "ReactNativeJS", "AndroidRuntime"))
    raise
