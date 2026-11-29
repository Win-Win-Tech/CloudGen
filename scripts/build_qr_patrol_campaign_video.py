#!/usr/bin/env python3
"""Build SmartPatrol QR Checkpoint Patrol campaign video (16:9 MP4 + VO).

Uses AI keyframes (problem → walk/scan → solution → CTA) with Ken Burns
motion, Edge TTS (en-IN), and ffmpeg encode — same pipeline as VMS animated VO.
"""

from __future__ import annotations

import asyncio
import math
import subprocess
import wave
from pathlib import Path

import edge_tts
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "campaigns"
WORK = Path("/tmp/qr-patrol-campaign")
ARTIFACT = Path("/opt/cursor/artifacts/qr-checkpoint-patrol-campaign.mp4")
ASSETS = Path("/opt/cursor/artifacts/assets")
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

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SEGMENTS = [
    {
        "id": "problem",
        "image": "qr-patrol-01-problem.jpg",
        "caption": "Missed checkpoints. Fake paper logs.",
        "text": (
            "Unverified patrols and paper tour books leave your site exposed — "
            "and audits guessing."
        ),
        "zoom": "in",
    },
    {
        "id": "meet",
        "image": "qr-patrol-02-solution.jpg",
        "caption": "SmartPatrol · QR Checkpoint Patrol",
        "text": (
            "Meet SmartPatrol QR Checkpoint Patrol by CloudGen Technologies — "
            "proof of every round on the Guards app."
        ),
        "zoom": "out",
    },
    {
        "id": "walkscan",
        "image": "qr-patrol-03-walk-scan.jpg",
        "caption": "Walk. Scan. Logged.",
        "text": (
            "Guards walk their route and scan QR codes with their smartphone — "
            "time and location are logged automatically."
        ),
        "zoom": "in",
    },
    {
        "id": "route",
        "image": "qr-patrol-04-route-map.jpg",
        "caption": "Full tour trail · Missed scan alerts",
        "text": (
            "Every scan builds a digital tour trail. Missed checkpoints show up "
            "for supervisors — no radio chase."
        ),
        "zoom": "in",
    },
    {
        "id": "supervisor",
        "image": "qr-patrol-05-supervisor.jpg",
        "caption": "Live patrol status · One tap",
        "text": (
            "Supervisors see live patrol status in one tap — completed rounds, "
            "missed scans, and exportable proof."
        ),
        "zoom": "out",
    },
    {
        "id": "montage",
        "image": "qr-patrol-06-montage.jpg",
        "caption": "Offices · Factories · Hospitals · Warehouses",
        "text": (
            "From offices to factories, hospitals to warehouses — "
            "SmartPatrol keeps every patrol accountable."
        ),
        "zoom": "in",
    },
    {
        "id": "cta",
        "image": "qr-patrol-02-solution.jpg",
        "caption": "",
        "text": (
            "Book a demo today. Email sales at cloudgen technologies dot com, "
            "or call plus ninety-one, eight two four eight three, "
            "five nine seven nine six."
        ),
        "zoom": "still",
        "endcard": True,
    },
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


def darken(img: Image.Image, factor: float = 0.55) -> Image.Image:
    return ImageEnhance.Brightness(img).enhance(factor)


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), text, font=fnt)
    return box[2] - box[0], box[3] - box[1]


def center_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    y: int,
    fnt: ImageFont.FreeTypeFont,
    fill=WHITE,
    max_width: int = 1700,
) -> None:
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


def ken_burns(base: Image.Image, progress: float, mode: str) -> Image.Image:
    """Subtle zoom. progress 0..1."""
    if mode == "still":
        scale = 1.08
    elif mode == "in":
        scale = 1.0 + 0.12 * progress
    else:
        scale = 1.12 - 0.12 * progress
    sw, sh = int(W * scale), int(H * scale)
    zoomed = base.resize((sw, sh), Image.Resampling.LANCZOS)
    left = (sw - W) // 2
    top = (sh - H) // 2
    # Slow pan right on zoom-in
    if mode == "in":
        left = max(0, left + int(40 * progress))
    return zoomed.crop((left, top, left + W, top + H))


def rounded_logo(size: int = 140) -> Image.Image:
    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo = logo.resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=24, fill=255)
    out = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    out.paste(logo, (0, 0), mask)
    return out


def draw_caption_bar(img: Image.Image, caption: str) -> Image.Image:
    if not caption:
        return img
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.rectangle([0, H - 160, W, H], fill=(8, 28, 58, 200))
    out = Image.alpha_composite(img.convert("RGBA"), overlay)
    draw = ImageDraw.Draw(out)
    center_text(draw, caption, H - 110, font(FONT_BOLD, 42), WHITE)
    draw.rectangle([W // 2 - 80, H - 140, W // 2 + 80, H - 134], fill=GOLD)
    return out.convert("RGB")


def draw_endcard(base: Image.Image) -> Image.Image:
    img = darken(base, 0.28).copy()
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 180))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(img)
    logo = rounded_logo(120)
    img.paste(logo, ((W - logo.width) // 2, 120), logo)
    center_text(draw, "SmartPatrol", 280, font(FONT_BOLD, 64), WHITE)
    center_text(
        draw,
        "Powered by CloudGen Technologies",
        370,
        font(FONT_BOLD, 32),
        TEAL,
    )
    center_text(draw, "QR Checkpoint Guard Tour", 430, font(FONT_REG, 28), GOLD)
    y = 520
    for line in [
        "Mobile: +91 82483 59796",
        "Email: sales@cloudgentechnologies.com",
        "www.cloudgentechnologies.com",
        "",
        "Book a demo today",
    ]:
        fill = GOLD if "Book" in line else SILVER
        size = 36 if "Book" in line else 28
        center_text(draw, line, y, font(FONT_BOLD if "Book" in line else FONT_REG, size), fill)
        y += 48
    return img


def render_scene_frame(
    base: Image.Image,
    local_t: float,
    dur: float,
    caption: str,
    zoom: str,
    endcard: bool,
) -> Image.Image:
    progress = 0.0 if dur <= 0 else min(1.0, local_t / dur)
    frame = ken_burns(base, progress, zoom)
    if endcard:
        return draw_endcard(frame)
    frame = darken(frame, 0.92)
    frame = draw_caption_bar(frame, caption)
    draw = ImageDraw.Draw(frame)
    draw.rectangle([40, 36, 520, 88], fill=NAVY)
    draw.text((56, 48), "SmartPatrol · Guards App", font=font(FONT_BOLD, 22), fill=GOLD)
    return frame


async def synth_segment(text: str, out_mp3: Path) -> None:
    communicate = edge_tts.Communicate(text, VOICE, rate="-5%")
    await communicate.save(str(out_mp3))


def mp3_to_wav(mp3: Path, wav: Path) -> float:
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(mp3), "-ar", "44100", "-ac", "1", str(wav)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with wave.open(str(wav), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def concat_wavs(wavs: list[Path], out: Path, gap_sec: float = 0.35) -> list[tuple[int, float, float]]:
    frames: list[bytes] = []
    timeline: list[tuple[int, float, float]] = []
    rate = 44100
    gap = b"\x00\x00" * int(rate * gap_sec)
    t = 0.0
    for i, wav in enumerate(wavs):
        with wave.open(str(wav), "rb") as w:
            data = w.readframes(w.getnframes())
            dur = w.getnframes() / float(rate)
        is_last = i == len(wavs) - 1
        visual_dur = dur if is_last else dur + gap_sec
        # Hold endcard a bit longer for readability
        if is_last:
            visual_dur = max(visual_dur, dur + 1.2)
        timeline.append((i, t, visual_dur))
        frames.append(data)
        if not is_last:
            frames.append(gap)
            t += dur + gap_sec
        else:
            # pad silence for longer endcard hold
            pad = max(0.0, visual_dur - dur)
            if pad > 0:
                frames.append(b"\x00\x00" * int(rate * pad))
            t += visual_dur
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(frames))
    return timeline


def encode(frames_dir: Path, audio_wav: Path, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            str(frames_dir / "frame_%05d.jpg"),
            "-i",
            str(audio_wav),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            "-movflags",
            "+faststart",
            str(out),
        ],
        check=True,
    )


async def main_async() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    audio_dir = WORK / "audio"
    audio_dir.mkdir(exist_ok=True)
    frames_dir = WORK / "frames"
    if frames_dir.exists():
        for p in frames_dir.glob("*.jpg"):
            p.unlink()
    frames_dir.mkdir(exist_ok=True)

    covers = []
    for seg in SEGMENTS:
        path = ASSETS / seg["image"]
        if not path.exists():
            raise FileNotFoundError(f"Missing keyframe: {path}")
        covers.append(load_cover(path))

    print("Synthesizing voice-over…")
    wavs: list[Path] = []
    for seg in SEGMENTS:
        mp3 = audio_dir / f"{seg['id']}.mp3"
        wav = audio_dir / f"{seg['id']}.wav"
        await synth_segment(seg["text"], mp3)
        dur = mp3_to_wav(mp3, wav)
        print(f"  {seg['id']}: {dur:.2f}s")
        wavs.append(wav)

    full_wav = WORK / "narration.wav"
    timeline = concat_wavs(wavs, full_wav, gap_sec=0.35)
    total = timeline[-1][1] + timeline[-1][2]
    print(f"Total: {total:.1f}s")

    print("Rendering frames…")
    n_frames = int(math.ceil(total * FPS))
    for i in range(n_frames):
        global_t = i / FPS
        idx, start, dur = timeline[-1]
        local_t = global_t - start
        for j, s, d in timeline:
            if s <= global_t < s + d + 0.0001:
                idx, start, dur = j, s, d
                local_t = global_t - s
                break
        seg = SEGMENTS[idx]
        frame = render_scene_frame(
            covers[idx],
            local_t,
            dur,
            seg["caption"],
            seg["zoom"],
            bool(seg.get("endcard")),
        )
        frame.save(frames_dir / f"frame_{i:05d}.jpg", quality=88, optimize=True)
        if i % 48 == 0:
            print(f"  {i}/{n_frames}")
    print(f"  {n_frames}/{n_frames}")

    site_out = OUT_DIR / "qr-checkpoint-patrol-campaign.mp4"
    print("Encoding MP4…")
    encode(frames_dir, full_wav, site_out)
    ARTIFACT.write_bytes(site_out.read_bytes())

    poster = OUT_DIR / "qr-checkpoint-patrol-campaign-poster.jpg"
    # Prefer walk+scan hero as poster
    Image.open(ASSETS / "qr-patrol-03-walk-scan.jpg").convert("RGB").resize(
        (1920, 1080), Image.Resampling.LANCZOS
    ).save(poster, quality=90)
    # also copy poster to artifacts
    Path("/opt/cursor/artifacts/qr-checkpoint-patrol-campaign-poster.jpg").write_bytes(
        poster.read_bytes()
    )
    print(f"Wrote {site_out} ({site_out.stat().st_size} bytes)")
    print(f"Wrote {ARTIFACT}")


def main() -> None:
    asyncio.run(main_async())


if __name__ == "__main__":
    main()
