# Live "who is responsible" data, with reviewed updates

Date: 9 December 2026. Status: draft for the owner's approval.

## Intent

The Civic Record is a bridge between citizens and government, for all of India. A person picks their region and a problem, and the site shows which body and which post is responsible (with the official's name where an official page gives it, never personal contact details) and the official place to complain.

Today every name and post on the site was typed in by hand from official pages, so it goes stale without anyone noticing. The owner wants this data to come from official sources automatically and stay current. Of the three kinds of live data researched (who is responsible, incidents nearby, money and projects), the owner chose **who is responsible** first, and chose **reviewed updates**: changes are proposed automatically, and a person approves them before the site shows them.

## Goals

1. **State grievance officers refresh themselves.** The Nodal Public Grievance Officer for every state and union territory comes from pgportal.gov.in's state list, replacing the hand-typed list in `src/help/states.js`.
2. **Members of Parliament.** Every sitting Lok Sabha member's name, party and constituency comes from sansad.in.
3. **Pincode lookup.** A person can type their 6-digit pincode and see their district, the local body or bodies covering it (municipal body or gram panchayat), their parliamentary constituency and their MP, and the state is chosen for them.
4. **Weekly reviewed updates.** A scheduled job collects the sources every week (and on demand), and proposes the changes as a GitHub pull request, written in plain words ("Karnataka grievance officer: X → Y"). Merging it publishes the change through the existing Vercel deploy.
5. **Every fact shows where it came from.** Each item on screen keeps its source page, the source's own "updated on" date where it prints one, and the date we collected it.

## Non-goals (for now)

- MLAs, ward councillors, and district officers from district "Who's Who" pages. Each district publishes differently, so these come later.
- Incidents, news, air quality, state finances and projects.
- Changes to the backend. The older search, which uses the backend's hand-entered departments and officials, is left as it is.
- Hand-checked data with no feed: `channels.js` (complaint channels) and `heads.js` (department heads) stay hand-checked.

## Anti-goals: failure even if it works

- Any personal contact detail (phone, email, home or office address) in the repository or on the site. Both repositories are public, so such details must be dropped by the collector before anything is written to disk.
- Showing a name the official page does not show, or showing data from a site that has been taken over. We have already found two official-looking sites serving gambling spam.
- A broken or empty source wiping good data off the site.
- Old data shown without its date.
- Sending a person's pincode to any server.
- Pushing the local branch `feature/citizen-reporting`, whose history holds officers' personal email addresses. New work starts from `origin/main`.

## Constraints

- Free to run. GitHub Actions is free for public repositories.
- Many Indian government sites refused requests from outside India during research. GitHub's runners are outside India, so a source may be unreachable from the job. pgportal.gov.in, sansad.in and api.data.gov.in did answer from outside India on 9 December 2026.
- The site must stay fast. Pincode data is split per state and loaded only when needed.
- Data must come from official sources, or be published under a licence that allows reuse (the Government Open Data Licence, GODL, on data.gov.in).
- MyNeta/ADR data must not be collected: its terms forbid automated collection.
- A push to `main` deploys the website. The job never pushes to `main`; only a merged pull request does.

## Approaches considered

1. **Reviewed updates through pull requests (chosen by the owner).** A weekly job collects, compares with the current data, and opens or updates one pull request describing every change. The owner merges it, and Vercel deploys. Officials change every few months, so a week's delay costs little, while a wrong name is the worst failure this site can have. Git history becomes the record of who held each post and when.
2. **Fully automatic, in the backend.** The server collects daily and publishes at once, keeping its own history. Fresher, but a wrong name or a hijacked source goes live unchecked, and the Render server may be blocked by Indian sites, failing silently.
3. **A mix:** automatic for low-risk lists (MPs, local body names), reviewed for officers' names. Rejected for now: two publishing paths to maintain, for a small gain.

## How it works

### The collector

- Lives in the website repository (`the-civic-record`), under `scripts/collect/`, written in Node so the project keeps one toolchain. *(Builder's call: Node.)*
- Runs from `.github/workflows/collect-data.yml`: weekly, plus a manual "Run workflow" button.
- One small module per source. Each returns rows, the source URL, the source's own update date if printed, and the collection date.
- Writes JSON files under `src/data/` (for example `state-officers.json`, `mps.json`, `pincodes/<state>.json`). These generated files replace the officer rows in `states.js`. The site's state list keeps its current 37 names.

### Safety checks before proposing anything

- Keep only the allowed fields: name, post, and for MPs party and constituency. Every other field is discarded on read.
- Fetch only from an allowed list of hosts (the official domains above, plus `api.data.gov.in`). Reject a page that shows gambling or spam words. The list from the earlier link check, to be copied into the collector:

  ```text
  \b(casino|slot ?gacor|gacor|judi|togel|sbobet|situs slot|maxwin|rtp slot|online betting)\b   (case-insensitive)
  ```

- **Names that are really titles are not shown as names.** The official list sometimes prints a job title where the name belongs (today: Punjab and Odisha). Rule: if the "name" contains a post word (Secretary, Officer, Director, Commissioner, Nodal, Deputy, Under, Joint, Additional, Principal, Section), or equals the post, the name is blanked and the row is flagged in the pull request.
- **A small hand-kept overrides file** (`scripts/collect/overrides.json`) holds the few judgements a person has made. Today that is Dadra and Nagar Haveli and Daman and Diu, which the site lists separately but the source treats as one territory with one officer. Every override is listed in each pull request, so none is forgotten.
- Post wording is copied as the source prints it. The first pull request will therefore show tidying changes for many states, once.
- If a source fails, returns nothing, or would remove more than a quarter of its rows, keep the last good data for that source, propose no removals from it, and say so at the top of the pull request.
- Names that cannot be matched to one of the site's 37 states or union territories are listed in the pull request, not guessed.
- Tests cover these checks with saved sample pages, so they run without the network.

### The pull request

- One open pull request at a time, updated in place each week, titled like "Data update, 9 Dec 2026".
- The description, in plain words:
  - what changed, source by source: names changed, added and removed;
  - which sources were reached and which failed;
  - anything flagged.
- If nothing changed, no pull request is opened. A change only in the source page's "updated on" date does not count as a change on its own; it rides along with the next real change.
- **Pincode and local-body data has its own pull request, monthly.** It runs to hundreds of thousands of rows, so its description gives counts per state ("Karnataka: 12 local bodies renamed, 3 added") and up to 20 examples per state, not every row. Its guard against mass removal works per state, not for the whole source.
- **One step for the owner:** in the repository's Settings → Actions → General, tick "Allow GitHub Actions to create and approve pull requests". No personal token is needed.

### What the citizen sees

- **The state view:** unchanged in layout. The grievance officer card reads from the generated file and shows the source, the date the official page gives for itself, and "last approved update" (the date the most recent data pull request was merged). The site never claims a check that no approved update recorded.
- **The pincode box**, in the help desk next to the state choice:
  - The person types 6 digits. The site loads that state's pincode file and shows the district, the local body or bodies, the parliamentary constituency and the MP, each with its source.
  - The state is then selected automatically.
  - A pincode covering several areas shows all of them for the person to recognise their own.
  - An unknown pincode says so plainly.
- **Where the lookup runs:** entirely in the browser. The pincode is never sent anywhere, and the lookup works even while the backend is asleep.

## Data sources

| Data | Source | Notes |
|---|---|---|
| State grievance officers | https://pgportal.gov.in/Home/NodalPgOfficersState | HTML table, page shows "Updated On". Drop phone, email, address. |
| MPs | https://sansad.in/api_ls/member?loksabha=18 | Undocumented JSON (545 members). Drop addresses and phones. May change without notice; the job must fail loudly if its shape changes. |
| Districts, local bodies, pincode mapping, local body to parliamentary constituency | Local Government Directory (lgdirectory.gov.in), or its copies on data.gov.in under GODL | See "Left to the builder". |

## Decisions made so far

- **By the owner:** live "who is responsible" data first; reviewed updates; name or post only; no sign-up to read; all of India, reacting to the region.
- **My calls (the owner can change them at approval):**
  - The pincode lookup runs in the browser.
  - MPs are included in the first version, because the pincode lookup can name them.
  - The unofficial mirror of the Local Government Directory (on ramseraph.github.io) is not used for published data, because it is unofficial and states no licence. At most it may be used to check our own results.
  - Names that read as titles are blanked by rule, and a small overrides file holds hand-made judgements.
  - Cards show the official page's own date and the "last approved update" date, not a weekly check date.
  - Pincode data is updated monthly in its own pull request, summarised by counts.
  - The minimum pincode box is state and district, from India Post's directory.
  - Pull requests are opened by the built-in GitHub Actions permission, not a personal token.

## Left to the builder

- Which official call gives the pincode, local body and constituency mappings:
  - the Local Government Directory web service, if its calls can be worked out;
  - otherwise the matching data.gov.in datasets, which need a free API key the owner registers for and stores as a GitHub secret.
- If neither gives a mapping from pincode to constituency, the MP part of the pincode box waits, and the rest ships.
- If no official source maps pincodes to local bodies either, the pincode box ships in its smallest useful form: from India Post's pincode directory on data.gov.in (official, GODL), it shows the state and district and selects the state. It then says plainly that the local body could not be looked up.
- File layout and names, how the pull request is created (GitHub's own command-line tool in the job is fine), and the exact schedule.
- How to show sources on the cards, within the site's existing style.
