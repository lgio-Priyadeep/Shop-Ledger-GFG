# Repository Guidelines

## Project Structure

ShopLedger is a CommonJS Node.js and Express application. `server.js` wires middleware and API routes; `routes/` contains HTTP handlers; `lib/` contains billing, inventory, ledger, tax, reporting, and JSON store logic. The browser UI lives in `public/` (`index.html`, `js/`, and `css/`). `config.js` holds app defaults, `data/db.json` is the local data store, and `docs/architecture.svg` shows the architecture. Keep changes in the layer that owns the behavior: route parsing in `routes/`, domain rules in `lib/`.

## Build, Run, and Test

- `npm install` installs dependencies from `package-lock.json`.
- `npm start` launches the server at `http://localhost:3000` (or the port in `PORT`).
- `npm test` is currently a placeholder and exits with an error; no project test suite is configured.

There is no separate build or lint command. For a code change, start the app and manually check the affected API or browser flow; avoid leaving sample edits in `data/db.json`.

## Coding Style

Use the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, single-quoted strings, and semicolons. Preserve the established function and module patterns rather than introducing a formatter or framework. Use descriptive lower camel case for variables and functions, and lowercase filenames such as `routes/products.js` or `lib/pricing.js`.

## Testing Guidelines

No test framework, test directory, or coverage target is configured. If adding tests, first add a real test runner and a working `npm test` script; name files clearly (for example, `pricing.test.js`) and cover relevant edge cases, especially totals, tax, inventory, and ledger updates. Until then, document manual checks in the pull request.

## Commits and Pull Requests

Git history is not available in this checkout, so no repository-specific commit convention can be confirmed. Use a short imperative commit subject (for example, `Fix invoice rounding`). Pull requests should explain the user-visible change, list manual checks, link related issues when applicable, and include screenshots for UI changes. Call out any changes to persisted data or configuration.

## Data and Configuration

The app reads and writes `data/db.json`; do not replace its contents with local test data in a change. Keep environment-specific values out of committed files, and avoid exposing real customer or business data in examples, logs, or screenshots.
