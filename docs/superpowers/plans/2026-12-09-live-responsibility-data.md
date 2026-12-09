# Live "who is responsible" data: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** State grievance officers and MPs refresh weekly from official sources through a reviewed pull request, and a pincode box tells a person their district (and, where an official source allows, their local body and MP).

**Architecture:** Node scripts in `scripts/collect/` fetch official sources, strip everything but allowed fields, guard against bad data, and write JSON into the website repository. GitHub Actions runs them on a schedule and opens one pull request per job with a plain-words summary. The website reads officers from bundled JSON and loads pincode data as static files on demand, entirely in the browser.

**Tech Stack:** Node 24 (built-in `fetch`, `node:test`), React 19 + Vite, GitHub Actions with `peter-evans/create-pull-request@v7`.

**Spec:** `docs/superpowers/specs/2026-12-09-live-responsibility-data-design.md`

## Global Constraints

- Work on branch `live-responsibility-data` (made from `origin/main`). Never push `feature/citizen-reporting`. Push nothing without the owner's yes; a push to `main` deploys.
- Kept fields only: officers `name`, `post`; MPs `name`, `party`, `partyShort`, `state`, `constituency`; pincodes `district`, `office`, `state`. No phone, email or address anywhere in the repository, including test fixtures. Fixtures use made-up names.
- Allowed hosts: `pgportal.gov.in`, `sansad.in`, `api.data.gov.in`, `lgdirectory.gov.in`.
- Spam check (case-insensitive): `\b(casino|slot ?gacor|gacor|judi|togel|sbobet|situs slot|maxwin|rtp slot|online betting)\b`
- Title words that blank a name: Secretary, Officer, Director, Commissioner, Nodal, Deputy, Under, Joint, Additional, Principal, Section.
- Removal guard: a source (or, for pincodes, a state) that returns nothing or would remove more than 25% of its rows keeps its last good data, and the pull request says so at the top.
- A change only in a source's own "updated on" date, or in our collection date, is not a change.
- The site's 37 state and union territory names (the keys of `STATE_OFFICERS` today) stay as they are.
- No new runtime dependencies in the website. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **The officer page changes its layout** (a column added or moved). Expect the parser to stop with an error, never to put an address or phone into `post`. Pinned in Task 2.
2. **A contact detail inside the name or post cell** (an email or phone number typed into the designation). Expect that row to be dropped and flagged. Pinned in Task 1.
3. **A source unreachable from outside India** (timeout, 403, 503). Expect the file to stay untouched, the failure to be listed, and the workflow run to fail so GitHub emails the owner. Pinned in Tasks 1 and 4.
4. **A pincode typed with a space, too few digits, or letters** ("110 001", "11001", "abcdef"). Expect "110 001" to work and the others to give a plain message. Pinned in Task 6.
5. **A pincode that spans two states.** Expect both to be listed and no state chosen automatically. Pinned in Task 6.

---

### Task 1: Collector core

**Files:**
- Create: `scripts/collect/lib.js`, `scripts/collect/lib.test.js`
- Modify: `package.json` (test script: add `scripts/collect/*.test.js`)

**Interfaces:**
- Produces:
  - `SITE_STATES: string[]`: the 37 names, in the order of today's `STATE_OFFICERS`.
  - `async fetchOfficial(url: string, { fetchImpl = fetch, timeoutMs = 30000 } = {}) -> string`: throws on a host not allowed, a non-2xx status, a timeout, or spam words in the body.
  - `siteStateName(raw: string) -> string | null`: also maps "Chattisgarh", "NCT of Delhi", and names starting "Union Territory of " with "&" for "and" (for example "Union Territory of Andaman & Nicobar" → "Andaman and Nicobar Islands"). Unknown names give `null`.
  - `isTitleLike(name: string, post: string) -> boolean`
  - `hasContactDetail(text: string) -> boolean`: true for `@` or 8 or more digits in a row (spaces and hyphens ignored).
  - `guardRemovals(oldKeys: string[], newKeys: string[]) -> { ok: boolean, reason?: string }`
  - `writeJsonIfChanged(path: string, next: object, compareKey = 'rows') -> boolean`: compares only `next[compareKey]` with the file's, writes with 2-space indent and a final newline, and returns whether it wrote.

- [ ] **Step 1: Write the failing tests** in `scripts/collect/lib.test.js`:
  - `fetchOfficial` rejects `https://example.com/` with /not allowed/.
  - It rejects a body containing "Slot Gacor" with /spam/.
  - It rejects status 403 with /403/.
  - It returns the body from a stub `fetchImpl`.
  - `siteStateName`:
    - 'Chattisgarh' → 'Chhattisgarh'
    - 'NCT of Delhi' → 'Delhi'
    - 'Union Territory of Dadra & Nagar Haveli' → 'Dadra and Nagar Haveli'
    - 'Union Territory of Jammu and Kashmir' → 'Jammu and Kashmir'
    - 'KARNATAKA' → 'Karnataka'
    - 'Atlantis' → null
  - `isTitleLike('Additional Chief Secretary', 'Removal of Grievances')` is true; `isTitleLike('Suma.S', 'Under Secretary')` is false.
  - `hasContactDetail`: 'pg@gov.in' true, '011-2309 2345' true, 'Under Secretary' false.
  - `guardRemovals`: 10 to 8 keys is ok; 10 to 7 is not ok, with a reason mentioning 30%; 10 to 0 is not ok.
  - `writeJsonIfChanged`: a file differing only in `meta` returns false and leaves the file's bytes unchanged.
- [ ] **Step 2: Run `npm test`.** Expected: the new tests fail, with "Cannot find module".
- [ ] **Step 3: Implement `scripts/collect/lib.js`** with the interfaces above, using `AbortSignal.timeout` for the timeout.
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Commit** with message `feat: collector checks for official sources`.

### Task 2: State grievance officers from pgportal

**Files:**
- Create:
  - `scripts/collect/officers.js`
  - `scripts/collect/officers.test.js`
  - `scripts/collect/fixtures/officers.html`: a made-up page with the real structure (see below)
  - `scripts/collect/overrides.json`: starts as `{}`
  - `src/data/state-officers.json`
- Modify:
  - `src/help/states.js`: keep its exports, built from the JSON
  - `src/help/HelpDesk.jsx:35`: the source line

**The source's structure (seen 9 Dec 2026):**
- One `<table>` with headers: S.No., Ministry/Department/Organisation, Nodal Public Grievance Officer Name and Designation, Address, Phone No/Fax/Email.
- 37 rows. Name and designation share cell 3, split by `<br>`.
- The page prints "Updated On: DD-MM-YYYY".

**Interfaces:**
- Consumes: Task 1's `fetchOfficial`, `siteStateName`, `isTitleLike`, `hasContactDetail`, `guardRemovals`, `writeJsonIfChanged`.
- Produces:
  - `parseOfficersPage(html: string) -> { pageUpdated: string, rows: {state, name, post}[], flagged: string[] }`. It throws when the headers differ from the five above. Columns 4 and 5 are never read. HTML entities are decoded.
  - `async collectOfficers({ fetchImpl, today: Date, path = 'src/data/state-officers.json' }) -> { changed: boolean, failed?: string, flagged: string[], before: object, after: object }`.
  - The JSON shape: `{ meta: { source, pageUpdated, collectedOn }, rows: { [siteState]: { name: string|null, post: string } } }`.
  - `overrides.json`: `{ [siteState]: { name?, post?, reason } }`. Applied after parsing; each applied override goes into `flagged`.

- [ ] **Step 1: Write the fixture.** Give it the real header row and three rows with made-up people:
  - "Chattisgarh" with `Ravi Kumar<br>Under Secretary`
  - "Union Territory of Ladakh" with `Joint Secretary<br>Grievances` (a title where a name belongs)
  - "NCT of Delhi" with `A &amp; B Rao<br>Section Officer`

  Put fake address and phone text in columns 4 and 5, and include `Updated On: 07-12-2026`.
- [ ] **Step 2: Write the failing tests** in `scripts/collect/officers.test.js`:
  - `parseOfficersPage(fixture)` gives `pageUpdated` '7 December 2026' and three rows.
  - Chhattisgarh is `{ name: 'Ravi Kumar', post: 'Under Secretary' }`.
  - Ladakh has `name` null and is in `flagged`.
  - Delhi's name is 'A & B Rao'.
  - No row's JSON contains the fixture's fake phone or address text.
  - A copy of the fixture with the Address and Phone headers swapped throws /layout/.
  - A row whose post cell contains an email is dropped and flagged.
  - `collectOfficers` with a `fetchImpl` that throws returns `failed` and leaves the file untouched.
  - With a page that would drop to 20 of 37 states, it returns `failed` mentioning the guard, and the file is untouched.
  - A run where only "Updated On" differs returns `changed: false`.
- [ ] **Step 3: Run `npm test`.** Expected: the new tests fail.
- [ ] **Step 4: Implement `scripts/collect/officers.js`.** Split cells with the same tag-stripping approach used for `<tr>` and `<td>`, so no HTML parser is added. Format the date in `meta` as "7 December 2026".
- [ ] **Step 5: Create `src/data/state-officers.json`** from today's hand-typed rows in `states.js`, with `meta.source` = `https://pgportal.gov.in/Home/NodalPgOfficersState`, `pageUpdated` '30 November 2026' and `collectedOn` '5 December 2026'. This is the last good data, until the first approved update.
- [ ] **Step 6: Rewrite `src/help/states.js`.**
  - `STATE_OFFICERS` comes from `rows`, ordered by `SITE_STATES`.
  - `OFFICERS_SOURCE` becomes `{ url: meta.source, pageUpdated: meta.pageUpdated, readOn: meta.collectedOn }`.
  - `officerFor` is unchanged.
  - Make the JSON import work in both Vite and `node --test`, for example with `import data from '../data/state-officers.json' with { type: 'json' }`. Confirm both run.
- [ ] **Step 7: Change the source line in `HelpDesk.jsx:35`** to: `Source: <a…>CPGRAMS nodal officer list</a>, page dated {pageUpdated}, updated here {readOn}.`
- [ ] **Step 8: Run `npm test`, `npm run lint` and `npm run build`.** Expected: all pass, including the existing `states.test.js` (37 states, Punjab and Odisha without names, no contact details).
- [ ] **Step 9: Commit** with message `feat: state grievance officers from the official list, with checks`.

### Task 3: MPs from sansad.in

**Files:**
- Create: `scripts/collect/mps.js`, `scripts/collect/mps.test.js`, `scripts/collect/fixtures/mps.json` (two made-up members, real field names), `public/data/mps.json`

**The source's structure:** `GET https://sansad.in/api_ls/member?loksabha=18&page=1&size=600` returns `{ metaDatasDto: { totalElements }, membersDtoList: [...] }`. Each member has `mpFirstLastName`, `partyFname`, `partySname`, `stateName`, `constName` and `status` ("Sitting"), plus many personal fields that must never be copied.

**Interfaces:**
- Consumes: Task 1's `fetchOfficial`, `siteStateName`, `guardRemovals`, `writeJsonIfChanged`.
- Produces:
  - `parseMembers(json: object) -> { name, party, partyShort, state, constituency }[]`. Only sitting members, sorted by state then constituency. It throws when `membersDtoList` is missing or `totalElements` is more than the rows returned.
  - `async collectMps({ fetchImpl, today, path = 'public/data/mps.json' })`, with the same result shape as `collectOfficers`.
  - The file shape: `{ meta: { source, collectedOn }, rows: [...] }`.

- [ ] **Step 1: Write the failing tests** in `scripts/collect/mps.test.js`:
  - The fixture gives exactly the five allowed keys per member.
  - A member with `status` "Former" is left out.
  - A fixture member's `email`, `personalPhone` and `presentFaddr` values appear nowhere in the output.
  - A response without `membersDtoList` throws /layout/.
  - The guard and fetch-failure behaviour match Task 2.
- [ ] **Step 2: Run `npm test`.** Expected: the new tests fail.
- [ ] **Step 3: Implement `scripts/collect/mps.js`.**
- [ ] **Step 4: Run `npm test`.** Expected: all pass. `public/data/mps.json` is first generated, and committed, in Task 4 Step 5.
- [ ] **Step 5: Commit** with message `feat: sitting MPs from sansad.in, names and constituencies only`.

### Task 4: Weekly run, plain-words summary and pull request

**Files:**
- Create:
  - `scripts/collect/summary.js` and `scripts/collect/summary.test.js`
  - `scripts/collect/weekly.js`: the entry point
  - `.github/workflows/collect-weekly.yml`
- Modify:
  - `.gitignore`: add `.collect/`
  - `README.md`: a "Keeping the data current" section

**Interfaces:**
- Consumes: Task 2's `collectOfficers` and Task 3's `collectMps` results.
- Produces:
  - `summarise(results: { label: string, before, after, failed?, flagged: string[] }[]) -> string`: markdown. Failures and flags come first. Then, per source, lines like `Karnataka: Suma.S (Under Secretary) → New Name (Deputy Secretary)`, `Added: …`, `Removed: …`. A change that blanks a name says "name withheld: title printed instead". It ends with "Nothing here is live until this pull request is merged."
  - `node scripts/collect/weekly.js` writes `.collect/pr-body.md`. It exits with 1 when any source failed, after writing what did succeed.

- [ ] **Step 1: Write the failing tests** in `scripts/collect/summary.test.js`:
  - A changed name gives the "→" line.
  - A failed source appears before any change, and its message is quoted.
  - With no changes and no failures, the output is "No changes.".
  - A flagged item appears under a "Check these" heading.
- [ ] **Step 2: Run `npm test`.** Expected: the new tests fail.
- [ ] **Step 3: Implement `summary.js` and `weekly.js`.**
- [ ] **Step 4: Write `.github/workflows/collect-weekly.yml`:**
  - Triggers: `schedule: cron '30 3 * * 1'` (09:00 IST on Mondays) and `workflow_dispatch`.
  - `permissions: contents: write, pull-requests: write`.
  - Steps: checkout, `setup-node` 24, `npm ci`, then `node scripts/collect/weekly.js` with `continue-on-error: true` and `id: collect`.
  - Then `peter-evans/create-pull-request@v7` with `branch: data/weekly`, `title: "Data update: officers and MPs"`, `body-path: .collect/pr-body.md`, `add-paths: src/data/state-officers.json, public/data/mps.json`, `delete-branch: true`.
  - A last step fails the run when `steps.collect.outcome == 'failure'`, so GitHub emails the owner.
- [ ] **Step 5: Run `node scripts/collect/weekly.js` locally against the live sources.** Expected: `src/data/state-officers.json` updates to the 7 December page, `public/data/mps.json` holds 540 to 545 rows, `.collect/pr-body.md` reads sensibly, and `git diff` shows no phone, email or address (`git diff | grep -E '@|[0-9]{8,}'` prints nothing). Review the officer changes against the live page before keeping them.
- [ ] **Step 6: Write the README section:** what runs when, how to review and merge a data pull request, the owner's one-time setting (Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"), and that a failed run means a source changed or was unreachable.
- [ ] **Step 7: Run `npm test`, `npm run lint` and `npm run build`.** Expected: all pass. **Commit**, including the reviewed `src/data/state-officers.json` and `public/data/mps.json`, with message `feat: weekly reviewed data updates through a pull request`. The owner reviews this first data with the branch.

### Task 5: Pincode directory (India Post, data.gov.in)

**Prerequisite (owner):** a free data.gov.in API key, stored as the repository secret `DATA_GOV_IN_API_KEY`, and set locally as an environment variable for Step 1. Without it this task waits; Tasks 1 to 4 ship regardless.

**Files:**
- Create:
  - `scripts/collect/pincodes.js` and `scripts/collect/pincodes.test.js`
  - `scripts/collect/fixtures/pincodes.json`
  - `scripts/collect/monthly.js`
  - `.github/workflows/collect-pincodes.yml`
- Output: `public/data/pincodes/index.json` and `public/data/pincodes/<state-slug>.json`

**Interfaces:**
- Consumes: Task 1's helpers and Task 4's `summarise` pattern.
- Produces:
  - `buildPincodeFiles(records: object[]) -> { index: { [prefix3]: string[] }, states: { [slug]: { [pincode]: { district, office, state }[] } }, unmatched: string[] }`. Uses `siteStateName` for the state; `slug` is the lower-case name with spaces as hyphens.
  - Each state file: `{ meta: { source, collectedOn }, rows: { … } }`.
  - `index.json`: `{ meta, rows: { "110": ["delhi"], … } }`.
  - `summarisePincodes(before, after) -> string`: counts per state ("Karnataka: 12 changed, 3 added, 0 removed") with up to 20 examples per state.
  - The guard is applied per state.

- [ ] **Step 1: Find the dataset and record its fields.** Search data.gov.in for India Post's "All India Pincode Directory". Fetch one record with the key, and write its resource id and field names into the top of `pincodes.js`. Build the fixture from six made-up records with those field names, covering:
  - one pincode with two offices;
  - one pincode in two states;
  - one state name in capitals;
  - one unknown state.
- [ ] **Step 2: Write the failing tests:**
  - The two-office pincode gives two entries.
  - The two-state pincode puts both slugs under its 3-digit prefix in `index`.
  - The capitalised state matches its site name.
  - The unknown state is in `unmatched`.
  - A state dropping from 100 to 60 pincodes keeps its old file and is reported.
  - The summary caps examples at 20 per state.
- [ ] **Step 3: Run `npm test`.** Expected: the new tests fail.
- [ ] **Step 4: Implement `pincodes.js` and `monthly.js`.** Page through the API, honouring its offset and limit, with the key from `process.env.DATA_GOV_IN_API_KEY`, and pause one second between calls.
- [ ] **Step 5: Write `collect-pincodes.yml`.** It is the same as the weekly workflow, except: `cron '30 3 1 * *'`, branch `data/pincodes`, `add-paths: public/data/pincodes`, and the key passed from secrets.
- [ ] **Step 6: Run `node scripts/collect/monthly.js` locally.** Expected: around 37 state files plus `index.json`, the largest file under 2 MB, `110001` present in `delhi.json`, and no `@` or 8-digit numbers in the output.
- [ ] **Step 7: Run `npm test`, `npm run lint` and `npm run build`.** Expected: all pass. **Commit**, including the generated `public/data/pincodes/` files so the box works on release, with message `feat: monthly pincode directory from India Post data`.

### Task 6: Pincode box on the website

**Files:**
- Create: `src/help/pincode.js`, `src/help/pincode.test.js`, `src/help/PincodeLookup.jsx`
- Modify: `src/help/HelpDesk.jsx` (place the box under the state choice), `src/help/HelpDesk.css`

**Interfaces:**
- Consumes: Task 5's file shapes at `/data/pincodes/…`.
- Produces:
  - `normalisePincode(text: string) -> string | null`: strips spaces. It accepts exactly 6 digits whose first digit is not 0, and returns `null` otherwise.
  - `async lookupPincode(pin: string, load: (path: string) => Promise<object|null>) -> { status: 'found' | 'unknown' | 'unavailable', places: { state, district, office }[], states: string[] }`.
  - `<PincodeLookup onState={(state) => void} />`: calls `onState` only when exactly one state is found.

- [ ] **Step 1: Write the failing tests** in `src/help/pincode.test.js`, with a stub `load`:
  - `normalisePincode('110 001')` gives '110001'.
  - '11001', '011001' and 'abcdef' give null.
  - A known pincode gives 'found' with its places.
  - A pincode whose prefix is missing from the index gives 'unknown'.
  - A `load` that rejects gives 'unavailable'.
  - A two-state pincode gives both states in `states`.
- [ ] **Step 2: Run `npm test`.** Expected: the new tests fail.
- [ ] **Step 3: Implement `pincode.js` and `PincodeLookup.jsx`.**
  - The real `load` fetches only same-origin `/data/pincodes/...` paths, so the pincode never leaves the browser.
  - Messages:
    - "Enter the 6-digit pincode."
    - "We don't have this pincode yet. Choose your state above."
    - "Pincode data could not be loaded. Choose your state above."
  - Each place is shown as "District: X. Post office: Y." with "Source: India Post directory, updated here {collectedOn}."
  - When the pincode spans several states, add the line "This pincode covers more than one state. Choose yours above."
- [ ] **Step 4: Run `npm test` and `npm run lint`.** Expected: all pass.
- [ ] **Step 5: Run the dev server and check in the browser** with locally generated data from Task 5:
  - `110001` selects Delhi.
  - A two-state pincode selects nothing.
  - A wrong pincode shows its message.
  - The network panel shows no request carrying the pincode beyond `/data/pincodes/`.
- [ ] **Step 6: Commit** with message `feat: find your district from your pincode, in the browser`.

### Task 7: Local body and MP for a pincode (only with an official source)

**Files:**
- Modify: `scripts/collect/pincodes.js`, `src/help/pincode.js`, `src/help/PincodeLookup.jsx` and their tests
- Create: `docs/lgd-mapping.md`, recording what was found

- [ ] **Step 1: Look for the official mapping.** Try the Local Government Directory web service (`https://lgdirectory.gov.in/webservices/lgdws/`; its 2019 v1.6 documentation lists calls for local bodies by state and wards of a local body), and the data.gov.in copies of its reports. Look for:
  - pincode → urban local body or village;
  - village → gram panchayat;
  - local body → parliamentary constituency.

  Record the working calls, or their absence, in `docs/lgd-mapping.md`. Do not use the unofficial mirror on ramseraph.github.io for published data.
- [ ] **Step 2: If no official source gives pincode → local body, stop here.** Say so in the hand-back. The box stays at district level, as the spec allows.
- [ ] **Step 3: Otherwise, extend the collector.**
  - Write failing tests first: a place gains `localBody: { name, type: 'Municipal' | 'Gram Panchayat' }` and `constituency`.
  - Then extend `buildPincodeFiles`.
- [ ] **Step 4: Extend the box.**
  - Write failing tests first: `lookupPincode` attaches `mp` by matching `constituency` and `state` against `/data/mps.json`, ignoring case and the "(SC)" and "(ST)" suffixes.
  - A constituency with no match shows "MP: not found in the Lok Sabha list".
- [ ] **Step 5: Verify.** Run `npm test`, `npm run lint` and `npm run build`, and check in the browser that `110001` shows its municipal body and its MP. Then commit with message `feat: local body and MP for a pincode, from the Local Government Directory`.
