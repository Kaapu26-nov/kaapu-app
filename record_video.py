#!/usr/bin/env python3
"""
KAAPU Prototype Video Generator
Captures automated walkthrough of the live application at http://localhost:8000
and renders a video file (MP4 and GIF).
"""

import os
import time
import subprocess
import shutil
from PIL import Image
import imageio

FRAMES_DIR = "/tmp/kaapu_video_frames"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUTPUT_MP4 = "/Users/ramaswamy.s/Downloads/New project/kaapu_working_demo.mp4"
OUTPUT_GIF = "/Users/ramaswamy.s/Downloads/New project/kaapu_working_demo.gif"

# Clean frames dir
if os.path.exists(FRAMES_DIR):
    shutil.rmtree(FRAMES_DIR)
os.makedirs(FRAMES_DIR, exist_ok=True)

# Tour script scenario (step hash, duration in seconds, descriptive label)
SCENARIOS = [
    ("home", 2.5, "1. Map Home — Street-level OpenStreetMap with corroborated red markers"),
    ("marker", 3.0, "2. Pin Inspection — Street details drawer (Level 3/5, coarse time)"),
    ("picker", 2.5, "3. Tap 1 — Floating '+ Report' button opens 12-offence sheet"),
    ("halo", 2.5, "4. Tap 2 — Offence tap triggers the protective Copper Halo ring"),
    ("after_report", 2.0, "5. Discretion — Picker closes instantly with zero trace on device"),
    ("uk", 3.0, "6. Region Switch — Toggles to UK (999) with London Camden map"),
    ("learn", 3.0, "7. Learn Section — 4 community guidelines for safe reporting"),
    ("exit", 2.5, "8. Discreet Exit — Instantly disguises app as neutral weather screen")
]

print("🎥 Capturing frames from http://localhost:8000...")
captured_images = []

for idx, (step, duration, label) in enumerate(SCENARIOS):
    img_path = os.path.join(FRAMES_DIR, f"frame_{idx:02d}.png")
    url = f"http://localhost:8000/#step={step}"
    
    cmd = [
        CHROME_BIN,
        "--headless=new",
        "--hide-scrollbars",
        "--window-size=1080,920",
        f"--screenshot={img_path}",
        "--virtual-time-budget=2000",
        url
    ]
    
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    if os.path.exists(img_path):
        print(f"  ✓ Captured [{label}]")
        im = Image.open(img_path).convert('RGB')
        captured_images.append((im, duration))
    else:
        print(f"  ✗ Failed to capture step: {step}")

import numpy as np

# Compile into MP4 at 30 fps
FPS = 30
print(f"\n🎬 Rendering {OUTPUT_MP4} at {FPS} FPS...")
writer = imageio.get_writer(OUTPUT_MP4, fps=FPS, codec='libx264', quality=8)

for img, duration in captured_images:
    arr = np.array(img)
    num_frames = int(duration * FPS)
    for _ in range(num_frames):
        writer.append_data(arr)

writer.close()
print(f"✅ Video created: {OUTPUT_MP4} ({os.path.getsize(OUTPUT_MP4) / 1024:.1f} KB)")

# Also compile animated GIF (at 2 fps for lightweight sharing)
print(f"\n🎞️ Rendering animated GIF: {OUTPUT_GIF}...")
gif_frames = []
for img, duration in captured_images:
    # Resize slightly for crisp, lightweight GIF
    resized = img.resize((720, 613), Image.Resampling.LANCZOS)
    gif_frames.append(resized)

gif_frames[0].save(
    OUTPUT_GIF,
    save_all=True,
    append_images=gif_frames[1:],
    duration=[int(dur * 1000) for _, dur in captured_images],
    loop=0
)
print(f"✅ GIF created: {OUTPUT_GIF} ({os.path.getsize(OUTPUT_GIF) / 1024:.1f} KB)")
