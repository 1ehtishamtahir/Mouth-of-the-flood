"""Validates data/Playtest.csv schema and grades sessions against PLAYTEST_PROTOCOL.md thresholds."""
import csv
import statistics
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "data" / "Playtest.csv"

EXPECTED_HEADERS = [
    "Anonymous ID",
    "Condition",
    "Chart",
    "Sound enabled",
    "Seconds to choose",
    "Identified both sources by turn 3",
    "Finished in 5 min",
    "Rewinds",
    "Hints",
    "Voluntarily started next chart",
    "Enjoyment 1-5",
    "Clarity 1-5",
    "Fairness 1-5",
    "Surprise 1-5",
    "What felt unfair",
    "Memorable moment",
]


def is_yes(val: str) -> bool:
    return val.strip().lower() in {"yes", "y", "true", "1"}


def main() -> None:
    assert CSV_PATH.exists(), f"Missing {CSV_PATH}"
    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        assert reader.fieldnames == EXPECTED_HEADERS, f"Header mismatch: {reader.fieldnames}"
        rows = [r for r in reader if any(v.strip() for v in r.values())]

    print(f"Playtest.csv schema: VALID ({len(EXPECTED_HEADERS)} columns)")
    if not rows:
        print("Recorded human sessions: 0 (awaiting human playtest participants — no synthetic data fabricated).")
        return

    n = len(rows)
    times = [float(r["Seconds to choose"]) for r in rows if r["Seconds to choose"].strip()]
    med_time = statistics.median(times) if times else None
    id_rate = sum(is_yes(r["Identified both sources by turn 3"]) for r in rows) / n
    fin_rate = sum(is_yes(r["Finished in 5 min"]) for r in rows) / n
    rep_rate = sum(is_yes(r["Voluntarily started next chart"]) for r in rows) / n

    print(f"Recorded human sessions: {n}")
    if med_time is not None:
        print(f"  Median first choice: {med_time:.1f}s (target < 20s) -> {'PASS' if med_time < 20 else 'FAIL'}")
    print(f"  Identified both sources by turn 3: {id_rate:.0%} (target >= 80%) -> {'PASS' if id_rate >= 0.8 else 'FAIL'}")
    print(f"  Finished in 5 min: {fin_rate:.0%} (target >= 70%) -> {'PASS' if fin_rate >= 0.7 else 'FAIL'}")
    print(f"  Voluntary next chart: {rep_rate:.0%} (target >= 60%) -> {'PASS' if rep_rate >= 0.6 else 'FAIL'}")


if __name__ == "__main__":
    main()
