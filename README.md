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

- **Numeric profile numbers:** public IDs are now simple one-based numbers: profile index 0 displays exactly `Profile ID: 1`, index 1 displays `Profile ID: 2`, and so on. Typing `1`, `2`, `3`, `4`, or any larger integer opens that exact numbered profile. Prefixes such as `#101`, `profile 101`, `user 101`, `id: 101`, `Profile ID:1`, and `Profile ID: 1` are also accepted. The header search button and Enter key open the exact profile directly. `0` remains an alias for profile #1. BigInt keeps extremely long ordinals exact.
- **Permanent numeric IDs:** regular profiles display their ordinal as the public ID (`1`, `2`, `3`, …), not the old multiplied/encoded decimal. IDs are handled with `BigInt` and are never converted to JavaScript `Number`, `parseInt`, or `parseFloat`. Custom-search IDs reversibly encode the exact search phrase, so searching a custom profile's displayed ID recreates that same custom profile.
- **Current usernames:** complete usernames, with or without `@`, resolve directly from their base-36 sequence suffix. Custom usernames encode their original query in the suffix, so spaces, punctuation, and Unicode can be restored exactly. Search is case-insensitive.
- **Legacy usernames:** exact usernames produced by the previous seeded-random identity generator are also recognized for indexes within JavaScript's exact integer range. Legacy profile links carry a `legacy=1` route marker so the old identity is restored when opened.
- **Names and search combinations:** all 376 configured first-name/surname combinations are searched, alongside username, country, city, profession, and interests. Matching is case- and diacritic-insensitive and supports combined terms.
- **Arbitrary input:** when no catalogue result exists, any non-empty search text deterministically creates a profile using that text as its display name. Its numeric ID and username are independently resolvable without a server or local mapping table.
- **Search controls:** visitors can use live suggestions, press Enter, or click the magnifying-glass button.

Since this is a static, client-side project with no account database, generated profiles are fictional and are recreated locally by deterministic rules. Custom-search profile IDs are now self-decoding numeric strings, so a copied numeric ID can reopen the same arbitrary-name profile on another browser without requiring its local history.

## Other features

- Deterministic generated profiles and posts, with independently generated post authors.
- Profile timelines mix the profile owner with other generated actors in a seeded, repeatable order and keep extending while scrolling.
- Automatically appended, shuffled mixed homepage feed: every eight-item block contains six story posts and two profile-discovery cards in a deterministic randomized order; both continue indefinitely with IntersectionObserver and scroll/resize fallback.
- Bounded feed DOM intended to reduce memory use in long sessions.
- English/Arabic interface toggle and right-to-left Arabic layout.
- Friday Jummah banner and attributed Quran/Hadith excerpts retained from the source project.
- CSS-generated artwork only. No CSS thumbnail is represented as real photography or playable media.
- IndexedDB cache under the `nurjummath` database name.

## Test search behavior

Core search tests require Node.js 18 or newer:

```bash
node search.test.cjs
```

The header search-button interaction can also be checked in Chromium with Playwright installed:

```bash
python search-ui-smoke.py
```

The test suite checks:

- All 376 configured name combinations.
- Current usernames and `@username` lookups.
- Original-generation legacy usernames.
- Numeric profile numbers 1–5,000, prefixed ordinals, and 150-digit ordinals.
- Exact long IDs, including 129-digit IDs.
- Partial, case-insensitive, diacritic-insensitive, and combined-field search.
- Arbitrary names and handles, including Arabic, reproducible IDs, usernames, and profile links.
- Regression test for simple public IDs (`Profile ID: 1`, `Profile ID: 2`), plus `alpha` → displayed custom numeric ID → the same `Alpha` profile.
- Mixed homepage distribution and profile timeline author diversity.
- Compatibility test for old hashed custom IDs after the corresponding search phrase is searched once in the same browser.

## Limitations

There is no server-side/global account database. Profiles are generated deterministically inside each browser. CSS thumbnails are illustrations, and audio/video controls remain simulated because the supplied project contains no real media assets. Physical-device and full interactive browser testing should still be performed before public deployment.
