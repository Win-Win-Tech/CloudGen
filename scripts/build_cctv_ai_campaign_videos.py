#!/usr/bin/env python3
"""Build CCTV AI surveillance campaign videos (16:9 MP4 + voice-over)."""

from __future__ import annotations

import asyncio
import math
import subprocess
from pathlib import Path

import edge_tts
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "campaigns"
WORK = Path("/tmp/cctv-ai-campaigns")
LOGO_PATH = ROOT / "public" / "brand" / "smartpatrol-logo.jpg"

W, H = 1920, 1080
FPS = 24
VOICE = "en-IN-NeerjaExpressiveNeural"

NAVY = (8, 28, 58)
GOLD = (212, 175, 85)
SILVER = (220, 228, 236)
WHITE = (255, 255, 255)
TEAL = (56, 168, 170)
GREEN = (46, 170, 110)
MUTED = (170, 186, 204)
RED = (210, 55, 55)

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

CAMPAIGNS = [
    {
        "slug": "people-incident-sos",
        "title": "People incident SOS",
        "flow": "CCTV  →  Shouting / Fighting / Falling  →  SOS",
        "scene": "incident",
        "lines": [
            "Smart Patrol CCTV AI surveillance, by CloudGen Technologies. This campaign watches for people shouting, fighting, or falling, then triggers SOS alerts.",
            "Fixed cameras cover lobbies, corridors, yards, and common areas where an incident usually starts.",
            "Vision AI looks for shouting, a physical altercation, or a person falling to the ground.",
            "When that happens, supervisors and the control room receive an SOS alert with the camera, time, and location.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "CCTV AI Surveillance",
            "Cameras watch the zone",
            "Shouting, fighting, or a fall",
            "SOS alert to security",
            "",
        ],
    },
    {
        "slug": "people-demographics-sos",
        "title": "People count and demographics SOS",
        "flow": "CCTV  →  Count / Gender / Age  →  SOS",
        "scene": "demographics",
        "lines": [
            "Smart Patrol CCTV AI counts people, gender, and age bands, then triggers SOS alerts when a site rule is crossed.",
            "Cameras at gates, lobbies, and busy floors produce a live people count.",
            "Vision AI tallies occupancy, gender count, and age segregation for operations teams.",
            "Overcrowding, after-hours presence, or a restricted-zone rule raises an SOS alert.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "People count and demographics",
            "Live occupancy from CCTV",
            "Gender count and age bands",
            "Threshold crossed · SOS alert",
            "",
        ],
    },
    {
        "slug": "vehicle-overspeed-sos",
        "title": "Vehicle overspeed SOS",
        "flow": "CCTV  →  Vehicle Count  →  Overspeed  →  SOS",
        "scene": "overspeed",
        "lines": [
            "Smart Patrol CCTV AI counts vehicles, detects overspeed, and triggers SOS alerts.",
            "Gate and internal-road cameras observe approaching and passing vehicles.",
            "Vision AI logs vehicle volume, then checks speed against the site limit.",
            "A vehicle above the campus, plant, or society limit raises an SOS with camera, time, and lane.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "Vehicle count and overspeed",
            "Cameras cover the lane",
            "Count vehicles, estimate speed",
            "Overspeed · SOS alert",
            "",
        ],
    },
    {
        "slug": "anpr-extract-sos",
        "title": "ANPR plate extract SOS",
        "flow": "CCTV  →  Number Plate Extract  →  SOS",
        "scene": "anpr",
        "lines": [
            "Smart Patrol CCTV AI extracts vehicle number plates and triggers SOS alerts for exception plates.",
            "Gate cameras capture the plate as the vehicle reaches the lane.",
            "Automatic number plate recognition reads the registration and stores the plate, time, and camera.",
            "A blacklist, unknown, or watch-list plate raises an SOS for the security desk.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "Vehicle number plate extract",
            "CCTV captures the lane",
            "ANPR reads the plate",
            "Exception plate · SOS alert",
            "",
        ],
    },
    {
        "slug": "vehicle-count-sos",
        "title": "Vehicle count SOS",
        "flow": "CCTV  →  Vehicle Count  →  SOS",
        "scene": "vehicle-count",
        "lines": [
            "Smart Patrol CCTV AI counts vehicles at gates, yards, and parking, then triggers SOS alerts.",
            "Cameras watch gates, ramps, yards, and parking aisles.",
            "Vision AI keeps a live count by zone, direction, and time.",
            "A capacity breach, or unexpected movement outside operating hours, raises an SOS alert.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "Vehicle count SOS",
            "Cameras cover the count line",
            "Live count by zone",
            "Capacity or after-hours · SOS",
            "",
        ],
    },
    {
        "slug": "table-cleanliness-sos",
        "title": "Table cleanliness SOS",
        "flow": "CCTV  →  Table not Clean  →  SOS",
        "scene": "table",
        "lines": [
            "Smart Patrol CCTV AI watches restaurant tables and triggers an SOS when a table stays unclean.",
            "Dining-floor cameras observe tables, aisles, and service stations.",
            "Vision AI flags uncleared plates, leftover items, or a table that was not reset.",
            "If the table stays unclean past the service window, floor supervisors receive an SOS with the zone and time.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "Restaurant table cleanliness",
            "Cameras cover the dining floor",
            "Uncleared table detected",
            "Table not clean · SOS alert",
            "",
        ],
    },
    {
        "slug": "waiter-response-sos",
        "title": "Waiter response SOS",
        "flow": "CCTV  →  Guest waiting  →  Waiter not arrived  →  SOS",
        "scene": "waiter",
        "lines": [
            "Smart Patrol CCTV AI detects a guest sitting for a long time when the waiter has not arrived, then triggers an SOS alert.",
            "Dining-floor cameras track occupied tables and how long guests have been seated.",
            "Vision AI notes a long wait when waiter attendance at that table is missing.",
            "Floor leads receive an SOS with the table zone and wait time, so a waiter can be sent.",
            "Book a free demo with CloudGen Technologies. Call plus ninety-one, eight two four eight three, five nine seven nine six, or visit cloudgen technologies dot com.",
        ],
        "captions": [
            "Guest waiting for service",
            "Cameras watch seated guests",
            "Long wait, waiter not arrived",
            "Service delay · SOS alert",
            "",
        ],
    },
]


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), text, font=fnt)
    return box[2] - box[0], box[3] - box[1]


def center_text(draw, text, y, fnt, fill=WHITE, max_width=1600) -> int:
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


def rounded_logo(size: int = 140) -> Image.Image:
    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo = logo.resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=28, fill=255)
    out = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    out.paste(logo, (0, 0), mask)
    return out


LOGO = None


def base() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    global LOGO
    if LOGO is None:
        LOGO = rounded_logo()
    img = Image.new("RGB", (W, H), NAVY)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, W, 12], fill=GOLD)
    draw.rectangle([0, H - 12, W, H], fill=TEAL)
    img.paste(LOGO, (72, 48), LOGO)
    draw.text((240, 78), "SMART PATROL", font=font(FONT_BOLD, 36), fill=WHITE)
    draw.text((240, 126), "CCTV AI Surveillance  ·  CloudGen Technologies", font=font(FONT_REG, 24), fill=MUTED)
    return img, draw


def person(draw, x, y, color=SILVER, fallen=False):
    if fallen:
        draw.ellipse([x, y + 28, x + 28, y + 56], fill=color)
        draw.rounded_rectangle([x + 24, y + 34, x + 110, y + 58], radius=10, fill=color)
        return
    draw.ellipse([x, y, x + 28, y + 28], fill=color)
    draw.rounded_rectangle([x + 4, y + 32, x + 24, y + 78], radius=8, fill=color)


def car(draw, x, y, color=TEAL):
    draw.rounded_rectangle([x, y, x + 150, y + 52], radius=12, fill=color)
    draw.polygon([(x + 28, y), (x + 52, y - 28), (x + 108, y - 28), (x + 128, y)], fill=color)
    draw.ellipse([x + 18, y + 40, x + 48, y + 70], fill=(20, 28, 40))
    draw.ellipse([x + 102, y + 40, x + 132, y + 70], fill=(20, 28, 40))


def draw_scene(campaign: dict, stage: int, progress: float, caption: str) -> Image.Image:
    img, draw = base()
    scene = campaign["scene"]

    if stage == 0:
        center_text(draw, campaign["title"], 280, font(FONT_BOLD, 56), WHITE)
        center_text(draw, campaign["flow"], 400, font(FONT_BOLD, 36), GOLD, max_width=1500)
        center_text(draw, "Animated campaign with voice-over", 520, font(FONT_REG, 30), SILVER)
        center_text(draw, "Detect the event. Trigger the SOS alert.", 590, font(FONT_REG, 28), TEAL)
    elif stage == 4:
        center_text(draw, "See CCTV AI surveillance on your cameras", 280, font(FONT_BOLD, 46), WHITE)
        center_text(draw, "CloudGen Technologies", 380, font(FONT_BOLD, 40), GOLD)
        center_text(draw, "Mobile: +91 82483 59796", 480, font(FONT_REG, 32), SILVER)
        center_text(draw, "sales@cloudgentechnologies.com", 540, font(FONT_REG, 32), SILVER)
        center_text(draw, "www.cloudgentechnologies.com", 600, font(FONT_REG, 32), TEAL)
        center_text(draw, "Free demo  ·  Subscription packages  ·  Site scoping", 700, font(FONT_REG, 26), MUTED)
    else:
        draw.rounded_rectangle([180, 250, 1740, 860], radius=28, outline=TEAL, width=4)
        draw.text((220, 270), "CAMERA VIEW", font=font(FONT_BOLD, 22), fill=TEAL)
        pulse = 8 + int(6 * abs(math.sin(progress * math.pi * 4)))
        draw.ellipse([1640, 276, 1640 + pulse + 10, 276 + pulse + 10], fill=RED if stage == 3 else GREEN)

        if scene == "incident":
            person(draw, 520, 460, SILVER)
            person(draw, 700, 460, GOLD if stage >= 2 else SILVER)
            if stage >= 2:
                person(draw, 980, 560, RED, fallen=True)
                draw.arc([640, 400, 780, 500], 200, 340, fill=GOLD, width=6)
            if stage == 3:
                draw.rounded_rectangle([1180, 430, 1580, 620], radius=18, fill=RED)
                center_text(draw, "SOS ALERT", 470, font(FONT_BOLD, 48), WHITE)
                draw.text((1240, 545), "Security notified", font=font(FONT_REG, 28), fill=WHITE)
        elif scene == "demographics":
            count = 12 + int(progress * 18)
            draw.text((280, 360), f"People count  {count}", font=font(FONT_BOLD, 42), fill=WHITE)
            draw.text((280, 450), "Gender count", font=font(FONT_BOLD, 32), fill=GOLD)
            draw.rectangle([280, 510, 280 + 420, 560], fill=TEAL)
            draw.rectangle([280, 590, 280 + 300, 640], fill=GOLD)
            draw.text((280, 680), "Age bands   Child   Adult   Senior", font=font(FONT_REG, 30), fill=SILVER)
            for i, x in enumerate((860, 1040, 1220, 1400)):
                person(draw, x, 430 + (i % 2) * 40, SILVER if i % 2 == 0 else GOLD)
            if stage == 3:
                draw.rounded_rectangle([1180, 680, 1620, 800], radius=16, fill=RED)
                draw.text((1240, 715), "SOS  ·  threshold", font=font(FONT_BOLD, 32), fill=WHITE)
        elif scene == "overspeed":
            draw.rectangle([240, 620, 1680, 700], fill=(18, 40, 68))
            speed = 18 + int(progress * (42 if stage >= 2 else 16))
            car(draw, 320 + int(progress * 700), 560, RED if speed > 40 else TEAL)
            draw.text((280, 360), f"Vehicles counted   {8 + int(progress * 6)}", font=font(FONT_BOLD, 36), fill=WHITE)
            draw.text((280, 430), f"Speed   {speed} km/h", font=font(FONT_BOLD, 48), fill=RED if speed > 40 else GREEN)
            draw.text((280, 510), "Site limit   30 km/h", font=font(FONT_REG, 30), fill=SILVER)
            if stage == 3:
                draw.rounded_rectangle([1180, 400, 1620, 530], radius=16, fill=RED)
                draw.text((1240, 440), "SOS  ·  overspeed", font=font(FONT_BOLD, 32), fill=WHITE)
        elif scene == "anpr":
            car(draw, 360, 560, TEAL)
            plate = "TN 59 AB 4821" if progress > 0.25 or stage > 1 else "· · · · · ·"
            draw.rounded_rectangle([820, 420, 1480, 560], radius=12, fill=WHITE)
            draw.text((880, 460), plate, font=font(FONT_BOLD, 48), fill=NAVY)
            draw.text((820, 590), "ANPR extract", font=font(FONT_REG, 28), fill=GOLD)
            if stage == 3:
                draw.rounded_rectangle([820, 680, 1480, 800], radius=16, fill=RED)
                draw.text((900, 715), "SOS  ·  exception plate", font=font(FONT_BOLD, 32), fill=WHITE)
        elif scene == "vehicle-count":
            counted = 0
            for row in range(2):
                for col in range(5):
                    x = 320 + col * 240
                    y = 420 + row * 180
                    occupied = (row * 5 + col) < 6 + int(progress * 3)
                    if occupied:
                        counted += 1
                        car(draw, x, y, TEAL)
                    else:
                        draw.rounded_rectangle([x, y, x + 160, y + 70], radius=10, outline=MUTED, width=3)
            draw.text((280, 340), f"Vehicle count   {counted}", font=font(FONT_BOLD, 40), fill=WHITE)
            if stage == 3:
                draw.rounded_rectangle([1180, 740, 1640, 830], radius=16, fill=RED)
                draw.text((1230, 762), "SOS  ·  capacity", font=font(FONT_BOLD, 30), fill=WHITE)
        elif scene == "table":
            for i, x in enumerate((340, 760, 1180)):
                draw.ellipse([x, 470, x + 220, 620], outline=GOLD, width=4)
                if i == 1 and stage >= 2:
                    draw.ellipse([x + 50, 510, x + 100, 550], fill=SILVER)
                    draw.ellipse([x + 120, 525, x + 165, 565], fill=MUTED)
                    draw.text((x + 30, 640), "Not clean", font=font(FONT_BOLD, 28), fill=RED)
                else:
                    draw.text((x + 50, 640), "Reset", font=font(FONT_REG, 26), fill=GREEN)
            if stage == 3:
                draw.rounded_rectangle([1180, 720, 1640, 820], radius=16, fill=RED)
                draw.text((1230, 748), "SOS  ·  table unclean", font=font(FONT_BOLD, 28), fill=WHITE)
        elif scene == "waiter":
            draw.ellipse([520, 500, 760, 660], outline=GOLD, width=4)
            person(draw, 600, 430, SILVER)
            person(draw, 680, 430, GOLD)
            wait = 4 + int(progress * 12)
            draw.text((860, 430), f"Seated   {wait} min", font=font(FONT_BOLD, 42), fill=WHITE)
            draw.text((860, 510), "Waiter not arrived", font=font(FONT_BOLD, 36), fill=RED if stage >= 2 else SILVER)
            if stage < 3:
                draw.text((860, 580), "Watching service attendance", font=font(FONT_REG, 28), fill=MUTED)
            else:
                draw.rounded_rectangle([860, 580, 1400, 700], radius=16, fill=RED)
                draw.text((910, 615), "SOS  ·  send waiter", font=font(FONT_BOLD, 32), fill=WHITE)

        if caption:
            center_text(draw, caption, 900, font(FONT_BOLD, 34), GOLD)

    if stage in (1, 2) and caption:
        pass
    return img


async def synthesize(text: str, out_path: Path) -> float:
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(str(out_path))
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


async def build_one(campaign: dict) -> None:
    work = WORK / campaign["slug"]
    work.mkdir(parents=True, exist_ok=True)
    parts: list[Path] = []
    poster_saved = False
    total = 0.0

    for idx, text in enumerate(campaign["lines"]):
        audio_path = work / f"seg_{idx:02d}.mp3"
        duration = await synthesize(text, audio_path)
        duration = max(duration + 0.3, 2.4)
        total += duration
        n_frames = max(int(duration * FPS), FPS)
        frames_dir = work / f"frames_{idx:02d}"
        frames_dir.mkdir(exist_ok=True)
        for f in range(n_frames):
            progress = f / max(n_frames - 1, 1)
            frame = draw_scene(campaign, idx, progress, campaign["captions"][idx])
            frame.save(frames_dir / f"frame_{f:04d}.jpg", quality=88)
            if not poster_saved and idx == 0 and f == 0:
                frame.save(OUT_DIR / f"{campaign['slug']}-campaign-poster.jpg", quality=90)
                poster_saved = True
        part = work / f"part_{idx:02d}.mp4"
        encode_segment(frames_dir, audio_path, part, duration)
        parts.append(part)
        print(f"{campaign['slug']} segment {idx}: {duration:.1f}s", flush=True)

    concat_list = work / "concat.txt"
    concat_list.write_text("".join(f"file '{p}'\n" for p in parts))
    final_tmp = work / "final.mp4"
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
    out_public = OUT_DIR / f"{campaign['slug']}-campaign.mp4"
    out_public.write_bytes(final_tmp.read_bytes())
    print(f"wrote {out_public} ({total:.1f}s)", flush=True)


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)
    for campaign in CAMPAIGNS:
        await build_one(campaign)


if __name__ == "__main__":
    asyncio.run(main())
