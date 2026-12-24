# Paryavaran Mitra Student Volunteering Portal

Orientation-Day registration, field-work drives, hour verification and coordinator tools for Paryavaran Mitra, Ahmedabad.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS and Three.js (with a Lite Mode for slower devices), hosted on Vercel.
- **Backend:** one Google Apps Script Web App (`gas/`).
- **Data:** a private Google Sheet. Submission photos go to Google Drive.

## Zero-cost architecture

```
Browser  ──POST (text/plain JSON)──>  Apps Script Web App  ──>  Google Sheet (private)
(Vercel)                              (runs as the owner)   └─>  Google Drive (photos)
```

There is no separate server or database to pay for. It runs within the free allowances of Vercel and a dedicated Google account, so their quotas apply, including 15 GB of Google storage.

Security in brief:

- The Sheet is never shared or published.
- Student PINs are stored only as salted hashes.
- Sessions are signed tokens that expire after 7 days, checked by the server on every signed-in request.
- Secrets live in Apps Script Script Properties, never in this repository.
- Uploaded photos are viewable by anyone who has their link.

## Local setup

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev      # http://localhost:3000
npm test
npm run lint     # type check
npm run build    # output in dist/
```

With no backend URL the app runs in **Mock Mode**, using sample data stored in the browser. To use the live backend, copy `.env.example` to `.env` and fill it in. Never commit `.env`.

| Variable | Meaning |
|---|---|
| `VITE_APPS_SCRIPT_URL` | The Apps Script Web App URL, ending in `/exec`. Blank means Mock Mode. |
| `VITE_USE_MOCK_API` | `true` forces Mock Mode even when a URL is set. |

## Deploying

1. **Backend:** follow [`gas/DEPLOYMENT_GUIDE.md`](gas/DEPLOYMENT_GUIDE.md).
2. **Frontend:** import this repository into Vercel, add `VITE_APPS_SCRIPT_URL` under **Settings > Environment Variables**, and deploy. `vercel.json` already sets the install command, build command, output folder and single-page-app fallback. Redeploy after changing a variable, because it is read at build time.

## Documentation

- [Coordinator handover](docs/HANDOVER_FOR_MAAM.md), in plain language
- [Deployment guide](gas/DEPLOYMENT_GUIDE.md)
- [Architecture and API](docs/ARCHITECTURE_AND_API.md)
