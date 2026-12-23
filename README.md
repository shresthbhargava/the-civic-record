# The Civic Record

The newspaper-style frontend for CivicOS (React 19, Vite). It shows, for the state you pick, who answers for civic problems and how to complain on official channels, plus accountability search, civic news, RTI drafts, and hand-entered (unverified) project and state finance figures.

This is a demonstration project. Reports do not reach any government body. Do not enter sensitive information.

Searching and finding who is accountable need no sign-up. Only tracking your own complaint needs an email and password. This site files nothing with any government body. Names and posts of officers are shown, never their personal contact details.

## Where the contact data lives

| File | Contents | Source |
|------|----------|--------|
| `src/data/state-officers.json` | Public grievance officer (name and post) for each state. **Collected automatically**, see below | [CPGRAMS nodal officer list](https://pgportal.gov.in/Home/NodalPgOfficersState) |
| `public/data/delhi-mcd.json` | Delhi: each MCD colony (3,831) with its zone, and each of the 12 zones' Deputy Commissioner (post always, name where the zone page prints one). **Collected automatically** | MCD's own ["Know Your Zone" list and zone pages](https://mcdonline.nic.in/portal/zones) |
| `public/data/districts.json` | Head of each district's administration (Collector / District Magistrate / Deputy Commissioner): post, and name where the district's site prints one. All 789 districts are listed, 558 with a name. **Collected automatically** | Districts from the [government website directory](https://igod.gov.in/sg/district/states); names from each district's official "Who's Who" page |
| `public/data/mps.json` | Sitting Lok Sabha members: name, party, state, constituency. The site shows the name and constituency only. **Collected automatically** | [Lok Sabha members](https://sansad.in/ls/members) |
| `src/help/channels.js` | Official helplines and portals by state, each with the page it was read on | State and utility sites |
| `src/help/data.js` | Detailed Delhi channels | Delhi agency sites |
| `src/help/heads.js` | Heads of the responsible departments | Department sites |

The hand-checked files were read on 5 and 6 December 2026; the Delhi electricity contacts on 20 December 2026. **No number has been phoned.** Re-check them regularly and update the dates; government sites change, and two official-looking sites were found serving gambling pages.

## Language

The help desk is in English and Hindi. Sentences are written in English where they are used, as `t('…')`, and `src/help/hindi.js` holds the Hindi for each. `npm test` fails when one is missing or its `{blanks}` differ. Names of people and services, and notes quoted from official pages, stay as printed. Marathi, Bengali and Tamil change only the headings of the other sections. A region never changes the help desk's language; only the reader does, and the choice is remembered in their browser.

## Links to an answer

The address holds the region, problem and language, for example `/?state=Delhi&problem=water&option=water-none&lang=hi`, so an answer can be shared or bookmarked (`src/help/link.js`). Nothing a visitor types goes into it.

## Keeping the data current

`.github/workflows/collect-weekly.yml` runs every Monday at 09:00 India time, and on demand from the repository's **Actions** tab ("Collect officers and MPs" → "Run workflow"). It runs `scripts/collect/weekly.js`, which:

- reads only the official sites listed above, and refuses a page that shows gambling spam;
- keeps names and posts only, and throws phone numbers, emails and addresses away before saving;
- withholds a name when the list prints a job title or a service tag (such as "IAS") in its place;
- keeps the last good data when a source fails, comes back empty, or would lose more than a quarter of its rows.

**Nothing goes live on its own.** When something changed, the job opens (or updates) one pull request, "Data update: officers and MPs", describing every change in plain words, with anything doubtful under "Check these". Read it, compare anything surprising with the official page, and merge it to publish. If nothing changed, no pull request is opened.

A failed run (GitHub emails you) means a source changed its layout or could not be reached from GitHub's servers, which are outside India. The site keeps showing the last good data.

**One-time setting:** in the repository's **Settings → Actions → General**, tick "Allow GitHub Actions to create and approve pull requests", or the job cannot open its pull request.

Each card says when its data was last checked ("Checked here 9 December 2026 (3 days ago)") and shows a warning once that is more than 60 days old. For officers and MPs that date comes from `src/data/checked.json`, which the robot renews when the official source still matches. It goes through the same pull request, and on its own at most about every three weeks, so there is no weekly date-only pull request. Hand-checked files (`channels.js`, `data.js`, `heads.js`) show the date in them, so they warn once they are left unchecked for two months.

Every card that names a person has a "Wrong name or post? Tell us" link. It opens a prefilled GitHub issue holding only what the card shows, and asks for the official page with the correct name.

Hand-kept judgements go in `scripts/collect/overrides.json`, as `{ "State": { "name": null, "reason": "why" } }`; each pull request lists every override applied.

To run the collection yourself: `node scripts/collect/weekly.js` (it writes the files and `.collect/pr-body.md`).

### Delhi colonies and MCD zones

MCD's portal labels every colony with its zone, and each zone has a Key Contacts page. The weekly run reads both (`scripts/collect/mcd.js`), keeping only names and posts. Pincodes are not mapped to zones: there is no official list for that, and one pincode spans several zones. MCD's ward lookup was not used because it still returns pre-2022 wards. Areas under NDMC or a Cantonment Board are not in MCD's list.

### District websites

The weekly run reads only the district websites listed in `scripts/collect/district-sites.json`; it never guesses an address. To look for websites of districts not yet listed (new districts, or ones whose site moved), run `node scripts/collect/find-district-sites.js` from a computer in India. It tries the usual official address patterns and adds an address only when that page shows a Collector with a name. Check the additions with `git diff` before committing.

Delhi, Odisha, Rajasthan and Assam publish their district heads together, so they are read from one official source each (`scripts/collect/state-lists.js`): the Delhi Revenue Department list, the Odisha state portal, the API behind Rajasthan's district websites (codes in `rajasthan-codes.json`) and the District Commissioner card on Assam's district home pages (addresses in `assam-sites.json`).

### Pincodes

`.github/workflows/collect-pincodes.yml` runs on the 1st of each month ("Collect pincode directory") and fills `public/data/pincodes/` from India Post's [All India Pincode Directory](https://www.data.gov.in/catalog/all-india-pincode-directory-through-webservice) (Government Open Data Licence – India): one file per state, plus `index.json`. Its pull request is summarised as counts per state with a few examples. A state that would lose more than a quarter of its pincodes keeps its old file.

It needs a free data.gov.in API key (sign up at data.gov.in, then "My Account" → API key), saved as the repository secret `DATA_GOV_IN_API_KEY` (**Settings → Secrets and variables → Actions**). Without it the job fails and changes nothing. Locally: set `DATA_GOV_IN_API_KEY` in your shell, then `node scripts/collect/monthly.js`.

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

### Keeping the backend awake

The free Render backend sleeps after 15 minutes without visits and takes up to four minutes to wake. The Supabase database visits its health address every 10 minutes with a scheduled job named `keep-backend-awake` (pg_cron and pg_net), which also lets the 6 a.m. edition job run. To see its recent runs, or to remove it, run this in the Supabase SQL editor:

```sql
select status, start_time from cron.job_run_details order by start_time desc limit 5;
select cron.unschedule('keep-backend-awake');
```

Render's free plan includes 750 hours a month for the whole workspace, which one service running all month fits within; a second free service would run out before the month ends. If the backend moves, unschedule the job and schedule it again with the new address.

### Saved copies

The free backend sleeps and can take two minutes to wake, so news, the front-page headline, projects and fiscal figures are shown from a copy first:

1. `npm run build` first puts a copy of each in `public/data/saved/` (`scripts/save-copies.js`). If the backend does not answer, it carries over the copy on the live site; the build never fails because of it.
2. `api/saved/[name].js` runs on Vercel, which keeps its answer, serves it at once and refreshes it in the background.
3. The page shows the newest copy it has, and asks the backend itself only when that copy is over an hour old.

`src/saved/pages.js` lists the sections and the backend address the first two use; change it there if the backend moves. `npm run dev` has no saved copies until you run a build once. Search, sign-in and complaint tracking always use the backend.

The backend README has the rest of the "After deploying" checklist.

`.github/workflows/uptime.yml` checks the website, its data and the backend's health on a 14 minute schedule. GitHub often runs it hours late, so it does not keep the free backend awake. When something is down in two checks in a row it opens one issue labelled `uptime`, so GitHub emails you, and closes it when everything answers again. Change the addresses in it if the site or backend moves. GitHub pauses scheduled workflows in a repository with no commits for 60 days; the weekly data pull requests count as activity only once merged.

## Sign in

The sign-in token is kept in the browser's session storage (or only in memory if storage is blocked).
