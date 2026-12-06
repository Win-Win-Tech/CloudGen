#!/usr/bin/env python3
"""Build rotating daily ANPR Facebook videos (short MP4 + poster per day theme).

These are pre-rendered assets Meta can fetch via file_url at 16:15 IST.
Regenerate anytime; the cron rotates and posts today's video.
"""

from __future__ import annotations

import asyncio
import math
import subprocess
from pathlib import Path

import edge_tts
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "campaigns" / "anpr-daily-videos"
WORK = Path("/tmp/anpr-daily-videos")
LOGO = ROOT / "public" / "brand" / "smartpatrol-logo.jpg"

W, H = 1280, 720
FPS = 24
VOICE = "en-IN-NeerjaExpressiveNeural"

NAVY = (8, 28, 58)
NAVY_SOFT = (14, 42, 78)
GOLD = (212, 175, 85)
WHITE = (255, 255, 255)
TEAL = (56, 168, 170)
SILVER = (220, 228, 236)
GREEN = (46, 170, 110)
RED = (210, 55, 55)
MUTED = (170, 186, 204)

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# Keep ids/order aligned with lib/anprCampaignDaily.ts
VIDEOS = [
    {
        "id": "01-anpr-open-close",
        "title": "CCTV ANPR + Boom Barrier",
        "hook": "Registered vehicles. Hands-free gates.",
        "segments": [
            {
                "scene": "open",
                "caption": "SMART PATROL",
                "text": "Smart Patrol Vehicle — CCTV A N P R with boom barrier auto open and close for registered vehicles.",
            },
            {
                "scene": "camera",
                "caption": "CCTV ANPR at the gate",
                "text": "Gate cameras read the number plate as the vehicle approaches.",
            },
            {
                "scene": "open_barrier",
                "caption": "Auto open for registered plates",
                "text": "Allowed vehicles open the boom automatically — then the barrier closes after passage.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "CloudGen Technologies. Digitize your gate with Smart Patrol.",
            },
        ],
    },
    {
        "id": "02-plate-match",
        "title": "Plate match → boom open",
        "hook": "From plate read to barrier open — in seconds.",
        "segments": [
            {
                "scene": "camera",
                "caption": "Plate read",
                "text": "A vehicle approaches. The camera captures the number plate.",
            },
            {
                "scene": "match",
                "caption": "Registered plate matched",
                "text": "Smart Patrol matches the plate against your registered vehicle list.",
            },
            {
                "scene": "open_barrier",
                "caption": "Boom opens",
                "text": "Match confirmed — the boom opens in seconds for trusted vehicles.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "See Smart Patrol Vehicle by CloudGen Technologies.",
            },
        ],
    },
    {
        "id": "03-daily-report",
        "title": "Daily gate proof for management",
        "hook": "Management sees every gate day — without chasing paper.",
        "segments": [
            {
                "scene": "open_barrier",
                "caption": "Every entry logged",
                "text": "Every auto open and close is logged — no paper chase at the desk.",
            },
            {
                "scene": "reports",
                "caption": "Daily email to management",
                "text": "Each day, management can receive a clear gate report with entries and exceptions.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "Proof of control, delivered daily — CloudGen Smart Patrol.",
            },
        ],
    },
    {
        "id": "04-factory-campus",
        "title": "Factory & campus ANPR lanes",
        "hook": "Busy main lanes deserve camera-first ANPR.",
        "segments": [
            {
                "scene": "open",
                "caption": "Busy main gates",
                "text": "Factories and campuses need fast, camera-first vehicle control.",
            },
            {
                "scene": "camera",
                "caption": "CCTV ANPR on the main lane",
                "text": "Fixed CCTV A N P R handles the busy main lane without slowing traffic.",
            },
            {
                "scene": "open_barrier",
                "caption": "Fleet and staff vehicles",
                "text": "Registered fleet and staff plates open the boom — then it closes securely.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "Smart Patrol Vehicle for multi-site operations — CloudGen Technologies.",
            },
        ],
    },
    {
        "id": "05-sos-lists",
        "title": "Whitelist open · Blacklist SOS",
        "hook": "Allow the right plates. Alert on the rest.",
        "segments": [
            {
                "scene": "match",
                "caption": "Whitelist — priority open",
                "text": "Whitelisted plates get priority boom open with a clear digital trail.",
            },
            {
                "scene": "sos",
                "caption": "Blacklist — SOS alert",
                "text": "Blacklisted plates can keep the boom down and trigger an S O S to supervisors.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "Trusted in. Risky out. Smart Patrol Vehicle by CloudGen.",
            },
        ],
    },
    {
        "id": "06-no-paper",
        "title": "Replace paper vehicle registers",
        "hook": "Stop writing plate numbers by hand.",
        "segments": [
            {
                "scene": "paper",
                "caption": "Paper registers miss cars",
                "text": "Handwritten vehicle registers miss cars and slow the gate.",
            },
            {
                "scene": "camera",
                "caption": "Camera + boom automation",
                "text": "Smart Patrol reads plates, opens and closes the boom, and keeps a clean log.",
            },
            {
                "scene": "reports",
                "caption": "Digital proof",
                "text": "Management gets digital proof instead of chasing clipboards.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "Replace paper at the gate — CloudGen Technologies.",
            },
        ],
    },
    {
        "id": "07-overstay-alerts",
        "title": "Check-in, check-out & overstay",
        "hook": "Know who is still inside the gate.",
        "segments": [
            {
                "scene": "open_barrier",
                "caption": "Check-in on entry",
                "text": "Vehicles check in when the plate is read and the boom opens.",
            },
            {
                "scene": "close_barrier",
                "caption": "Check-out on exit",
                "text": "On exit, check-out closes the visit so the site stays accountable.",
            },
            {
                "scene": "reports",
                "caption": "Overstay alerts",
                "text": "Overstay rules flag vehicles that remain beyond allowed time.",
            },
            {
                "scene": "cta",
                "caption": "",
                "text": "ANPR gates with overstay control — Smart Patrol by CloudGen.",
            },
        ],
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
    max_width: int = 1100,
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
        draw.text(((W - tw) // 2, y + i * (th + 8)), line, font=fnt, fill=fill)
    return y + len(lines) * (text_size(draw, "Ay", fnt)[1] + 8)


def gradient_bg() -> Image.Image:
    img = Image.new("RGB", (W, H), NAVY)
    draw = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        r = int(NAVY[0] + (NAVY_SOFT[0] - NAVY[0]) * t)
        g = int(NAVY[1] + (NAVY_SOFT[1] - NAVY[1]) * t)
        b = int(NAVY[2] + (NAVY_SOFT[2] - NAVY[2]) * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b))
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse([800, -160, 1500, 420], fill=(56, 168, 170, 36))
    od.ellipse([-200, 420, 500, 980], fill=(212, 175, 85, 22))
    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


def paste_logo(img: Image.Image, size: int = 72) -> None:
    logo = Image.open(LOGO).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=16, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(logo, (0, 0), mask)
    img.paste(out, (36, 28), out)


def draw_camera(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rounded_rectangle([x, y, x + 170, y + 110], radius=14, fill=(20, 48, 78), outline=TEAL, width=3)
    draw.ellipse([x + 35, y + 16, x + 135, y + 100], fill=(12, 28, 48), outline=GOLD, width=3)
    draw.ellipse([x + 62, y + 42, x + 108, y + 88], fill=TEAL)
    draw.rectangle([x + 70, y - 30, x + 100, y], fill=MUTED)


def draw_plate(draw: ImageDraw.ImageDraw, x: int, y: int, text: str = "TN 58 AB 1234") -> None:
    draw.rounded_rectangle([x, y, x + 360, y + 90], radius=10, fill=WHITE, outline=GOLD, width=3)
    fnt = font(FONT_BOLD, 34)
    tw, th = text_size(draw, text, fnt)
    draw.text((x + (360 - tw) // 2, y + (90 - th) // 2 - 2), text, font=fnt, fill=NAVY)


def draw_barrier(draw: ImageDraw.ImageDraw, open_angle: float) -> None:
    draw.rectangle([180, 320, 230, 620], fill=(90, 100, 110), outline=SILVER, width=2)
    draw.ellipse([160, 285, 250, 360], fill=(70, 80, 90), outline=GOLD, width=3)
    length = 520
    rad = math.radians(open_angle)
    x0, y0 = 230, 320
    x1 = int(x0 + length * math.cos(rad))
    y1 = int(y0 - length * math.sin(rad))
    thickness = 20
    nx = thickness * math.sin(rad) / 2
    ny = thickness * math.cos(rad) / 2
    pts = [(x0 - nx, y0 - ny), (x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny)]
    draw.polygon(pts, fill=RED)


def draw_car(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rounded_rectangle([x, y + 24, x + 280, y + 110], radius=22, fill=(30, 55, 85), outline=TEAL, width=3)
    draw.polygon(
        [(x + 50, y + 24), (x + 95, y - 18), (x + 195, y - 18), (x + 235, y + 24)],
        fill=(40, 70, 100),
        outline=SILVER,
    )
    draw.ellipse([x + 30, y + 88, x + 85, y + 140], fill=(20, 20, 25), outline=GOLD, width=3)
    draw.ellipse([x + 190, y + 88, x + 245, y + 140], fill=(20, 20, 25), outline=GOLD, width=3)


def scene_frame(scene: str, caption: str, progress: float, title: str) -> Image.Image:
    img = gradient_bg()
    draw = ImageDraw.Draw(img)
    paste_logo(img)
    draw.text((126, 40), "SmartPatrol", font=font(FONT_BOLD, 28), fill=WHITE)
    draw.text((126, 74), title[:48], font=font(FONT_REG, 16), fill=GOLD)

    if scene == "open":
        center_text(draw, "SMART PATROL", 220, font(FONT_BOLD, 56), GOLD)
        center_text(draw, "CCTV ANPR  ·  Boom auto open / close", 300, font(FONT_BOLD, 28), WHITE)
        center_text(draw, "Registered vehicles only", 360, font(FONT_REG, 24), SILVER)
    elif scene == "camera":
        draw_camera(draw, 555, 180)
        draw_car(draw, 500, 400)
        draw_plate(draw, 460, 560)
    elif scene == "match":
        draw.rounded_rectangle([260, 160, 1020, 480], radius=20, fill=(12, 34, 58), outline=GREEN, width=4)
        center_text(draw, "PLATE MATCHED", 220, font(FONT_BOLD, 42), GREEN)
        draw_plate(draw, 460, 300)
        center_text(draw, "ALLOWED · Registered vehicle", 420, font(FONT_BOLD, 24), WHITE)
    elif scene == "open_barrier":
        draw_barrier(draw, 10 + 70 * min(1.0, progress * 1.2))
        draw_car(draw, 720, 420)
    elif scene == "close_barrier":
        draw_barrier(draw, 80 - 70 * min(1.0, progress * 1.2))
        draw_car(draw, 820, 420)
    elif scene == "reports":
        draw.rounded_rectangle([220, 150, 1060, 500], radius=16, fill=WHITE, outline=GOLD, width=3)
        draw.text((280, 190), "Daily gate report · Management", font=font(FONT_BOLD, 28), fill=NAVY)
        for i, line in enumerate(
            ["• Entries allowed: 184", "• Auto opens / closes: 184", "• Denied → SOS: 3", "• Overstay: 1"]
        ):
            draw.text((280, 260 + i * 45), line, font=font(FONT_REG, 26), fill=(40, 55, 75))
    elif scene == "sos":
        draw.rounded_rectangle([160, 180, 560, 420], radius=16, fill=(12, 50, 40), outline=GREEN, width=4)
        center_text(draw, "WHITELIST", 240, font(FONT_BOLD, 32), GREEN, max_width=360)
        center_text(draw, "Boom OPEN", 300, font(FONT_REG, 24), WHITE, max_width=360)
        draw.rounded_rectangle([720, 180, 1120, 420], radius=16, fill=(60, 20, 28), outline=RED, width=4)
        fnt = font(FONT_BOLD, 32)
        tw, _ = text_size(draw, "BLACKLIST", fnt)
        draw.text((720 + (400 - tw) // 2, 240), "BLACKLIST", font=fnt, fill=RED)
        fnt2 = font(FONT_REG, 24)
        tw2, _ = text_size(draw, "SOS ALERT", fnt2)
        draw.text((720 + (400 - tw2) // 2, 300), "SOS ALERT", font=fnt2, fill=WHITE)
    elif scene == "paper":
        draw.rounded_rectangle([140, 160, 560, 480], radius=10, fill=(245, 240, 230), outline=(180, 160, 140), width=3)
        draw.text((180, 200), "Paper register", font=font(FONT_BOLD, 26), fill=(120, 80, 60))
        for i, line in enumerate(["TN..??", "Missing time", "No proof"]):
            draw.text((180, 270 + i * 45), f"• {line}", font=font(FONT_REG, 24), fill=(90, 70, 55))
        draw.rounded_rectangle([720, 160, 1140, 480], radius=14, fill=(12, 34, 58), outline=TEAL, width=4)
        draw.text((760, 200), "SmartPatrol log", font=font(FONT_BOLD, 26), fill=TEAL)
        for i, line in enumerate(["TN 58 AB 1234", "Auto open 09:12", "Emailed to management"]):
            draw.text((760, 270 + i * 45), f"• {line}", font=font(FONT_REG, 24), fill=WHITE)
    elif scene == "cta":
        center_text(draw, "CloudGen Technologies", 240, font(FONT_BOLD, 40), GOLD)
        center_text(draw, "SmartPatrol | AI-Powered Smart Patrol Solutions", 320, font(FONT_REG, 24), WHITE)
        center_text(draw, "+91 82483 59796  ·  cloudgentechnologies.com", 400, font(FONT_REG, 22), SILVER)

    if caption:
        center_text(draw, caption, 620, font(FONT_BOLD, 30), GOLD)
    return img


async def synthesize(text: str, out_path: Path) -> float:
    await edge_tts.Communicate(text, VOICE).save(str(out_path))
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


async def build_one(video: dict) -> None:
    vid_id = video["id"]
    title = video["title"]
    work = WORK / vid_id
    work.mkdir(parents=True, exist_ok=True)
    parts: list[Path] = []
    poster_saved = False

    for idx, seg in enumerate(video["segments"]):
        audio = work / f"a{idx:02d}.mp3"
        duration = max(await synthesize(seg["text"], audio) + 0.2, 2.0)
        n_frames = max(int(duration * FPS), FPS)
        frames = work / f"f{idx:02d}"
        frames.mkdir(exist_ok=True)
        for f in range(n_frames):
            progress = f / max(n_frames - 1, 1)
            frame = scene_frame(seg["scene"], seg.get("caption") or "", progress, title)
            frame.save(frames / f"frame_{f:04d}.jpg", quality=90)
            if not poster_saved and idx == 0 and f == 8:
                frame.save(OUT / f"{vid_id}-poster.jpg", quality=92)
                poster_saved = True
        part = work / f"p{idx:02d}.mp4"
        encode_segment(frames, audio, part, duration)
        parts.append(part)

    concat = work / "concat.txt"
    concat.write_text("".join(f"file '{p}'\n" for p in parts))
    final_tmp = work / "final.mp4"
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat), "-c", "copy", str(final_tmp)],
        check=True,
        capture_output=True,
    )
    out = OUT / f"{vid_id}.mp4"
    out.write_bytes(final_tmp.read_bytes())
    print(f"wrote {out}")


async def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)
    for video in VIDEOS:
        await build_one(video)
    (OUT / "README.txt").write_text(
        "Rotating daily ANPR Facebook videos. Order matches lib/anprCampaignDaily.ts.\n"
        + "\n".join(v["id"] for v in VIDEOS)
        + "\n"
    )


if __name__ == "__main__":
    asyncio.run(main())
