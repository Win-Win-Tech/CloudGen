#!/usr/bin/env python3
"""Build the face biometric attendance campaign as scene images with the original voice-over."""

from __future__ import annotations

import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "scripts" / "campaign-assets"
OUT = ROOT / "public" / "campaigns" / "face-biometric-attendance-campaign.mp4"
POSTER = ROOT / "public" / "campaigns" / "face-biometric-attendance-campaign-poster.jpg"
AUDIO_SOURCE = Path("/tmp/campaign-video-backup/face-biometric-attendance-campaign.mp4")
WORK = Path("/tmp/face-attendance-campaign")
LOGO_PATH = ROOT / "public" / "brand" / "smartpatrol-logo.jpg"

W, H = 1920, 1080
FPS = 24
NAVY = (8, 28, 58)
GOLD = (212, 175, 85)
WHITE = (255, 255, 255)
TEAL = (56, 168, 170)
SILVER = (220, 228, 236)
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SCENES = [
    (0.00, 3.10, "presenter-walking.jpg", "Face biometric attendance", "in", False),
    (3.10, 13.50, "presenter-walking.jpg", "Guards app face attendance", "out", False),
    (13.50, 22.70, "guard-punch.jpg", "Open the app and punch with your face", "in", False),
    (22.70, 34.00, "presenter-demo-phone.jpg", "Liveness and geofence checks", "in", False),
    (34.00, 42.90, "supervisor.jpg", "Live attendance for supervisors", "out", False),
    (42.90, 49.90, "guard-punch.jpg", "Replace paper registers", "in", False),
    (49.90, 66.40, "presenter-walking.jpg", "", "still", True),
]


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def load_cover(path: Path) -> Image.Image:
    img = Image.open(path).convert("RGB")
    scale = max(W / img.width, H / img.height)
    img = img.resize(
        (math.ceil(img.width * scale), math.ceil(img.height * scale)),
        Image.Resampling.LANCZOS,
    )
    left = (img.width - W) // 2
    top = (img.height - H) // 2
    return img.crop((left, top, left + W, top + H))


def ken_burns(base: Image.Image, progress: float, mode: str) -> Image.Image:
    if mode == "still":
        scale = 1.06
    elif mode == "in":
        scale = 1.0 + 0.10 * progress
    else:
        scale = 1.10 - 0.10 * progress
    sw, sh = int(W * scale), int(H * scale)
    zoomed = base.resize((sw, sh), Image.Resampling.LANCZOS)
    left = (sw - W) // 2
    top = (sh - H) // 2
    if mode == "in":
        left = max(0, min(sw - W, left + int(36 * progress)))
    return zoomed.crop((left, top, left + W, top + H))


def center_text(draw: ImageDraw.ImageDraw, text: str, y: int, fnt: ImageFont.FreeTypeFont, fill) -> None:
    box = draw.textbbox((0, 0), text, font=fnt)
    draw.text(((W - (box[2] - box[0])) // 2, y), text, font=fnt, fill=fill)


def draw_caption(img: Image.Image, caption: str) -> Image.Image:
    if not caption:
        return img
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rectangle([0, H - 150, W, H], fill=(8, 28, 58, 205))
    out = Image.alpha_composite(img.convert("RGBA"), overlay)
    draw = ImageDraw.Draw(out)
    center_text(draw, caption, H - 100, font(FONT_BOLD, 40), WHITE)
    draw.rectangle([W // 2 - 80, H - 128, W // 2 + 80, H - 122], fill=GOLD)
    return out.convert("RGB")


def draw_endcard(base: Image.Image) -> Image.Image:
    img = ImageEnhance.Brightness(base).enhance(0.28)
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 175))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(img)
    logo = Image.open(LOGO_PATH).convert("RGBA").resize((120, 120), Image.Resampling.LANCZOS)
    img.paste(logo, ((W - 120) // 2, 130), logo)
    center_text(draw, "SmartPatrol", 280, font(FONT_BOLD, 64), WHITE)
    center_text(draw, "Powered by CloudGen Technologies", 370, font(FONT_BOLD, 32), TEAL)
    center_text(draw, "Face Biometric Attendance", 430, font(FONT_REG, 28), GOLD)
    y = 530
    for line, fill, bold, size in (
        ("Mobile: +91 82483 59796", SILVER, False, 28),
        ("Email: sales@cloudgentechnologies.com", SILVER, False, 28),
        ("www.cloudgentechnologies.com", SILVER, False, 28),
        ("Book a demo today", GOLD, True, 36),
    ):
        center_text(draw, line, y, font(FONT_BOLD if bold else FONT_REG, size), fill)
        y += 50
    return img


def scene_at(time: float) -> tuple:
    for scene in SCENES:
        if scene[0] <= time < scene[1]:
            return scene
    return SCENES[-1]


def render_frame(covers: dict[str, Image.Image], time: float) -> Image.Image:
    start, end, name, caption, zoom, endcard = scene_at(time)
    progress = 0.0 if end <= start else min(1.0, (time - start) / (end - start))
    frame = ken_burns(covers[name], progress, zoom)
    if endcard:
        return draw_endcard(frame)
    frame = ImageEnhance.Brightness(frame).enhance(0.94)
    frame = draw_caption(frame, caption)
    draw = ImageDraw.Draw(frame)
    draw.rectangle([40, 36, 520, 88], fill=NAVY)
    draw.text((56, 48), "SmartPatrol · Guards App", font=font(FONT_BOLD, 22), fill=GOLD)
    return frame


def main() -> None:
    if not AUDIO_SOURCE.exists():
        raise FileNotFoundError(AUDIO_SOURCE)
    frames_dir = WORK / "frames"
    if frames_dir.exists():
        for path in frames_dir.glob("*.jpg"):
            path.unlink()
    frames_dir.mkdir(parents=True, exist_ok=True)
    covers = {name: load_cover(ASSETS / name) for name in {scene[2] for scene in SCENES}}
    duration = 66.30
    count = int(round(duration * FPS))
    for index in range(count):
        frame = render_frame(covers, index / FPS)
        frame.save(frames_dir / f"frame_{index:05d}.jpg", quality=88)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            str(frames_dir / "frame_%05d.jpg"),
            "-i",
            str(AUDIO_SOURCE),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "copy",
            "-shortest",
            "-movflags",
            "+faststart",
            str(OUT),
        ],
        check=True,
    )
    subprocess.run(
        ["ffmpeg", "-y", "-ss", "14.2", "-i", str(OUT), "-frames:v", "1", str(POSTER)],
        check=True,
        capture_output=True,
    )
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
