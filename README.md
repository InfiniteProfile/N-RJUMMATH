# NŪRJUMMATH

**ONE UNIVERSE · INFINITE PROFILES · ENDLESS LIGHT**

A lightweight, fictional Islamic-inspired profile universe built with vanilla HTML, CSS, and JavaScript.

## Files

- `index.html` — application shell, metadata, navigation and search.
- `style.css` — responsive layout and NŪRJUMMATH visual identity.
- `script.js` — deterministic profile/post generation, routing, search, media viewer, language toggle, IndexedDB cache, and continuous feed.
- `README.md` — this guide.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static web server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

No build step, framework, external library, API key, account, or backend is required.

## Features

- Deterministic profile identities derived from BigInt profile indices.
- Permanent decimal profile IDs encoded and decoded with `BigInt`; the entered ID is never converted through `Number`, `parseInt`, or `parseFloat`.
- Numeric ID lookup supports arbitrarily long decimal strings within the browser's available memory and execution time.
- Incremental name, username, country, city, and profession search. Search scans in small idle-time slices rather than freezing the UI or stopping at an arbitrary first-page limit.
- Automatically appended profile feed with IntersectionObserver and a scroll/resize fallback.
- Bounded feed DOM with a spacer to keep long browsing sessions lighter.
- English/Arabic interface toggle and right-to-left Arabic layout.
- Friday Jummah banner and attributed Quran/Hadith excerpts already present in the original project.
- CSS-generated artwork only. No CSS thumbnail is represented as a real photograph or playable media file.
- Local IndexedDB cache under the new `nurjummath` database name.

## Notes

- All people, profile details, posts, engagement counts, and visual media are fictional/generated locally.
- The video/audio controls are visual simulations, not real media playback.
- The feed and search are generated on demand. Extremely long-running sessions still depend on the device's available memory, CPU time, and browser limits.
- The supplied source ZIP contained only the three original source files and no standalone photo/video/audio assets, so the redesign continues to use clearly synthetic CSS artwork.
- Religious excerpts retain the wording and references supplied in the original project. Verify religious translations and references with qualified sources before republishing.

## Verification performed

- JavaScript syntax validation with Node.js (`node --check`).
- BigInt ID round-trip tests, including a 39-digit generated ID.
- Static checks for old branding, IndexedDB rename, removal of the old 3,000/150,000 search caps, and presence of the observer fallback.

A headless browser smoke test was attempted, but this execution environment blocked browser navigation. Therefore a full interactive visual/device test is not claimed.
