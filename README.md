# The Civic Record

The newspaper-style frontend for CivicOS (React 19, Vite). It shows, for the state you pick, who answers for civic problems and how to complain on official channels, plus accountability search, civic news, RTI drafts, and hand-entered (unverified) project and state finance figures.

This is a demonstration project. Reports do not reach any government body. Do not enter sensitive information.

Searching and finding who is accountable need no sign-up. Only tracking your own complaint needs an email and password. This site files nothing with any government body. Names and posts of officers are shown, never their personal contact details.

## Where the contact data lives

| File | Contents | Source |
|------|----------|--------|
| `src/help/states.js` | Public grievance officer (name and post) for each state | [CPGRAMS nodal officer list](https://pgportal.gov.in/Home/NodalPgOfficersState) |
| `src/help/channels.js` | Official helplines and portals by state, each with the page it was read on | State and utility sites |
| `src/help/data.js` | Detailed Delhi channels | Delhi agency sites |

All were read on 5 December 2026. **No number has been phoned.** Re-check them regularly and update the dates; government sites change, and two official-looking sites were found serving gambling pages.

## Run locally

Start the CivicOS backend first (see its README); it listens on `http://localhost:8080` and allows `http://localhost:5173` by default.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
npm test
```

## Settings

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_API_BASE` | `http://localhost:8080` | Backend address, without a trailing slash |

To override locally, copy `.env.example` to `.env.local`. The value is read at build time. A production build uses the address in `.env.production` unless the host sets `VITE_API_BASE`.

## Deploying

A hosted deployment needs both of these, or the site cannot reach the backend:

- `VITE_API_BASE`: in `.env.production`; change it if the backend moves
- `CIVICOS_CORS_ALLOWED_ORIGINS` on the backend, set to this site's address (exact scheme and host, no trailing slash)

The backend README has the rest of the "After deploying" checklist.

`.github/workflows/ping-backend.yml` pings a fixed backend address on a schedule to keep it awake; change it if the backend moves.

## Sign in

The sign-in token is kept in the browser's session storage (or only in memory if storage is blocked).
