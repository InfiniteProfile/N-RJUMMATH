# NŪRJUMMATH

**ONE UNIVERSE · INFINITE PROFILES · ENDLESS LIGHT**

A lightweight, fictional Islamic-inspired profile universe built with vanilla HTML, CSS, and JavaScript.

## Files

- `index.html` — application shell, metadata, navigation and search.
- `style.css` — responsive layout and NŪRJUMMATH visual identity.
- `script.js` — deterministic profile/post generation, routing, shared search resolver, media viewer, language toggle, IndexedDB cache, and continuous feed.

## Run locally

Open `index.html` in a modern browser, or serve this folder with a static web server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

No framework, build step, API key, account, or backend is required.

## Search and profile identity

The header search and the Profiles directory use the same `searchProfiles()` resolver.

- **Permanent profile IDs:** decoded directly with `BigInt`. The entered ID is never converted to a JavaScript `Number`, `parseInt`, or `parseFloat`. IDs with more digits than JavaScript's safe integer range remain exact.
- **Short numeric search:** a short number is accepted as a profile sequence index for convenience. A permanent ID is always matched first.
- **Names:** a seeded, shuffled catalogue contains all 376 configured first-name/surname pairings. Exact and partial searches are matched against the full catalogue rather than scanning an arbitrary number of generated profiles. Search is case-insensitive and diacritic-insensitive.
- **Usernames:** each username contains a base-36 sequence token. The token is decoded with `BigInt`, then the generated username is checked before opening the profile. This resolves exact usernames directly, including usernames belonging to extremely large profile indices. Both `username` and `@username` work.
- **Combined searches:** words can match across profile fields, such as name + profession + country. Country, city, profession, and interests are included in the resolver.
- Search suggestions and directory cards show the matching profile's ID without expanding the search input.

Names are generated deterministically from the configured name catalogue. Since a finite source list cannot provide infinitely many distinct human names, names repeat after the catalogue cycle; profile IDs and usernames remain unique and are the correct way to identify a particular profile when names repeat.

## Other features

- Deterministic profile identities and posts.
- Automatically appended profile feed with IntersectionObserver and a scroll/resize fallback.
- Bounded feed DOM with a spacer to reduce long-session memory use.
- English/Arabic interface toggle and right-to-left Arabic layout.
- Friday Jummah banner and attributed Quran/Hadith excerpts already present in the supplied project.
- CSS-generated artwork only. No CSS thumbnail is represented as a real photograph or playable media file.
- Local IndexedDB cache under the `nurjummath` database name.

## Media and content notes

- All people, profile details, posts, engagement counts, and visual media are fictional/generated locally.
- Video/audio controls are visual simulations, not real media playback.
- The supplied ZIP contained only the three source files and no separate photo/video/audio assets.
- Religious excerpts and their references are retained from the supplied source. Verify religious translations and references with qualified sources before republishing.

## Verification performed

- `node --check script.js` passes.
- Automated in-memory tests passed for all 376 exact name combinations, all 376 first-cycle usernames, and all 376 first-cycle permanent IDs.
- Additional tests passed for partial name search, partial username search, `@username`, accent-insensitive matching, combined multi-field searches, invalid numeric IDs, and a 50-digit profile sequence index / generated profile ID round-trip.
- A full interactive browser and physical-device test was not performed in this environment.
