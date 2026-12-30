# Changelog

Add a line for every change, newest first. Format: date, who, what, and the task number from `docs/TASKS.md`.

## 30 Dec 2026

- New Insights article: New Year wishes for hiring partners in Pondicherry (`/insights/new-year-wishes-hiring-partners-pondicherry`), with copy buttons (`client/src/components/Wishes.jsx`), sitemap entry and an optional per-article closing heading (`ctaHeading`) in `Insights.jsx` (`SEO-09`).

## 24 Dec 2026

- Completed `#693` check and hand-over verification: full server test suite (11/11), client SPA build, client tests (2/2), Telecaller role permission tests, and live VPS `.env` check (`PROTECT_DOCUMENT_UPLOADS` not yet set on `/var/www/coretalents_new_site/server/.env` — flagged for manual `.env` update before deploy).
- Added `Shortlist` model (`server/src/models/Shortlist.js`) with unique `(requirementId, candidateId)` index, `/api/admin/requirements/:id/matches` and `/api/admin/requirements/:id/shortlist` endpoints, and **Matches** / **Shortlisted** tabs with note support in `Requirements.jsx` (`#692`).

## 22 Dec 2026

- Added `JobSeeker` model and `/api/admin/resumes/match` search API (`server/src/routes/resumes.js`) scoring and sorting profiles by skills overlap, experience level, and location (contains), skipping deleted users, with pagination and signed resume links (`#691`).
- Refined the Requirements admin page (`client/src/admin/Requirements.jsx`, `client/src/admin/admin.css`) with consistent admin form/filter/table styling, reset filter button, and responsive mobile layout (`#690`).

## 21 Dec 2026

- Added `Requirement` model and `/api/admin/requirements` CRUD + status change endpoints (`title`, `openings`, `skills`, `experience`, `location`, `notes`, `status`, `createdBy`) with `ct_requirement_manage` permission enforcement and updated the Requirements admin UI (`#689`).
- Added read-only `/api/admin/applications` endpoint with job title, status, date range, location (contains), and name/phone search filters, paging, sorting, signed resume links, `TeamActivityLog` view logging, and updated the Recruitment admin UI (`#687`).
- Added `telecaller` staff preset and `ct_recruitment_view` / `ct_requirement_manage` permissions in both server (`server/src/config/permissions.js`) and client (`client/src/admin/permissions.js`), enforced 403 permission checks on protected routes, hid unauthorized menu items in the admin sidebar while keeping full access for `admin`, and added sync/403 tests (`#686`).

## 10 Dec 2026

- Website phone and WhatsApp number changed to +91 99449 40051 everywhere (footer, contact page, call and WhatsApp links, structured data); the old 94038 92971 footer number and the 99445 09441 WhatsApp number are gone. `docs/BUSINESS_RULES.md` still lists 99445 09441 as approved and needs Kamar to update it.

## 7 Nov 2026

- Documentation added: README, business rules, tasks, workflows, WhatsApp templates, go-live checklist (written by Claude for Kamar from the business plan). Needs Aakash to fill the TODO sections in README.md and to confirm the workflows match `docs/WORKFLOWS.md`.
- Scope document of 7 Nov 2026 recorded: website and four n8n workflows built; go-live waits on the WhatsApp setup.
