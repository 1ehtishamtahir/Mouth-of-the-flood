# Mouth of the Flood — Technical Architecture

## 1. System Overview
**Mouth of the Flood** is a zero-backend, deterministic 3D browser game built with **Three.js (WebGL)** for the live flooded delta environment and vanilla HTML5/CSS3/JS for the Station 08 radio console HUD. All game state, search logic, 3D rendering, audio playback, and UI updates execute locally in the client browser with `$0` runtime inference cost and zero external API dependencies.

```mermaid
flowchart TB
    subgraph Engine["Pure Game Engine (core.js)"]
        START["start(map)"]
        ADV["advance(s, route, jam, mode)"]
        CHOICES["choices(s)"]
        COUNT["countPaths(s)"]
        GEN["nextChart(last, assists, rng)"]
    end

    subgraph Runtime["Browser Controller & Three.js 3D View"]
        HIST["State History Stack (hist[])"]
        PREV["Speculative Preview (choose)"]
        HINT["Exhaustive DFS Solver (hint)"]
        AUDIO["Serial Audio Queue (say)"]
        SCENE["Three.js 3D Delta (deltaScene.js)"]
        DOM["Console HUD Renderer (draw)"]
    end

    START --> HIST
    HIST --> PREV --> ADV
    HIST --> HINT --> ADV
    HIST --> DOM
    HIST --> SCENE
    PREV --> SCENE
    PREV --> AUDIO
    GEN --> COUNT --> ADV
```

---

## 2. Core State Machine (`core.js`)

### State Schema
```ts
type Route = 0 | 1 | 2; // 0 = Bell, 1 = Mill, 2 = Jetty

interface TapeEntry {
  i: number;    // Turn index (0..7)
  route: Route; // Transmitted route
}

interface GameState {
  map: string;              // 8-char string of '0' | '1' | '2'
  i: number;                // Current turn (0..8)
  tape: TapeEntry[];        // Sliding window of last <= 3 calls
  fuse: boolean;            // True if single jammer is unused
  dead?: boolean;           // True if waiting boat sank on last transition
  attack?: [number, number] | null; // [nameSourceTurn, routeSourceTurn]
}
```

### Invariants
1. **Immutability**: `advance()` never mutates `s` or `s.tape`; every turn pushes a new snapshot onto `hist[]`.
2. **Strict Input Guard**: Throws `Error('illegal move')` if `s.dead`, `s.i >= 8`, `route` is not an integer in `{0, 1, 2}`, `route === +s.map[s.i]`, or `jam && !s.fuse`.
3. **Sliding Window**: `tape = [...s.tape, { i, route }].slice(-3)`.
4. **Splice Condition (`mode = 'splice'`)**:
   - `name = tape.find(c => c.i % 2 !== i % 2)`
   - `clip = name && i < 7 && mode !== 'off' && tape.find(c => c.route === +s.map[i + 1] && (mode === 'replay' ? c.i === name.i : c.i !== name.i))`
   - `dead = !!clip && !jam`
5. **Minimal Jamming Optimality**: Jamming prevents `dead` while still appending `{ i, route }` to `tape`. Proactive jamming on a safe turn never improves future tape states and only wastes `fuse`.

---

## 3. Search & Adaptive Generation

### Exhaustive DFS Hint Solver
- Searches the remaining binary choice tree (at most $2^8 = 256$ leaf paths).
- At each legal branch `r`, evaluates `v = advance(s, r)`; if `v.dead && s.fuse`, recurses on `advance(s, r, true)`.
- Returns the first guaranteed winning suffix `[[route, jam], ...]` or `null` if the current state is unwinnable.

### Adaptive Difficulty Director (`nextChart`)
Maps total `assists` (hints + rewinds used during the completed run) to a verified solution-count band via `countPaths(start(map))`:

| Assists Used | Band | Winning Paths (`countPaths`) | Fallback Chart |
|---|---|---:|---|
| `0` | **Expert** | `1 ≤ n < 10` | `20112102` (4 paths) |
| `1–2` | **Standard** | `10 ≤ n < 28` | `20100102` (12 paths) |
| `> 2` | **Recovery** | `n ≥ 28` | `20120120` (28 paths) |

- Performs up to 80 rejection-sampling attempts over uniform random 8-digit base-3 strings.
- Rejects `map === last` and `map[1] === map[2]`.
- Verified across 300 seeded runs (`verify.js`, LCG `seed = 5921`, 100 per band).

---

## 4. Audio Playback Pipeline

- **Clip Bank (`0.wav`–`8.wav`)**: 9 mono 16 kHz 16-bit PCM WAV files (~396 KB raw).
- **Queue Cancellation**: `say(ids)` increments a monotonic `serial` token and pauses any active `Audio` instance so rapid route previews, rewinds, or resets never overlap stale clips.
- **Counterfeit Pitch-Shift**: Clip IDs `>= 10` index `sounds[k % 10]` with `preservesPitch = false` and `playbackRate = 0.79`.
- **Failure Isolation**: `playing.play().catch(() => {})` ensures autoplay blocks or missing audio never break UI rendering or game progression.

---

## 5. Proposed Replay Serialization Format
For sharing runs, debugging, and regression testing:

```json
{
  "version": 1,
  "map": "20120120",
  "moves": [
    [0, false],
    [1, true],
    [0, false],
    [1, false],
    [2, false],
    [0, false],
    [1, false],
    [1, false]
  ]
}
```

**Validation rules on import**:
- `version === 1`
- `map` matches `/^[0-2]{8}$/`
- Each move `[route, jam]` passes `advance()` sequentially without throwing.

---

## 6. Build, Deployment & Bandwidth Model

### Single-File Offline Build (`build.py`)
Inlines three placeholders in `template.html`:
- `ART)` → Base64 PNG (`~4.52 MB`)
- `CORE` → Raw `core.js` (`1.7 KB`)
- `AUDIO` → JSON array of 9 Base64 WAV data URIs (`~528 KB`)
- Total compiled output: **`5.05 MB`** (`Mouth-of-the-Flood.html`).

### Static Hosting & Traffic Model
Using a conservative `5.2 MB` per cold load on static hosting (e.g., GitHub Pages, 100 GB/month soft bandwidth limit):

| Sessions / Month | Cold-Load Transfer | Runtime Inference Cost |
|---:|---:|---:|
| 100 | 0.52 GB | $0 |
| 1,000 | 5.20 GB | $0 |
| 10,000 | 52.00 GB | $0 |
