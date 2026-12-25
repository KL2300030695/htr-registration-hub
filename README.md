# HTR Registration Hub — Y23
Independent student-built HTR registration planner for KL University, IRD (Integrated Research and Development), even semester 2026–27. It is not official ERP and does not register courses.

## Release: 25 December 2026 (v74 public-source sync)
Live production: https://htr-registration-hub.vercel.app/

| Category | Students | In SRC | Not in SRC |
| --- | ---: | ---: | ---: |
| Regular | 124 | 89 | 35 |
| ICP | 59 | 34 | 25 |
| PS-2 | 13 | 8 | 5 |
| Total | 196 | 131 | 65 |

Regular pending: Cluster 1 — 9; Cluster 2 — 26. SRC snapshot: 25 December 2026, 19:43 IST. Presence in SRC means at least one registered course, not proof of degree completion.

## Recent changes
- Redesigned homepage with campus illustration, registration metrics, responsive notices and search layout.
- IRD department label, updated registration and deviation totals (38 items across 35 students), and developer GitHub profile link.
- Registration review uses SRC course data from an authorized imported roster.
- Cluster 1 includes ICP and PS-2; regular allocations follow the official group list.
- ICP/PS company and project policy, annual CTC proof and NR/DT remarks, and separate SRC status.
- AI&DS mandatory 23CS3202 (4 credits) and 23UC4040M (2 credits); Decision Accounting OECM0003M for ICP/PS only.
- Open Elective 3 completion/history, section options, registered courses and deviation review, copy/print plans.
- Registration review and local SRC/option-form/course-history imports.
- Public source shows aggregate follow-up counts; individual reports are kept with the coordinator.

## Run
Serve the directory with a static server, e.g. `python -m http.server 8000`. Open the home page or registration.html. For a lookup, import the authorized current HTR JSON locally in the browser. The expected format is a mapping of 196 registration IDs to student plan objects (including courses and verify arrays). An optional wrapper `{ "records": { ... }, "deviations": { ... } }` includes the separate deviation report indexed by registration ID. Only import authorized files. All imports stay in the current browser tab. Do not upload them to GitHub Pages or a public host.

This public code mirror does not include the latest student roster, individual follow-up lists, deviations or Excel workbook. Production deployment remains independent. Use verified identity and authorization before hosting private records. See SECURITY.md.
