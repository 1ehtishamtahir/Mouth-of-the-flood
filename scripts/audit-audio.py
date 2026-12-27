"""Audits all 9 voice clips against data/voice-ledger.json and verifies all 6 splice pairs."""
import json
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEDGER_PATH = ROOT / "data" / "voice-ledger.json"


def analyze_wav(path: Path) -> dict:
    with wave.open(str(path), "rb") as w:
        rate = w.getframerate()
        channels = w.getnchannels()
        width = w.getsampwidth()
        frames = w.getnframes()
        raw = w.readframes(frames)

    assert channels == 1, f"{path.name}: expected mono, got {channels}ch"
    assert width == 2, f"{path.name}: expected 16-bit PCM, got {width * 8}-bit"
    assert frames > 0, f"{path.name}: empty WAV"

    samples = struct.unpack(f"<{frames}h", raw)
    peak = max(abs(s) for s in samples) / 32768.0
    duration = frames / rate
    assert peak > 0.05, f"{path.name}: audio appears nearly silent (peak={peak:.3f})"
    return {"rate": rate, "duration": duration, "peak": peak, "bytes": path.stat().st_size}


def main() -> None:
    ledger = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    clips = ledger["clips"]
    assert len(clips) == 9, f"Expected 9 clips in ledger, found {len(clips)}"
    notice = ROOT / ledger["attributionNotice"]
    assert notice.exists(), f"Missing attribution notice: {notice}"

    stats = {}
    for entry in clips:
        wav_path = ROOT / entry["file"]
        assert wav_path.exists(), f"Missing clip: {wav_path}"
        info = analyze_wav(wav_path)
        stats[entry["id"]] = info
        print(
            f"  #{entry['id']} {wav_path.name:6s} | {info['rate']}Hz | {info['duration']:.2f}s | "
            f"peak={info['peak']:.2f} | \"{entry['text']}\""
        )

    rate = ledger["splicePlaybackRate"]
    print(f"\nAuditing all 6 counterfeit splice pairs at {rate}x speed:")
    for boat_id in (0, 1):
        for route_id in (2, 3, 4):
            boat_txt = clips[boat_id]["text"]
            route_txt = clips[route_id]["text"]
            spliced_dur = (stats[boat_id]["duration"] + stats[route_id]["duration"]) / rate
            assert 1.0 <= spliced_dur <= 3.5, f"Unexpected splice duration {spliced_dur:.2f}s"
            print(f"  Splice \"{boat_txt}, {route_txt}\" -> {spliced_dur:.2f}s (OK)")

    print("\nPhase 3 audio clip & splice-pair audit PASSED (9 clips, 6 splice pairs, notice present).")


if __name__ == "__main__":
    main()
