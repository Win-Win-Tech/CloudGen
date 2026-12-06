#!/usr/bin/env python3
"""Build rotating daily ANPR Facebook visuals (1080x1080 JPEG set)."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "campaigns" / "anpr-daily"
LOGO = ROOT / "public" / "brand" / "smartpatrol-logo.jpg"

W = H = 1080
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

# Must stay aligned with lib/anprCampaignDaily.ts VARIATIONS order.
VISUALS = [
    {
        "id": "01-anpr-open-close",
        "scene": "open",
        "title": "CCTV ANPR + Boom Barrier",
        "subtitle": "Auto open / close for registered vehicles",
    },
    {
        "id": "02-plate-match",
        "scene": "match",
        "title": "Plate matched in seconds",
        "subtitle": "Camera read → allow → boom opens",
    },
    {
        "id": "03-daily-report",
        "scene": "reports",
        "title": "Daily gate proof",
        "subtitle": "Management email with entries & exceptions",
    },
    {
        "id": "04-factory-campus",
        "scene": "open_barrier",
        "title": "Factory & campus lanes",
        "subtitle": "Camera-first ANPR for busy main gates",
    },
    {
        "id": "05-sos-lists",
        "scene": "sos",
        "title": "Whitelist open · Blacklist SOS",
        "subtitle": "Trusted plates pass. Risky plates alert.",
    },
    {
        "id": "06-no-paper",
        "scene": "paper",
        "title": "Replace paper vehicle registers",
        "subtitle": "Digital logs. Hands-free boom control.",
    },
]


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), text, font=fnt)
    return box[2] - box[0], box[3] - box[1]


def wrap_center(
    draw: ImageDraw.ImageDraw,
    text: str,
    y: int,
    fnt: ImageFont.FreeTypeFont,
    fill=WHITE,
    max_width: int = 920,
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
    od.ellipse([700, -180, 1300, 420], fill=(56, 168, 170, 40))
    od.ellipse([-220, 700, 420, 1200], fill=(212, 175, 85, 28))
    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


def paste_logo(img: Image.Image, size: int = 88) -> None:
    logo = Image.open(LOGO).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=18, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(logo, (0, 0), mask)
    img.paste(out, (48, 42), out)


def draw_header(draw: ImageDraw.ImageDraw) -> None:
    draw.text((156, 58), "SmartPatrol", font=font(FONT_BOLD, 34), fill=WHITE)
    draw.text((156, 98), "CloudGen Technologies", font=font(FONT_REG, 20), fill=GOLD)


def draw_camera(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rounded_rectangle([x, y, x + 180, y + 120], radius=16, fill=(20, 48, 78), outline=TEAL, width=4)
    draw.ellipse([x + 40, y + 18, x + 140, y + 110], fill=(12, 28, 48), outline=GOLD, width=3)
    draw.ellipse([x + 68, y + 46, x + 112, y + 90], fill=TEAL)
    draw.rectangle([x + 75, y - 34, x + 105, y], fill=MUTED)


def draw_plate(draw: ImageDraw.ImageDraw, x: int, y: int, text: str = "TN 58 AB 1234") -> None:
    draw.rounded_rectangle([x, y, x + 380, y + 96], radius=12, fill=WHITE, outline=GOLD, width=4)
    fnt = font(FONT_BOLD, 36)
    tw, th = text_size(draw, text, fnt)
    draw.text((x + (380 - tw) // 2, y + (96 - th) // 2 - 2), text, font=fnt, fill=NAVY)


def draw_barrier(draw: ImageDraw.ImageDraw, open_angle: float) -> None:
    draw.rectangle([170, 470, 220, 900], fill=(90, 100, 110), outline=SILVER, width=2)
    draw.ellipse([150, 430, 240, 510], fill=(70, 80, 90), outline=GOLD, width=3)
    length = 520
    rad = math.radians(open_angle)
    x0, y0 = 220, 470
    x1 = int(x0 + length * math.cos(rad))
    y1 = int(y0 - length * math.sin(rad))
    thickness = 22
    nx = thickness * math.sin(rad) / 2
    ny = thickness * math.cos(rad) / 2
    pts = [(x0 - nx, y0 - ny), (x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny)]
    draw.polygon(pts, fill=RED)


def draw_car(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rounded_rectangle([x, y + 30, x + 300, y + 120], radius=24, fill=(30, 55, 85), outline=TEAL, width=3)
    draw.polygon(
        [(x + 55, y + 30), (x + 100, y - 20), (x + 210, y - 20), (x + 250, y + 30)],
        fill=(40, 70, 100),
        outline=SILVER,
    )
    draw.ellipse([x + 35, y + 95, x + 95, y + 155], fill=(20, 20, 25), outline=GOLD, width=3)
    draw.ellipse([x + 205, y + 95, x + 265, y + 155], fill=(20, 20, 25), outline=GOLD, width=3)


def render(scene: str, title: str, subtitle: str) -> Image.Image:
    img = gradient_bg()
    draw = ImageDraw.Draw(img)
    paste_logo(img)
    draw_header(draw)

    if scene == "open":
        draw_camera(draw, 450, 250)
        draw_barrier(draw, 55)
        draw_car(draw, 560, 620)
        draw_plate(draw, 350, 820)
    elif scene == "match":
        draw.rounded_rectangle([120, 230, 960, 620], radius=24, fill=(12, 34, 58), outline=GREEN, width=4)
        wrap_center(draw, "PLATE MATCHED", 280, font(FONT_BOLD, 48), GREEN)
        draw_plate(draw, 350, 380)
        wrap_center(draw, "Status: ALLOWED  ·  Registered vehicle", 520, font(FONT_BOLD, 28), WHITE)
    elif scene == "reports":
        draw.rounded_rectangle([120, 230, 960, 700], radius=20, fill=WHITE, outline=GOLD, width=3)
        draw.text((170, 270), "Daily gate report", font=font(FONT_BOLD, 34), fill=NAVY)
        lines = [
            "• Entries (allowed): 184",
            "• Auto opens / closes: 184",
            "• Denied / unknown: 3 → SOS",
            "• Overstay alerts: 1",
        ]
        y = 360
        for line in lines:
            draw.text((170, y), line, font=font(FONT_REG, 30), fill=(40, 55, 75))
            y += 55
    elif scene == "open_barrier":
        draw_barrier(draw, 70)
        draw_car(draw, 620, 600)
        draw_camera(draw, 760, 260)
    elif scene == "sos":
        draw.rounded_rectangle([120, 250, 500, 520], radius=20, fill=(12, 50, 40), outline=GREEN, width=4)
        wrap_center(draw, "WHITELIST", 310, font(FONT_BOLD, 36), GREEN, max_width=340)
        wrap_center(draw, "Boom OPEN", 380, font(FONT_REG, 28), WHITE, max_width=340)
        draw.rounded_rectangle([580, 250, 960, 520], radius=20, fill=(60, 20, 28), outline=RED, width=4)
        # Local center text for right card
        fnt = font(FONT_BOLD, 36)
        tw, _ = text_size(draw, "BLACKLIST", fnt)
        draw.text((580 + (380 - tw) // 2, 310), "BLACKLIST", font=fnt, fill=RED)
        fnt2 = font(FONT_REG, 28)
        tw2, _ = text_size(draw, "SOS ALERT", fnt2)
        draw.text((580 + (380 - tw2) // 2, 380), "SOS ALERT", font=fnt2, fill=WHITE)
        draw_plate(draw, 350, 600)
    elif scene == "paper":
        # Torn paper vs digital
        draw.rounded_rectangle([120, 250, 480, 620], radius=12, fill=(245, 240, 230), outline=(180, 160, 140), width=3)
        draw.text((160, 290), "Paper register", font=font(FONT_BOLD, 28), fill=(120, 80, 60))
        for i, line in enumerate(["TN..??", "??:?? AM", "Guard sign", "Missing row"]):
            draw.text((160, 360 + i * 50), f"• {line}", font=font(FONT_REG, 26), fill=(90, 70, 55))
        draw.rounded_rectangle([600, 250, 960, 620], radius=16, fill=(12, 34, 58), outline=TEAL, width=4)
        draw.text((640, 290), "SmartPatrol", font=font(FONT_BOLD, 28), fill=TEAL)
        for i, line in enumerate(["TN 58 AB 1234", "Auto open 09:12", "Auto close 09:12", "Logged + emailed"]):
            draw.text((640, 360 + i * 50), f"• {line}", font=font(FONT_REG, 26), fill=WHITE)

    wrap_center(draw, title, 760 if scene != "reports" else 740, font(FONT_BOLD, 40), GOLD)
    wrap_center(draw, subtitle, 860 if scene != "reports" else 840, font(FONT_REG, 26), SILVER)
    wrap_center(draw, "www.cloudgentechnologies.com", 980, font(FONT_REG, 20), MUTED)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = []
    for item in VISUALS:
        img = render(item["scene"], item["title"], item["subtitle"])
        path = OUT / f"{item['id']}.jpg"
        img.save(path, quality=92, optimize=True)
        manifest.append(str(path.relative_to(ROOT)))
        print(f"wrote {path}")
    (OUT / "README.txt").write_text(
        "Rotating daily ANPR Facebook visuals. Order matches lib/anprCampaignDaily.ts VARIATIONS.\n"
        + "\n".join(manifest)
        + "\n"
    )


if __name__ == "__main__":
    main()
