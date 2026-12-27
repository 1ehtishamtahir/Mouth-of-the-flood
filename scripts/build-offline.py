import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
DIST = ROOT / "dist"


def data_url(path: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def main() -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    tpl = (SRC / "template.html").read_text(encoding="utf-8")
    core_raw = (SRC / "engine" / "core.js").read_text(encoding="utf-8")
    core = "\n".join(line.removeprefix("export ") for line in core_raw.splitlines())
    art = data_url(SRC / "assets" / "backdrop.png", "image/png")
    audio = [data_url(SRC / "audio" / "clips" / f"{i}.wav", "audio/wav") for i in range(9)]

    html = (
        tpl.replace("ART)", art + ")")
        .replace("CORE", core)
        .replace("AUDIO", json.dumps(audio))
    )
    out = DIST / "Mouth-of-the-Flood.html"
    out.write_text(html, encoding="utf-8")
    print(f"Built {out} ({out.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
