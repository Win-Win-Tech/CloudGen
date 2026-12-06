#!/usr/bin/env python3
"""Build SmartPatrol CCTV ANPR + boom barrier campaign video (16:9 MP4 + VO)."""

from __future__ import annotations

import asyncio
import math
import subprocess
from pathlib import Path

import edge_tts
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "campaigns"
WORK = Path("/tmp/anpr-boom-campaign")
ARTIFACT = Path("/opt/cursor/artifacts/anpr-boom-barrier-campaign.mp4")
LOGO_PATH = ROOT / "public" / "brand" / "smartpatrol-logo.jpg"

W, H = 1920, 1080
FPS = 24
VOICE = "en-IN-NeerjaExpressiveNeural"

NAVY = (8, 28, 58)
NAVY_SOFT = (14, 42, 78)
GOLD = (212, 175, 85)
SILVER = (220, 228, 236)
WHITE = (255, 255, 255)
TEAL = (56, 168, 170)
GREEN = (46, 170, 110)
MUTED = (170, 186, 204)
RED = (210, 55, 55)

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SEGMENTS = [
    {
        "id": "open",
        "scene": "open",
        "caption": "SMART PATROL",
        "text": (
            "Smart Patrol Vehicle Management — CCTV A N P R cameras with boom barrier "
            "auto open and close for registered vehicles, by CloudGen Technologies."
        ),
    },
    {
        "id": "camera",
        "scene": "camera",
        "caption": "CCTV ANPR at the gate",
        "text": (
            "As a vehicle approaches, the gate camera reads the number plate "
            "with automatic number plate recognition."
        ),
    },
    {
        "id": "match",
        "scene": "match",
        "caption": "Registered plate matched",
        "text": (
            "Smart Patrol matches the plate against your registered vehicle list — "
            "staff fleet, residents, or approved vendors."
        ),
    },
    {
        "id": "open_barrier",
        "scene": "open_barrier",
        "caption": "Boom barrier auto open",
        "text": (
            "For allowed vehicles, the relay opens the boom barrier automatically — "
            "no manual register, no waiting at the desk."
        ),
    },
    {
        "id": "close_barrier",
        "scene": "close_barrier",
        "caption": "Auto close after passage",
        "text": (
            "After the vehicle passes, the boom closes automatically, "
            "keeping the lane secure and the log complete."
        ),
    },
    {
        "id": "reports",
        "scene": "reports",
        "caption": "Daily email to management",
        "text": (
            "Every day, Smart Patrol can email management a clear gate report — "
            "entries, exits, exceptions, and proof of control."
        ),
    },
    {
        "id": "cta",
        "scene": "cta",
        "caption": "",
        "text": (
            "Digitize your gate with CloudGen Technologies. "
            "Call plus ninety-one, eight two four eight three, five nine seven nine six, "
            "or visit cloudgen technologies dot com."
        ),
        "endcard": True,
    },
]


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), text, font=fnt)
    return box[2] - box[0], box[3] - box[1]


def center_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    y: int,
    fnt: ImageFont.FreeTypeFont,
    fill=WHITE,
    max_width: int = 1600,
) -> int:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for word in words:
        trial = f"{cur} {word}".strip()
        if text_size(draw, trial, fnt)[0] <= max_width:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    for i, line in enumerate(lines):
        tw, th = text_size(draw, line, fnt)
        draw.text(((W - tw) // 2, y + i * (th + 10)), line, font=fnt, fill=fill)
    return y + len(lines) * (text_size(draw, "Ay", fnt)[1] + 10)


def rounded_logo(size: int = 160) -> Image.Image:
    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo = logo.resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=28, fill=255)
    out = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    out.paste(logo, (0, 0), mask)
    return out


def gradient_bg() -> Image.Image:
    img = Image.new("RGB", (W, H), NAVY)
    draw = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        r = int(NAVY[0] + (NAVY_SOFT[0] - NAVY[0]) * t)
        g = int(NAVY[1] + (NAVY_SOFT[1] - NAVY[1]) * t)
        b = int(NAVY[2] + (NAVY_SOFT[2] - NAVY[2]) * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b))
    # Soft teal glow
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse([1100, -200, 2100, 700], fill=(56, 168, 170, 35))
    od.ellipse([-300, 600, 700, 1400], fill=(212, 175, 85, 22))
    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


def draw_camera(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rounded_rectangle([x, y, x + 220, y + 140], radius=18, fill=(20, 48, 78), outline=TEAL, width=4)
    draw.ellipse([x + 55, y + 25, x + 165, y + 135], fill=(12, 28, 48), outline=GOLD, width=4)
    draw.ellipse([x + 85, y + 55, x + 135, y + 105], fill=TEAL)
    draw.rectangle([x + 90, y - 40, x + 130, y], fill=MUTED)


def draw_plate(draw: ImageDraw.ImageDraw, x: int, y: int, text: str = "TN 58 AB 1234") -> None:
    draw.rounded_rectangle([x, y, x + 420, y + 110], radius=12, fill=WHITE, outline=GOLD, width=4)
    fnt = font(FONT_BOLD, 42)
    tw, th = text_size(draw, text, fnt)
    draw.text((x + (420 - tw) // 2, y + (110 - th) // 2 - 4), text, font=fnt, fill=NAVY)


def draw_barrier(draw: ImageDraw.ImageDraw, open_angle: float) -> None:
    # Pole
    draw.rectangle([340, 420, 400, 900], fill=(90, 100, 110), outline=SILVER, width=2)
    draw.ellipse([320, 380, 420, 470], fill=(70, 80, 90), outline=GOLD, width=3)
    # Arm
    length = 780
    rad = math.radians(open_angle)
    x0, y0 = 400, 420
    x1 = int(x0 + length * math.cos(rad))
    y1 = int(y0 - length * math.sin(rad))
    # Thick arm as polygon
    thickness = 28
    nx = thickness * math.sin(rad) / 2
    ny = thickness * math.cos(rad) / 2
    pts = [
        (x0 - nx, y0 - ny),
        (x0 + nx, y0 + ny),
        (x1 + nx, y1 + ny),
        (x1 - nx, y1 - ny),
    ]
    draw.polygon(pts, fill=RED)
    # Stripes
    for i in range(6):
        t0 = (i + 0.15) / 6
        t1 = (i + 0.55) / 6
        ax = x0 + (x1 - x0) * t0
        ay = y0 + (y1 - y0) * t0
        bx = x0 + (x1 - x0) * t1
        by = y0 + (y1 - y0) * t1
        draw.line([(ax, ay), (bx, by)], fill=WHITE, width=10)


def draw_car(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rounded_rectangle([x, y + 40, x + 360, y + 140], radius=30, fill=(30, 55, 85), outline=TEAL, width=3)
    draw.polygon(
        [(x + 70, y + 40), (x + 120, y - 20), (x + 250, y - 20), (x + 300, y + 40)],
        fill=(40, 70, 100),
        outline=SILVER,
    )
    draw.ellipse([x + 40, y + 110, x + 110, y + 180], fill=(20, 20, 25), outline=GOLD, width=3)
    draw.ellipse([x + 250, y + 110, x + 320, y + 180], fill=(20, 20, 25), outline=GOLD, width=3)


def scene_frame(seg: dict, progress: float) -> Image.Image:
    img = gradient_bg()
    draw = ImageDraw.Draw(img)
    scene = seg["scene"]
    caption = seg.get("caption") or ""

    # Top brand bar
    logo = rounded_logo(96)
    img.paste(logo, (56, 40), logo)
    draw.text((170, 58), "SmartPatrol", font=font(FONT_BOLD, 36), fill=WHITE)
    draw.text((170, 100), "AI-Powered Smart Patrol Solutions", font=font(FONT_REG, 20), fill=GOLD)

    if scene == "open":
        center_text(draw, "SMART PATROL", 320, font(FONT_BOLD, 84), GOLD)
        center_text(draw, "CCTV ANPR  ·  Boom Barrier Auto Open / Close", 430, font(FONT_BOLD, 40), WHITE)
        center_text(draw, "Registered vehicles only · Daily management reports", 510, font(FONT_REG, 28), SILVER)
        center_text(draw, "CloudGen Technologies", 900, font(FONT_BOLD, 28), TEAL)
    elif scene == "camera":
        draw_camera(draw, 720, 280)
        draw_car(draw, 620, 620)
        draw_plate(draw, 750, 780)
        if caption:
            center_text(draw, caption, 200, font(FONT_BOLD, 48), WHITE)
    elif scene == "match":
        draw.rounded_rectangle([460, 280, 1460, 720], radius=24, fill=(12, 34, 58), outline=GREEN, width=4)
        center_text(draw, "PLATE MATCHED", 340, font(FONT_BOLD, 52), GREEN)
        draw_plate(draw, 750, 430)
        center_text(draw, "Status: ALLOWED  ·  Registered vehicle", 600, font(FONT_BOLD, 32), WHITE)
        if caption:
            center_text(draw, caption, 200, font(FONT_BOLD, 44), GOLD)
    elif scene == "open_barrier":
        angle = 10 + 70 * min(1.0, progress * 1.2)
        draw_barrier(draw, angle)
        draw_car(draw, 980, 620)
        if caption:
            center_text(draw, caption, 160, font(FONT_BOLD, 48), WHITE)
    elif scene == "close_barrier":
        angle = 80 - 70 * min(1.0, progress * 1.2)
        draw_barrier(draw, angle)
        draw_car(draw, 1180, 620)
        if caption:
            center_text(draw, caption, 160, font(FONT_BOLD, 48), WHITE)
    elif scene == "reports":
        draw.rounded_rectangle([360, 250, 1560, 820], radius=20, fill=(255, 255, 255), outline=GOLD, width=3)
        draw.text((420, 300), "Daily gate report · Management", font=font(FONT_BOLD, 36), fill=NAVY)
        lines = [
            "• Entries (allowed): 184",
            "• Auto opens: 184",
            "• Auto closes: 184",
            "• Unknown / denied: 3  → SOS",
            "• Overstay alerts: 1",
        ]
        y = 390
        for line in lines:
            draw.text((420, y), line, font=font(FONT_REG, 34), fill=(40, 55, 75))
            y += 60
        if caption:
            center_text(draw, caption, 160, font(FONT_BOLD, 44), GOLD)
    elif scene == "cta":
        center_text(draw, "Digitize your gate with SmartPatrol", 300, font(FONT_BOLD, 48), WHITE)
        center_text(draw, "CloudGen Technologies", 400, font(FONT_BOLD, 40), GOLD)
        center_text(draw, "Mobile: +91 82483 59796", 500, font(FONT_REG, 32), SILVER)
        center_text(draw, "sales@cloudgentechnologies.com", 560, font(FONT_REG, 32), SILVER)
        center_text(draw, "www.cloudgentechnologies.com", 620, font(FONT_REG, 32), TEAL)
        center_text(
            draw,
            "Workforce · Security Ops · CCTV AI · Incident Management",
            760,
            font(FONT_REG, 26),
            MUTED,
        )

    return img


async def synthesize(text: str, out_path: Path) -> float:
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(str(out_path))
    # edge-tts writes mp3; get duration via ffprobe
    probe = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(out_path),
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return float(probe.stdout.strip())


def encode_segment(frames_dir: Path, audio: Path, out_mp4: Path, duration: float) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            str(frames_dir / "frame_%04d.jpg"),
            "-i",
            str(audio),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-shortest",
            "-t",
            f"{duration:.3f}",
            str(out_mp4),
        ],
        check=True,
        capture_output=True,
    )


async def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACT.parent.mkdir(parents=True, exist_ok=True)

    parts: list[Path] = []
    poster_saved = False

    for idx, seg in enumerate(SEGMENTS):
        audio_path = WORK / f"seg_{idx:02d}.mp3"
        duration = await synthesize(seg["text"], audio_path)
        # Pad slightly so last frame holds
        duration = max(duration + 0.25, 2.2)
        n_frames = max(int(duration * FPS), FPS)
        frames_dir = WORK / f"frames_{idx:02d}"
        frames_dir.mkdir(exist_ok=True)

        for f in range(n_frames):
            progress = f / max(n_frames - 1, 1)
            frame = scene_frame(seg, progress)
            frame_path = frames_dir / f"frame_{f:04d}.jpg"
            frame.save(frame_path, quality=92)
            if not poster_saved and idx == 0 and f == 0:
                poster = OUT_DIR / "anpr-boom-barrier-campaign-poster.jpg"
                frame.save(poster, quality=92)
                poster_saved = True

        part = WORK / f"part_{idx:02d}.mp4"
        encode_segment(frames_dir, audio_path, part, duration)
        parts.append(part)
        print(f"segment {idx} {seg['id']}: {duration:.1f}s")

    concat_list = WORK / "concat.txt"
    concat_list.write_text("".join(f"file '{p}'\n" for p in parts))
    final_tmp = WORK / "final.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-c",
            "copy",
            str(final_tmp),
        ],
        check=True,
        capture_output=True,
    )

    out_public = OUT_DIR / "anpr-boom-barrier-campaign.mp4"
    out_public.write_bytes(final_tmp.read_bytes())
    ARTIFACT.write_bytes(final_tmp.read_bytes())
    print(f"wrote {out_public}")
    print(f"wrote {ARTIFACT}")


if __name__ == "__main__":
    asyncio.run(main())
