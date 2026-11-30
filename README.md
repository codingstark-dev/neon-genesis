# Third Impact

An Evangelion-inspired fan game rendered entirely in ASCII glyphs and dithering, built from scratch for the browser. No game engine, no build step, and no external art: every sprite, sound, and shader is made in code.

**Play:** https://codingstark-dev.github.io/neon-genesis/

There are two versions:

| | 2D: dither story | 3D: ASCII temple |
|---|---|---|
| Path | [`/2d/`](https://codingstark-dev.github.io/neon-genesis/2d/) | [`/3d/`](https://codingstark-dev.github.io/neon-genesis/3d/) |
| Tech | Canvas 2D + a WebGL glyph shader | Three.js + a custom ASCII composite |
| What it is | Episode 1 as a playable story: the lakeside, the cage, Sachiel, the hospital, the rooftop | A walkable flooded temple deep in the GeoFront |

## 2D: the story

Episode 1, *Angel Attack*, playable from start to finish. Shinji waits at a payphone by the lake when the first Angel arrives. Then come Cage 7, the choice to pilot, the fight with Sachiel, the unfamiliar ceiling, and the rooftop with Toji and Kensuke. The writing stays in the characters' subtext: Gendo calls Rei "the spare", Misato hides behind a joke, and Toji hits first and talks later.

**Controls**

| Key | Action |
|---|---|
| WASD / arrows | move |
| Space | advance dialogue · hold to neutralize the A.T. Field |
| J / K | progressive knife / pallet rifle |
| Shift | dash |
| E | re-plug the umbilical cable |
| Q | Shinji's SDAT player |
| R | restart |

**Battle mechanics:** a 300 s internal battery once the umbilical cable is cut. You have to neutralize the A.T. Field before you can break the core. You can mash out of a grab, and collateral damage changes how the rooftop scene plays out. If armor, battery or sync falls too low, Unit-01 goes berserk.

Jump straight to a scene with a URL hash: `#street`, `#cage`, `#battle`, `#hospital`, `#rooftop`.

## 3D: the flooded sector

A temple nave in the GeoFront, half sunk in a lake. A great stair rises out of the water to fluted colonnades, a sealed door sits between braziers, and a dead Angel lies in the shallows.

| Key | Action |
|---|---|
| WASD / arrows | move (camera-relative) |
| Shift | run |
| F | toggle the ASCII pass |

## How it's made

### 2D (`2d/`)
- **A 320×180 virtual world drawn into three layers:** albedo, a light map, and a 3× supersampled sprite layer.
- **A two-pass WebGL shader.**
  - Pass one works out a colour and a glyph level for each cell.
  - Pass two draws each pixel from a font atlas sorted by ink coverage, with Bayer dithering, Sobel edge weight, a teal grade, tone mapping, a sprite rim light, A.T. Field screen-tearing and chromatic aberration.
  - Pass one does the expensive sampling once per cell, which cuts texture reads per pixel by about 4×.
- **Procedural pixel art:** characters, Evas and Angels are built from text pixel maps. Characters are rigged as cut-out puppets (head, torso, arms, legs) with walk and idle cycles.
- **Synthesized audio:** WebAudio produces the formant choir pad, cicadas, sirens and sound effects. There are no audio files.

### 3D (`3d/`)
- **Three render passes:**
  1. The world renders into an HDR target with a depth texture.
  2. The pilot renders alone into a second target.
  3. A composite turns the world into glyphs, depth-tests the pilot against it so pillars still hide him, and renders him in half-size glyphs.
- **The glyph pass:**
  - It uses a 70-character mixed set. Each cell picks randomly among glyphs of similar ink coverage and re-rolls every few frames, so surfaces read as moving text rather than stripes.
  - The lake writes alpha 0 and stays a smooth haze.
  - Bloom comes from the HDR mip chain.
- **An orthographic camera:** the lighting and depth are real 3D, but it reads like a 2D isometric game.
- **A procedurally rigged pilot:**
  - The gait phase is driven by distance travelled, so feet don't slide.
  - Idle, walk and run blend together, with knee flex in the swing, arms countering the legs, hip and shoulder twist, and leaning into turns.
  - He keeps Shinji's slouch.
- **Instanced geometry** for the colonnades, flagstones and walls. It runs at 120 fps on a laptop GPU.

## Run locally

Any static server works:

```bash
python3 -m http.server 8642
# open http://localhost:8642/
```

**Optional:** the 2D game will use full-body character art from `assets/characters/*.png` and `assets/angels/art/sachiel.png` if those files exist. Without them, it uses its own pixel sprites. Those files aren't included here.

## Credits

Code, pixel art, 3D scene, shaders and audio are original work for this project. Three.js (MIT) is vendored in `3d/vendor/`.

*Neon Genesis Evangelion* and its characters belong to Gainax / khara. This is a non-commercial fan project and isn't affiliated with or endorsed by the rights holders.
