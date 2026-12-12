#!/usr/bin/env python3
"""Animate the campaign presenter with viseme lip sync, blinks, and head motion."""

from __future__ import annotations

import array
import math
import re
import shutil
import subprocess
import sys
import wave
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import build_anpr_boom_barrier_campaign_video as anpr  # noqa: E402
import build_anpr_daily_videos as daily  # noqa: E402
import build_cctv_ai_campaign_videos as cctv  # noqa: E402
import build_qr_patrol_campaign_video as patrol  # noqa: E402
import build_vms_animated_vo as visitor  # noqa: E402

CAMPAIGNS = ROOT / "public" / "campaigns"
PRESENTER = CAMPAIGNS / "presenter"
WORK = Path("/tmp/campaign-human")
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
    *[
        Path("anpr-daily-videos") / f"{item['id']}.mp4"
        for item in daily.VIDEOS
    ],
]


def narration_for(rel: Path) -> list[str] | None:
    name = rel.name
    for campaign in cctv.CAMPAIGNS:
        if name == f"{campaign['slug']}-campaign.mp4":
            return list(campaign["lines"])
    if name == "anpr-boom-barrier-campaign.mp4":
        return [item["text"] for item in anpr.SEGMENTS]
    if name == "qr-checkpoint-patrol-campaign.mp4":
        return [item["text"] for item in patrol.SEGMENTS]
    if name == "visitor-management-animated-vo.mp4":
        return [item["text"] for item in visitor.SEGMENTS]
    if rel.parent.name == "anpr-daily-videos":
        for item in daily.VIDEOS:
            if name == f"{item['id']}.mp4":
                return [seg["text"] for seg in item["segments"]]
    return None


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


def load_rgb(name: str) -> np.ndarray:
    image = Image.open(PRESENTER / name).convert("RGB")
    if image.size != (864, 1152):
        image = image.resize((864, 1152), Image.Resampling.LANCZOS)
    return np.asarray(image, dtype=np.float32)


def align_to_closed(closed: np.ndarray, source: np.ndarray) -> np.ndarray:
    best: tuple[float, int, int] | None = None
    target = closed[300:430, 280:580]
    for dy in range(-10, 11):
        for dx in range(-10, 11):
            shifted = np.roll(np.roll(source, dy, axis=0), dx, axis=1)
            diff = float(np.mean(np.abs(target - shifted[300:430, 280:580])))
            if best is None or diff < best[0]:
                best = (diff, dx, dy)
    assert best is not None
    _, dx, dy = best
    return np.roll(np.roll(source, dy, axis=0), dx, axis=1)


def smooth_mask(ellipse: np.ndarray, edge: float = 0.24) -> np.ndarray:
    mask = np.clip((1.06 - ellipse) / edge, 0, 1)
    return mask * mask * (3 - 2 * mask)


def mouth_mask(h: int, w: int) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w]
    ellipse = ((xx - 427) / 92) ** 2 + ((yy - 470) / 56) ** 2
    return smooth_mask(ellipse)[..., None]


def eye_mask(h: int, w: int) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w]
    mask = np.zeros((h, w), dtype=np.float32)
    for cx, cy, rx, ry in ((353, 324, 48, 24), (492, 314, 50, 24)):
        ellipse = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
        mask = np.maximum(mask, smooth_mask(ellipse, 0.28))
    return mask[..., None]


def blend(base: np.ndarray, overlay: np.ndarray, mask: np.ndarray, amount: float = 1.0) -> np.ndarray:
    weight = mask * amount
    return base * (1 - weight) + overlay * weight


def build_faces() -> dict[str, np.ndarray]:
    closed = load_rgb("closed.jpg")
    mask = mouth_mask(*closed.shape[:2])
    faces = {"rest": closed}
    for key, filename in (
        ("ah", "ah.jpg"),
        ("ee", "ee.jpg"),
        ("oh", "oh.jpg"),
        ("oo", "oo.jpg"),
        ("mbp", "mbp.jpg"),
        ("fv", "fv.jpg"),
    ):
        aligned = align_to_closed(closed, load_rgb(filename))
        faces[key] = blend(closed, aligned, mask)
    faces["small"] = blend(closed, faces["ah"], mask, 0.55)
    blink = align_to_closed(closed, load_rgb("blink.jpg"))
    faces["blink"] = blink
    return faces


def with_blink(face: np.ndarray, blink: np.ndarray, amount: float) -> np.ndarray:
    if amount <= 0:
        return face
    return blend(face, blink, eye_mask(*face.shape[:2]), amount)


def card(face: np.ndarray, height: int, angle: float, nod: float, sway: float = 0.0) -> Image.Image:
    image = Image.fromarray(np.clip(face, 0, 255).astype(np.uint8))
    if abs(angle) > 0.05 or abs(nod) > 0.05:
        corner = image.getpixel((8, 8))
        image = image.rotate(
            angle,
            resample=Image.Resampling.BICUBIC,
            center=(432, 540),
            fillcolor=corner,
        )
        if abs(nod) > 0.05 or abs(sway) > 0.05:
            shifted = Image.new("RGB", image.size, corner)
            shifted.paste(image, (int(round(sway)), int(round(nod))))
            image = shifted
    rgba = image.convert("RGBA")
    crop_h = int(rgba.height * 0.78)
    rgba = rgba.crop((int(rgba.width * 0.08), 0, int(rgba.width * 0.92), crop_h))
    width = int(height * rgba.width / rgba.height)
    rgba = rgba.resize((width, height), Image.Resampling.LANCZOS)
    mask = Image.new("L", rgba.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, rgba.width - 1, rgba.height - 1], radius=28, fill=255
    )
    framed = Image.new("RGBA", (rgba.width + 10, rgba.height + 10), (0, 0, 0, 0))
    border = Image.new("RGBA", framed.size, (212, 175, 85, 255))
    border_mask = Image.new("L", framed.size, 0)
    ImageDraw.Draw(border_mask).rounded_rectangle(
        [0, 0, framed.width - 1, framed.height - 1], radius=32, fill=255
    )
    framed.paste(border, (0, 0), border_mask)
    framed.paste(rgba, (5, 5), mask)
    return framed


def normalize(word: str) -> str:
    return re.sub(r"[^a-z0-9]", "", word.lower())


def tokenize(lines: list[str]) -> list[str]:
    words: list[str] = []
    for line in lines:
        words.extend(re.findall(r"[A-Za-z0-9']+", line))
    return words


ACRONYMS = {
    "cctv": "see see tee vee",
    "ai": "ay eye",
    "sos": "ess oh ess",
    "anpr": "ay en pee ah",
    "qr": "cue ar",
}


def visemes_for(word: str) -> list[str]:
    raw = word.strip()
    key = normalize(raw)
    if key in ACRONYMS and (raw.isupper() or key in {"cctv", "ai", "sos", "anpr", "qr"}):
        shapes: list[str] = []
        for part in ACRONYMS[key].split():
            shapes.extend(visemes_for(part))
        return shapes
    text = key
    if not text:
        return ["rest"]
    if text.endswith("e") and len(text) > 3 and text[-2] not in "aeiou":
        text = text[:-1]
    pairs = {
        "tion": ["small", "ah", "small"],
        "ough": ["oh"],
        "ee": ["ee"],
        "ea": ["ee"],
        "ie": ["ee"],
        "ey": ["ee"],
        "oo": ["oo"],
        "ou": ["oo"],
        "ow": ["oh"],
        "oa": ["oh"],
        "oi": ["oh"],
        "oy": ["oh"],
        "ai": ["ah"],
        "ay": ["ah"],
        "au": ["oh"],
        "aw": ["oh"],
        "th": ["small"],
        "sh": ["oo"],
        "ch": ["oo"],
        "ph": ["fv"],
        "wh": ["oo"],
        "qu": ["oo"],
        "ck": ["small"],
        "ng": ["small"],
    }
    letters = {
        "a": "ah",
        "e": "small",
        "i": "ee",
        "o": "oh",
        "u": "oo",
        "y": "ee",
        "b": "mbp",
        "m": "mbp",
        "p": "mbp",
        "f": "fv",
        "v": "fv",
        "w": "oo",
        "q": "oo",
        "r": "oh",
        "l": "small",
        "t": "small",
        "d": "small",
        "n": "small",
        "s": "ee",
        "z": "ee",
        "c": "small",
        "k": "small",
        "g": "small",
        "h": "ah",
        "j": "ee",
        "x": "small",
    }
    out: list[str] = []
    i = 0
    while i < len(text):
        matched = False
        for size in (4, 3, 2):
            chunk = text[i : i + size]
            if chunk in pairs:
                out.extend(pairs[chunk])
                i += size
                matched = True
                break
        if matched:
            continue
        out.append(letters.get(text[i], "small"))
        i += 1
    compact: list[str] = []
    for item in out:
        if not compact or compact[-1] != item:
            compact.append(item)
    return compact or ["small"]


def transcribe(source: Path) -> list[tuple[float, float, str]]:
    import whisper

    model = whisper.load_model("base")
    result = model.transcribe(str(source), language="en", word_timestamps=True, fp16=False)
    words: list[tuple[float, float, str]] = []
    for segment in result["segments"]:
        for word in segment.get("words") or []:
            text = str(word["word"]).strip()
            if text:
                words.append((float(word["start"]), float(word["end"]), text))
    return words


def align_script(
    script: list[str], heard: list[tuple[float, float, str]]
) -> list[tuple[float, float, str]]:
    if not script:
        return heard
    if not heard:
        return []
    left = [normalize(word) for word in script]
    right = [normalize(word) for _, _, word in heard]
    matcher = SequenceMatcher(a=left, b=right, autojunk=False)
    timed: list[tuple[float, float, str] | None] = [None] * len(script)
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            for offset in range(i2 - i1):
                start, end, _ = heard[j1 + offset]
                timed[i1 + offset] = (start, end, script[i1 + offset])
        elif tag in {"replace", "delete"} and i2 > i1:
            if j2 > j1:
                start = heard[j1][0]
                end = heard[j2 - 1][1]
            else:
                start = heard[max(j1 - 1, 0)][1]
                end = heard[min(j1, len(heard) - 1)][0]
                if end <= start:
                    end = start + 0.18 * (i2 - i1)
            span = max(end - start, 0.08 * (i2 - i1))
            step = span / (i2 - i1)
            for offset in range(i2 - i1):
                timed[i1 + offset] = (
                    start + offset * step,
                    start + (offset + 1) * step,
                    script[i1 + offset],
                )
    # Fill any remaining gaps from neighbors so every spoken word has a time.
    for index, item in enumerate(timed):
        if item is not None:
            continue
        prev_end = next((timed[j][1] for j in range(index - 1, -1, -1) if timed[j]), 0.0)
        next_start = next(
            (timed[j][0] for j in range(index + 1, len(timed)) if timed[j]),
            prev_end + 0.2,
        )
        timed[index] = (prev_end, max(next_start, prev_end + 0.08), script[index])
    aligned = [item for item in timed if item is not None]
    repaired: list[tuple[float, float, str]] = []
    for start, end, word in aligned:
        if repaired and start < repaired[-1][1] - 0.01:
            start = repaired[-1][1]
            if end <= start:
                end = start + 0.10
        if end <= start:
            end = start + 0.08
        repaired.append((start, end, word))
    return repaired


def viseme_track(words: list[tuple[float, float, str]]) -> list[tuple[float, float, str]]:
    track: list[tuple[float, float, str]] = []
    for index, (start, end, word) in enumerate(words):
        end = max(end, start + 0.06)
        if index + 1 < len(words):
            end = min(end, words[index + 1][0])
        shapes = visemes_for(word)
        weights = [1.55 if shape in {"ah", "ee", "oh", "oo"} else 1.0 for shape in shapes]
        total = sum(weights) or 1.0
        cursor = start
        span = max(end - start, 0.05)
        for shape, weight in zip(shapes, weights):
            duration = span * weight / total
            track.append((cursor, cursor + duration, shape))
            cursor += duration
        if index + 1 < len(words):
            gap_start = end
            gap_end = words[index + 1][0]
            gap = gap_end - gap_start
            if gap > 0.05:
                hold = shapes[-1] if gap < 0.16 and shapes else "rest"
                track.append((gap_start, gap_end, hold))
    return track


def shape_at(track: list[tuple[float, float, str]], time: float) -> tuple[str, str, float]:
    if not track or time < track[0][0] - 0.02:
        return "rest", "rest", 0.0
    current = track[-1]
    nxt = "rest"
    for index, item in enumerate(track):
        if item[0] <= time < item[1]:
            current = item
            if index + 1 < len(track):
                nxt = track[index + 1][2]
            break
        if time < item[0]:
            return "rest", "rest", 0.0
    start, end, shape = current
    remain = end - time
    blend_amt = 0.0
    if remain < 0.028 and nxt != shape:
        blend_amt = 0.55 * (1 - max(remain, 0) / 0.028)
    return shape, nxt, blend_amt


def frame_energy(source: Path, frames: int, fps: float) -> np.ndarray:
    wav_path = WORK / "audio.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(source), "-ac", "1", "-ar", "16000", str(wav_path)],
        check=True,
        capture_output=True,
    )
    with wave.open(str(wav_path), "rb") as handle:
        pcm = array.array("h")
        pcm.frombytes(handle.readframes(handle.getnframes()))
    samples = np.frombuffer(pcm, dtype=np.int16).astype(np.float32)
    energy = np.zeros(frames, dtype=np.float32)
    width = max(int(16000 / fps), 1)
    for index in range(frames):
        start = int(index / fps * 16000)
        chunk = samples[start : start + width]
        energy[index] = float(np.sqrt(np.mean(chunk * chunk))) if len(chunk) else 0.0
    return energy


def blink_amount(time: float) -> float:
    # Natural blinks about every three seconds, with a short close and reopen.
    period = 3.15
    phase = (time + 0.8) % period
    if phase < 0.06:
        return phase / 0.06
    if phase < 0.12:
        return 1.0
    if phase < 0.20:
        return 1 - (phase - 0.12) / 0.08
    # A second, slightly later blink pattern so the rhythm is not mechanical.
    phase2 = (time + 2.1) % 4.4
    if 0 <= phase2 < 0.05:
        return phase2 / 0.05
    if phase2 < 0.10:
        return 1.0
    if phase2 < 0.17:
        return 1 - (phase2 - 0.10) / 0.07
    return 0.0


def process(rel: Path, faces: dict[str, np.ndarray]) -> None:
    source = original_for(rel)
    dest = CAMPAIGNS / rel
    width, height, fps, has_audio = video_info(source)
    duration = float(probe(source, "format=duration"))
    frames = max(int(round(duration * fps)), 1)
    card_h = int(height * 0.46)

    track: list[tuple[float, float, str]] = []
    energy = np.zeros(frames, dtype=np.float32)
    silence = 1e9
    if has_audio:
        heard = transcribe(source)
        script = narration_for(rel)
        words = align_script(tokenize(script), heard) if script else heard
        track = viseme_track(words)
        energy = frame_energy(source, frames, fps)
        spoken = energy[energy > 1]
        silence = float(np.percentile(spoken, 12)) if len(spoken) else 80.0
        silence = max(silence, 70.0)

    decoder = subprocess.Popen(
        ["ffmpeg", "-i", str(source), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )
    out_tmp = WORK / f"{rel.stem}-human.mp4"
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
        time = written / fps
        shape, nxt, amount = shape_at(track, time + 0.04)
        if has_audio and energy[min(written, len(energy) - 1)] < silence and shape == "rest":
            shape, nxt, amount = "rest", "rest", 0.0
        elif has_audio and energy[min(written, len(energy) - 1)] < 18:
            shape, nxt, amount = "rest", "rest", 0.0
        elif (
            has_audio
            and shape == "rest"
            and energy[min(written, len(energy) - 1)] >= silence
        ):
            shape, nxt, amount = "small", "small", 0.0
        face = faces.get(shape, faces["rest"])
        if amount > 0:
            face = blend(
                face,
                faces.get(nxt, faces["rest"]),
                mouth_mask(*face.shape[:2]),
                amount,
            )
        face = with_blink(face, faces["blink"], blink_amount(time))
        angle = 4.6 * math.sin(time * 0.92) + 1.6 * math.sin(time * 1.7 + 0.6)
        nod = 22.0 * math.sin(time * 1.25 + 0.3)
        sway = 16.0 * math.sin(time * 0.72 + 0.4)
        if shape != "rest":
            nod += 4.0 * math.sin(time * 4.8)
            sway += 3.0 * math.sin(time * 2.2)
        overlay = card(face, card_h, angle, nod, sway)
        frame = Image.frombytes("RGB", (width, height), raw).convert("RGBA")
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
            str(dest.with_name(dest.stem + "-poster.jpg")),
        ],
        check=True,
        capture_output=True,
    )
    print(f"updated {rel.as_posix()} ({written} frames, cues {len(track)})", flush=True)


def save_previews(faces: dict[str, np.ndarray]) -> None:
    preview = WORK / "previews"
    preview.mkdir(parents=True, exist_ok=True)
    for name, face in faces.items():
        image = Image.fromarray(np.clip(face, 0, 255).astype(np.uint8))
        image.crop((300, 280, 580, 540)).save(preview / f"{name}.jpg", quality=92)
    blinked = with_blink(faces["ah"], faces["blink"], 1.0)
    Image.fromarray(np.clip(blinked, 0, 255).astype(np.uint8)).crop((300, 280, 580, 540)).save(
        preview / "ah-blink.jpg", quality=92
    )


def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    faces = build_faces()
    save_previews(faces)
    only = sys.argv[1] if len(sys.argv) > 1 else None
    for rel in VIDEOS:
        if only and rel.as_posix() != only and rel.name != only:
            continue
        process(rel, faces)


if __name__ == "__main__":
    main()
