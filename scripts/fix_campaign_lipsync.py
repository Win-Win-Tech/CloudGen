#!/usr/bin/env python3
"""Rebuild campaign presenter overlays with mouth movement locked to speech."""

from __future__ import annotations

import array
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
CAMPAIGNS = ROOT / "public" / "campaigns"
PRESENTER = CAMPAIGNS / "presenter"
WORK = Path("/tmp/campaign-lipsync")
BACKUP = Path("/tmp/campaign-video-backup")
SOURCE_COMMIT = "71f8eab"

VIDEOS = [
    Path("anpr-boom-barrier-campaign.mp4"),
    Path("face-biometric-attendance-campaign.mp4"),
    Path("qr-checkpoint-patrol-campaign.mp4"),
    Path("visitor-management-animated-vo.mp4"),
    Path("visitor-management-campaign.mp4"),
    Path("people-incident-sos-campaign.mp4"),
    Path("people-demographics-sos-campaign.mp4"),
    Path("vehicle-overspeed-sos-campaign.mp4"),
    Path("anpr-extract-sos-campaign.mp4"),
    Path("vehicle-count-sos-campaign.mp4"),
    Path("table-cleanliness-sos-campaign.mp4"),
    Path("waiter-response-sos-campaign.mp4"),
    *[Path("anpr-daily-videos") / p.name for p in sorted((CAMPAIGNS / "anpr-daily-videos").glob("*.mp4"))],
]

LEVELS = 16


def probe(path: Path, entries: str, stream: str | None = None) -> str:
    cmd = ["ffprobe", "-v", "error"]
    if stream:
        cmd += ["-select_streams", stream]
    cmd += ["-show_entries", entries, "-of", "default=nw=1:nk=1", str(path)]
    return subprocess.check_output(cmd, text=True).strip()


def original_for(rel: Path) -> Path:
    dest = WORK / "originals" / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    backup = BACKUP / rel
    if backup.exists():
        shutil.copy2(backup, dest)
        return dest
    data = subprocess.check_output(
        ["git", "show", f"{SOURCE_COMMIT}:public/campaigns/{rel.as_posix()}"],
        cwd=ROOT,
    )
    dest.write_bytes(data)
    return dest


def video_info(path: Path) -> tuple[int, int, float, bool]:
    width = int(probe(path, "stream=width", "v:0").splitlines()[0])
    height = int(probe(path, "stream=height", "v:0").splitlines()[0])
    rate = probe(path, "stream=r_frame_rate", "v:0").splitlines()[0]
    num, den = rate.split("/")
    fps = float(num) / float(den or 1)
    has_audio = bool(probe(path, "stream=codec_type", "a:0"))
    return width, height, fps, has_audio


def align_to_closed(closed: np.ndarray, name: str) -> np.ndarray:
    source = np.asarray(
        Image.open(PRESENTER / name).convert("RGB"), dtype=np.float32
    )
    best: tuple[float, int, int] | None = None
    # Match the eyes and nose bridge so only the mouth changes.
    target = closed[300:430, 280:580]
    for dy in range(-8, 9):
        for dx in range(-8, 9):
            shifted = np.roll(np.roll(source, dy, axis=0), dx, axis=1)
            diff = float(np.mean(np.abs(target - shifted[300:430, 280:580])))
            if best is None or diff < best[0]:
                best = (diff, dx, dy)
    assert best is not None
    _, dx, dy = best
    return np.roll(np.roll(source, dy, axis=0), dx, axis=1)


def mouth_portraits() -> list[Image.Image]:
    closed = np.asarray(
        Image.open(PRESENTER / "closed.jpg").convert("RGB"), dtype=np.float32
    )
    mid = align_to_closed(closed, "mid.jpg")
    opened = align_to_closed(closed, "open.jpg")
    h, w = closed.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # Soft mask over the lips. The mouth center is about (427, 460).
    ellipse = ((xx - 427) / 82) ** 2 + ((yy - 466) / 46) ** 2
    mask = np.clip(1.18 - ellipse, 0, 1) ** 0.72
    mask = mask[..., None]
    portraits: list[Image.Image] = []
    for i in range(LEVELS):
        t = i / (LEVELS - 1)
        if t <= 0.5:
            amount = t / 0.5
            target = closed * (1 - amount) + mid * amount
        else:
            amount = (t - 0.5) / 0.5
            target = mid * (1 - amount) + opened * amount
        # Keep the closed lips at rest, then open them with the speech level.
        weight = mask * min(1.0, t * 1.35)
        frame = closed * (1 - weight) + target * weight
        portraits.append(Image.fromarray(np.clip(frame, 0, 255).astype(np.uint8)))
    return portraits


def card(src: Image.Image, height: int) -> Image.Image:
    img = src.convert("RGBA")
    crop_h = int(img.height * 0.78)
    img = img.crop((int(img.width * 0.08), 0, int(img.width * 0.92), crop_h))
    width = int(height * img.width / img.height)
    img = img.resize((width, height), Image.Resampling.LANCZOS)
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, img.width - 1, img.height - 1], radius=28, fill=255
    )
    framed = Image.new("RGBA", (img.width + 10, img.height + 10), (0, 0, 0, 0))
    border = Image.new("RGBA", framed.size, (212, 175, 85, 255))
    border_mask = Image.new("L", framed.size, 0)
    ImageDraw.Draw(border_mask).rounded_rectangle(
        [0, 0, framed.width - 1, framed.height - 1], radius=32, fill=255
    )
    framed.paste(border, (0, 0), border_mask)
    framed.paste(img, (5, 5), mask)
    return framed


def speech_levels(video: Path, frames: int, fps: float, has_audio: bool) -> list[int]:
    if not has_audio:
        return [0] * frames

    wav_path = WORK / "audio.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(video), "-ac", "1", "-ar", "16000", str(wav_path)],
        check=True,
        capture_output=True,
    )
    with wave.open(str(wav_path), "rb") as wf:
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(wf.getnframes()))
    samples = np.frombuffer(pcm, dtype=np.int16).astype(np.float32)

    window = 320  # 20 ms
    hop = 160
    rms = []
    for start in range(0, max(len(samples) - window, 1), hop):
        chunk = samples[start : start + window]
        rms.append(float(np.sqrt(np.mean(chunk * chunk))) if len(chunk) else 0.0)
    rms_arr = np.asarray(rms, dtype=np.float32)
    floor = float(np.percentile(rms_arr, 18))
    ceil = float(np.percentile(rms_arr, 93))
    span = max(ceil - floor, 1.0)
    raw = np.clip((rms_arr - floor) / span, 0, 1)
    raw[rms_arr < floor + span * 0.12] = 0

    smoothed = np.zeros_like(raw)
    level = 0.0
    for i, value in enumerate(raw):
        if value > level:
            level = level * 0.2 + float(value) * 0.8
        else:
            level = level * 0.45 + float(value) * 0.55
        smoothed[i] = level

    levels: list[int] = []
    for frame in range(frames):
        # Look slightly ahead so the mouth opens with the syllable, not after it.
        t = frame / fps + 0.04
        idx = int(round((t * 16000) / hop))
        idx = min(max(idx, 0), len(smoothed) - 1)
        amount = float(smoothed[idx])
        if amount < 0.04:
            levels.append(0)
        else:
            # Audible speech should reach a visibly open mouth.
            opened = 0.32 + 0.68 * amount
            levels.append(int(round(opened * (LEVELS - 1))))
    return levels


def poster_for(video: Path) -> Path:
    return video.with_name(video.stem + "-poster.jpg")


def process(rel: Path, portraits: list[Image.Image]) -> None:
    source = original_for(rel)
    dest = CAMPAIGNS / rel
    width, height, fps, has_audio = video_info(source)
    card_h = int(height * 0.46)
    mouths = [card(portrait, card_h) for portrait in portraits]
    duration = float(probe(source, "format=duration"))
    frames = max(int(round(duration * fps)), 1)
    levels = speech_levels(source, frames, fps, has_audio)

    decoder = subprocess.Popen(
        ["ffmpeg", "-i", str(source), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )
    out_tmp = WORK / f"{rel.stem}-lipsync.mp4"
    encode_cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{width}x{height}",
        "-r",
        f"{fps:.3f}",
        "-i",
        "-",
        "-i",
        str(source),
        "-map",
        "0:v:0",
    ]
    if has_audio:
        encode_cmd += ["-map", "1:a:0", "-c:a", "copy"]
    encode_cmd += [
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "veryfast",
        "-crf",
        "20",
        "-shortest",
        str(out_tmp),
    ]
    encoder = subprocess.Popen(
        encode_cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    assert decoder.stdout is not None
    assert encoder.stdin is not None
    frame_bytes = width * height * 3
    margin = max(int(width * 0.025), 16)
    written = 0
    while True:
        raw = decoder.stdout.read(frame_bytes)
        if len(raw) < frame_bytes:
            break
        frame = Image.frombytes("RGB", (width, height), raw).convert("RGBA")
        level = levels[min(written, len(levels) - 1)]
        overlay = mouths[level]
        x = width - overlay.width - margin
        y = height - overlay.height - margin
        frame.alpha_composite(overlay, (x, y))
        encoder.stdin.write(frame.convert("RGB").tobytes())
        written += 1
    encoder.stdin.close()
    decoder.wait()
    if encoder.wait() != 0:
        raise RuntimeError(f"encode failed for {rel}")
    dest.write_bytes(out_tmp.read_bytes())
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-ss",
            "1.2",
            "-i",
            str(dest),
            "-frames:v",
            "1",
            str(poster_for(dest)),
        ],
        check=True,
        capture_output=True,
    )
    spoken = sum(1 for value in levels if value > 1)
    print(
        f"updated {rel.as_posix()} ({written} frames, speaking {spoken})",
        flush=True,
    )


def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    portraits = mouth_portraits()
    for rel in VIDEOS:
        process(rel, portraits)


if __name__ == "__main__":
    main()
