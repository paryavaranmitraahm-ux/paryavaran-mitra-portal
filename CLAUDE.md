# Paryavaran Mitra Student Volunteering Portal

React + Vite + TypeScript + Tailwind + Three.js PWA (Vercel) with a zero-cost Google Apps Script + Google Sheets + Google Drive backend. Full schema and wire contract: `docs/ARCHITECTURE_AND_API.md`. Backend setup: `gas/DEPLOYMENT_GUIDE.md`.

## Strict multi-model delegation policy (repo-wide)

Apply these roles whenever work is delegated or a subagent is spawned.

- **Claude Opus - high-level thinking and critical engineering:** system architecture, Google Sheet schema, `gas/Setup.gs` and `gas/Code.gs`, HMAC-SHA256 session tokens, salted SHA-256 PIN hashing, `LockService` concurrency, server-side approval gate, Drive photo storage and Star-to-Keep, final security/parity audit.
- **Claude Sonnet - research and medium implementation:** inspecting frontend files, wiring the live transport in `src/lib/api.ts`, hiding demo-only controls in live mode, `vercel.json` / `.env.example`, logo check, unit tests and build checks.
- **Claude Haiku - Git and GitHub ONLY:** `git init`, `.gitignore`, `git status`, `git add`, conventional commits, branches, and push if a remote is configured. Never use Haiku for coding, debugging or architecture.

## UI preservation lock

Never restyle, simplify or alter the Architectural Eco-Luxury UI, typography, colors, modals/slide-overs, or Adaptive 3D / Lite Mode. Touch UI files only to conditionally hide demo-only controls when live backend mode is active.

## Explicit exclusions

- No WhatsApp links, buttons or API.
- No batch / academic-year system.
- No online certificate generator.
- No video uploads. Photos only: 1-2 compressed JPEG/PNG/WebP per submission.

## Frontend is the source of truth for data contracts

`src/types/portal.ts` defines every shape. `src/lib/studentLogic.ts`, `src/lib/adminLogic.ts` and `src/lib/validation.ts` define the business rules and error strings. `gas/Code.gs` mirrors them. A change to a type or rule must be made on both sides and in `docs/ARCHITECTURE_AND_API.md`.

Mock mode must keep working when `VITE_APPS_SCRIPT_URL` is blank.

## CORS-safe transport

Every frontend-to-backend call is a `POST` to the web app URL with `Content-Type: text/plain;charset=utf-8`, `redirect: 'follow'`, and body `JSON.stringify({ action, token, payload })`. Never send `application/json` or custom headers: Apps Script cannot answer a CORS preflight. The reply is always HTTP 200 with `{ ok, data?, error?, code? }`.

## Backend rules

- **Concurrency:** every mutating action runs entirely inside `LockService.getScriptLock().waitLock(15000)` with `try/finally releaseLock()`, and calls `SpreadsheetApp.flush()` before release.
- **Secrets:** `ADMIN_PASSCODE`, `HMAC_SECRET` and `PIN_PEPPER` live only in Apps Script Script Properties. Never in frontend code, the Sheet, or Git. The one exception is the documented `2026` placeholder in `gas/Code.gs` (`PLACEHOLDER_ADMIN_PASSCODE_`), seeded by `setupPortal()`; admin sign-in is refused until it is replaced.
- **PINs:** 4 digits, stored only as SHA-256 with a per-user random salt. Never store or log plaintext.
- **Tokens:** HMAC-SHA256 signed, 7-day expiry, verified on every authenticated action. Identity comes from the token, never from the payload.
- **Approval gate:** Pending/Rejected students may only call `getStudentProfileByEmail` for themselves. Enforce this on the server; UI gating is not security.
- **Sheet:** stays private. The web app executes as the owner with access "Anyone". Write user text only through the encoding helpers in `Code.gs`, which block formula injection and type coercion.
- **Drive:** photos go to `Paryavaran_Mitra_Portal/Submissions/<email>/`. At most 2 per submission, 600 KB each, JPEG/PNG/WebP only, shared as anyone-with-link view. Never trust a client-supplied file ID, URL or `starred` flag. Starring copies a photo into `Keep_Forever_Highlights`; unstarring trashes only that copy.
- **Apps Script style:** plain ES2019-style JavaScript, no top-level Google service calls (tests load both `.gs` files in a Node `vm`). Helpers end in `_` so they stay private.
- After any change to `gas/*.gs`, the deployed web app must be updated with Manage deployments > Edit > New version.

## Checks

`npx tsc --noEmit`, `npx vite build`, and `npx tsx --test src/lib/*.test.ts`.
