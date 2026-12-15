# HTR Hub — Y23 Registration Planner

A responsive, independent student-built website for understanding HTR course requirements and preparing a personal registration plan.

**This is not an official KL University registration website.** It cannot register courses, reserve seats, or verify live section availability.

## Features

- Polished mobile / desktop landing page and student dashboard.
- Search by 10-digit registration number **within an authorized file imported locally**.
- Department, cluster/group, listed credits, course buckets, course codes, project skill/practical sections and project batch.
- Distinguishes project allocations from possible course section choices.
- Shows source discrepancies and unconfirmed requirements.
- Temporary interactive checklist, print to PDF, and copy plan.
- Functional fictional demo without any private data.
- Zero package installs, zero third-party JavaScript, no tracking.

## Preview

Visit https://KL2300030695.github.io/htr-registration-hub/ after enabling GitHub Pages in **Settings → Pages → Deploy from a branch → main / root**.

You can also open index.html locally. Click **Explore the demo**.

## Using authorized private records

A coordinator can use **Import JSON** to load the private HTR data export into a browser tab. Then enter a matching registration number. Imported data is **not uploaded or persisted**, and vanishes when the tab is reloaded.

Private data format: JSON object mapping 10-digit registration IDs to an object with keys:

- dept, cluster, group, skill, practical, batch, notes;
- courses: arrays in the order [bucket, courseCode, courseName, sectionOptions, credits, basis];
- verify: arrays of [requirement, reason].

The previously generated HTR portal data.json uses this format.

**Never commit or host a student roster on a public GitHub Pages site.** The demo is safe to share, but to make personalized lookups accessible individually to all students from any device, a backend with verified student identity and per-record authorization is necessary. See SECURITY.md.

## Data interpretation

- A section option is not a confirmed registration or seat allocation.
- The project skill/practical sections are transcribed from source records, and still require official confirmation.
- If the source does not list credit values for one or more courses, the dashboard shows a **+** sign after the known-credit total.
- Conflicting, removed or ambiguous course requirements remain flagged for manual verification.

## Files

- index.html — semantic page structure.
- assets/styles.css — responsive visual design and print styles.
- assets/app.js — local-only JSON import, lookup, dashboard, validation and export.
- SECURITY.md — privacy and rollout checklist.

## Contributions

Fixes and UI improvements are welcome. Please use **fictional student data in screenshots, issues and pull requests**. Do not share student names or registration records in public issues.
