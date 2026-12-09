# Pincode → local body and MP: what official data exists

Checked 9 December 2026, for plan Task 7 (`docs/superpowers/plans/2026-12-09-live-responsibility-data.md`).

**Result: no official source maps a pincode to an urban local body (municipality, corporation, council) or to a parliamentary constituency.** The pincode box therefore stops at district and post office, as the design allows.

## What was found

| Source | What it gives | Why it is not enough |
|---|---|---|
| [LGD – Villages with PIN Codes](https://www.data.gov.in/resource/local-government-directory-lgd-villages-pin-codes) on data.gov.in (Ministry of Panchayati Raj; published 22/09/2022, updated 01/12/2026, monthly; API: "Local Government Directory (LGD) - Rural with PIN Code") | Village LGD codes with their pincodes; listed fields start `stateCode, stateNameEnglish, districtCode, districtNameEnglish, subdistrictCode` | Rural villages only: no towns or cities, so `110001` (New Delhi) is absent. No gram panchayat or constituency column is listed, and one pincode usually covers many villages. |
| LGD web service at `lgdirectory.gov.in/webservices/lgdws/` (2019 v1.6 documentation) | Local bodies by state; wards of a local body | The address answered 404 on 9 December 2026. The documented calls never took a pincode. |
| India Post pincode directory (used for the box) | Pincode → post office, district, state | No local body or constituency. |

The unofficial LGD mirror on ramseraph.github.io was not used, by design.

## What would make Task 7 possible

- An official pincode → urban local body table (for example from a state urban development department, or a future LGD release), or
- An official village → gram panchayat table together with a rule for pincodes that span several villages, and
- An official local body or assembly segment → parliamentary constituency table (the Election Commission's delimitation order lists assembly segments per seat, but as documents, not a pincode mapping).

Until then the site shows the district and lets the person choose their state; the Lok Sabha list (`public/data/mps.json`) is collected weekly for when a constituency mapping is found.
