# NŪRJUMMATH

**ONE UNIVERSE · INFINITE PROFILES · ENDLESS LIGHT**

A lightweight, fictional Islamic-inspired profile universe built with vanilla HTML, CSS, and JavaScript.

## Files

- `index.html` — application shell, branding, navigation, and header search control.
- `style.css` — responsive styling and the NŪRJUMMATH visual identity.
- `script.js` — deterministic profile/post generation, routing, search resolver, media viewer, language toggle, IndexedDB cache, and continuous feed.
- `search.test.cjs` — repeatable automated tests for numeric, name, username, legacy username, and catch-all search.

## Run locally

Open `index.html` in a modern browser, or serve this folder with a static web server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Search behavior

The header autocomplete, search icon, Enter key, and Profiles directory all use the same `searchProfiles()` resolver.

- **Numeric profile numbers:** typing `1`, `2`, `3`, or `4` opens profile #1, #2, #3, or #4. `0` is an alias for profile #1.
- **Permanent numeric IDs:** a complete generated ID is decoded exactly with `BigInt`; it is never converted to a JavaScript `Number`, `parseInt`, or `parseFloat`.
- **Current usernames:** complete usernames, with or without `@`, resolve directly from their base-36 sequence suffix. Search is case-insensitive.
- **Legacy usernames:** exact usernames produced by the original JUMMĀNŪR seeded-random identity generator are also recognized for indexes within JavaScript's exact integer range. Legacy profile links carry a `legacy=1` route marker so the old identity is restored when opened.
- **Names and search combinations:** all 376 configured first-name/surname combinations are searched, alongside username, country, city, profession, and interests. Matching is case- and diacritic-insensitive and supports combined terms.
- **Arbitrary input:** when no catalogue result exists, any non-empty search text deterministically creates a profile using that text as its display name. The generated username and numeric ID remain stable, and its profile link carries the search text so refreshes recreate the same profile without a backend.
- **Search controls:** visitors can use live suggestions, press Enter, or click the magnifying-glass button.

Since this is a static, client-side project with no account database, generated profiles are fictional and are recreated locally by deterministic rules. Arbitrary-search profile links preserve their display name via the query string; copying only their numeric ID opens the deterministic base identity for that ID.

## Other features

- Deterministic generated profiles and posts.
- Automatically appended feed with IntersectionObserver and scroll/resize fallback.
- Bounded feed DOM intended to reduce memory use in long sessions.
- English/Arabic interface toggle and right-to-left Arabic layout.
- Friday Jummah banner and attributed Quran/Hadith excerpts retained from the source project.
- CSS-generated artwork only. No CSS thumbnail is represented as real photography or playable media.
- IndexedDB cache under the `nurjummath` database name.

## Test search behavior

Requires Node.js 18 or newer:

```bash
node search.test.cjs
```

The test suite checks:

- All 376 configured name combinations.
- Current usernames and `@username` lookups.
- Original-generation legacy usernames.
- Numeric profile numbers 1–4.
- Exact long IDs, including 129-digit IDs.
- Partial, case-insensitive, diacritic-insensitive, and combined-field search.
- Arbitrary names and handles, including Arabic, reproducible IDs, usernames, and profile links.

## Limitations

There is no server-side/global account database. Profiles are generated deterministically inside each browser. CSS thumbnails are illustrations, and audio/video controls remain simulated because the supplied project contains no real media assets. Physical-device and full interactive browser testing should still be performed before public deployment.
