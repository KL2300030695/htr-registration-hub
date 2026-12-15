# Privacy, security and student data

This repository is public. No real student records, names, registration numbers or counselor mappings should be committed.

## Current safety boundary

The public website is a **local-data planner**, not a remote authenticated student portal.

- Private student JSON files can be selected manually by a user who is already authorized to access them.
- Browser File API loads them into in-memory state only.
- The site does not send records to servers or automatically save them to browser storage.
- Refreshing clears the imported dataset.
- The publicly accessible demo uses fictional data.
- Student IDs are **not authentication credentials**.

## Before giving independent student access to personal records

1. Get the institution or responsible owner's permission to process and redistribute academic data.
2. Deploy a verified sign-in process and maintain an admin-approved identity-to-record mapping.
3. Perform **server-side, per-record authorization**; an arbitrary ID lookup must never return somebody else's record.
4. Use TLS, restrictive database security rules, access logs with minimised personal data, and rate limiting.
5. Establish procedures to update data, correct errors, and remove student records.
6. Do not index, cache publicly, email in bulk or put private record JSON in Git history.
7. Re-check course buckets, credits, project sections and elective availability against official documentation.

## Threats explicitly not solved by a static-only website

A public JSON asset cannot be made private using client-side JavaScript, obscured filenames, disabled right-click or only showing one result on screen. For public student-wide access, use an authenticated backend. Do not bypass this by pushing the roster to the public repository.

Contact repository maintainers privately to report data exposure. Avoid posting any personal records publicly.
