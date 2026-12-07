# Data workflow

Edit the JSON files in this directory, then rebuild the single-file app:

```bash
node build-data.mjs
```

The build embeds the JSON back into `index.html`; no runtime fetch is used.

`data/sz-fare-data.json` contains the official 351-station Shenzhen Metro fare matrix (plus MTR fare matrices and AEL fares).

Before shipping a data change:

1. `node build-data.mjs`
2. Run the route/offline/UI regression checks.
3. Bump `const CACHE` in `sw.js` so installed PWAs update.
4. Rebuild the APK separately if the APK should carry the data.

Rules:

- Keep valid JSON.
- Keep `common-bus-data.json` route stop IDs consistent with its `stops`.
- Keep `sz-fare-data.json` matrix dimensions consistent with `szNames` / `szN`.
- `data/sz-fare-data.json` holds the Shenzhen Metro fare matrix; do not rename its token.
- Do not rename the four `<script id=...>` blocks without updating `build-data.mjs`.
