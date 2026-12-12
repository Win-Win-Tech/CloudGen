#!/usr/bin/env python3
"""Overlay a talking presenter on every campaign video."""

from __future__ import annotations

import subprocess
import wave
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
CAMPAIGNS = ROOT / "public" / "campaigns"
PRESENTER = CAMPAIGNS / "presenter"
WORK = Path("/tmp/campaign-presenter")

VIDEOS = [
    CAMPAIGNS / "anpr-boom-barrier-campaign.mp4",
    CAMPAIGNS / "face-biometric-attendance-campaign.mp4",
    CAMPAIGNS / "qr-checkpoint-patrol-campaign.mp4",
    CAMPAIGNS / "visitor-management-animated-vo.mp4",
    CAMPAIGNS / "visitor-management-campaign.mp4",
    CAMPAIGNS / "people-incident-sos-campaign.mp4",
    CAMPAIGNS / "people-demographics-sos-campaign.mp4",
    CAMPAIGNS / "vehicle-overspeed-sos-campaign.mp4",
    CAMPAIGNS / "anpr-extract-sos-campaign.mp4",
    CAMPAIGNS / "vehicle-count-sos-campaign.mp4",
    CAMPAIGNS / "table-cleanliness-sos-campaign.mp4",
    CAMPAIGNS / "waiter-response-sos-campaign.mp4",
    *sorted((CAMPAIGNS / "anpr-daily-videos").glob("*.mp4")),
]


def probe(path: Path, entries: str, stream: str | None = None) -> str:
    cmd = ["ffprobe", "-v", "error"]
    if stream:
        cmd += ["-select_streams", stream]
    cmd += ["-show_entries", entries, "-of", "default=nw=1:nk=1", str(path)]
    return subprocess.check_output(cmd, text=True).strip()


def video_info(path: Path) -> tuple[int, int, float, bool]:
    width = int(probe(path, "stream=width", "v:0").splitlines()[0])
    height = int(probe(path, "stream=height", "v:0").splitlines()[0])
    rate = probe(path, "stream=r_frame_rate", "v:0").splitlines()[0]
    num, den = rate.split("/")
    fps = float(num) / float(den or 1)
    has_audio = bool(probe(path, "stream=codec_type", "a:0"))
    return width, height, fps, has_audio


def card(path: Path, height: int) -> Image.Image:
    src = Image.open(path).convert("RGBA")
    # Keep head and shoulders.
    crop_h = int(src.height * 0.78)
    src = src.crop((int(src.width * 0.08), 0, int(src.width * 0.92), crop_h))
    width = int(height * src.width / src.height)
    src = src.resize((width, height), Image.Resampling.LANCZOS)
    mask = Image.new("L", src.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, src.width - 1, src.height - 1], radius=28, fill=255
    )
    framed = Image.new("RGBA", (src.width + 10, src.height + 10), (0, 0, 0, 0))
    border = Image.new("RGBA", framed.size, (212, 175, 85, 255))
    border_mask = Image.new("L", framed.size, 0)
    ImageDraw.Draw(border_mask).rounded_rectangle(
        [0, 0, framed.width - 1, framed.height - 1], radius=32, fill=255
    )
    framed.paste(border, (0, 0), border_mask)
    framed.paste(src, (5, 5), mask)
    return framed


def mouth_levels(video: Path, frames: int, fps: float, has_audio: bool) -> list[int]:
    if not has_audio:
        # Silent cut still shows a talking presenter.
        cycle = [0, 1, 2, 1, 0, 0, 1, 2, 2, 1]
        return [cycle[i % len(cycle)] for i in range(frames)]

    wav_path = WORK / "audio.wav"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video),
            "-ac",
            "1",
            "-ar",
            "16000",
            str(wav_path),
        ],
        check=True,
        capture_output=True,
    )
    with wave.open(str(wav_path), "rb") as wf:
        samples = wf.readframes(wf.getnframes())
    import array

    pcm = array.array("h")
    pcm.frombytes(samples)
    per_frame = max(int(16000 / fps), 1)
    rms_values: list[float] = []
    for i in range(frames):
        start = i * per_frame
        chunk = pcm[start : start + per_frame]
        if not chunk:
            rms_values.append(0.0)
            continue
        rms_values.append((sum(s * s for s in chunk) / len(chunk)) ** 0.5)
    peak = max(rms_values) or 1.0
    levels: list[int] = []
    for value in rms_values:
        ratio = value / peak
        if ratio < 0.08:
            levels.append(0)
        elif ratio < 0.28:
            levels.append(1)
        else:
            levels.append(2)
    return levels


def poster_for(video: Path) -> Path:
    if video.parent.name == "anpr-daily-videos":
        return video.with_name(video.stem + "-poster.jpg")
    return video.with_name(video.stem + "-poster.jpg")


def process(video: Path) -> None:
    width, height, fps, has_audio = video_info(video)
    card_h = int(height * 0.46)
    mouths = [
        card(PRESENTER / "closed.jpg", card_h),
        card(PRESENTER / "mid.jpg", card_h),
        card(PRESENTER / "open.jpg", card_h),
    ]
    duration = float(probe(video, "format=duration"))
    frames = max(int(round(duration * fps)), 1)
    levels = mouth_levels(video, frames, fps, has_audio)

    decoder = subprocess.Popen(
        [
            "ffmpeg",
            "-i",
            str(video),
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )
    out_tmp = WORK / f"{video.stem}-presenter.mp4"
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
        str(video),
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
        # Gentle speaking motion.
        bob = 3 if level else 0
        x = width - overlay.width - margin
        y = height - overlay.height - margin - bob
        frame.alpha_composite(overlay, (x, y))
        encoder.stdin.write(frame.convert("RGB").tobytes())
        written += 1
    encoder.stdin.close()
    decoder.wait()
    if encoder.wait() != 0:
        raise RuntimeError(f"encode failed for {video}")
    video.write_bytes(out_tmp.read_bytes())

    poster = poster_for(video)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-ss",
            "1.2",
            "-i",
            str(video),
            "-frames:v",
            "1",
            str(poster),
        ],
        check=True,
        capture_output=True,
    )
    print(f"updated {video.relative_to(ROOT)} ({written} frames)", flush=True)


def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    for video in VIDEOS:
        process(video)


if __name__ == "__main__":
    main()
