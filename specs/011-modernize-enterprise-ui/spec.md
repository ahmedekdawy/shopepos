# Feature Specification — Enterprise navigation and record grids

**Feature Branch** — Existing branch `frontend-component-structure`

**Created** — 2026-12-31

**Status** — Draft for review

**Input** — Review the current UI and modernize the signed-in experience with a side menu, navigation paths and grids with server-side pagination and filters.

## Clarifications

### Session 2026-12-31

- Q: Which screens should receive the redesign and grids? → A: Redesign all existing screens and apply the grid standard to every management list.
- Q: How should users create, edit and view records from a data grid? → A: Use a side drawer for simple forms and a dedicated page for complex forms.
- Q: How should users search and filter records across management grids? → A: Quick search and common filters above the grid, an advanced filter drawer, removable active filter chips and Clear All.
- Q: Which visual direction should the application follow? → A: Modern enterprise with a dark navy sidebar, light workspace, blue accents, subtle shadows, rounded controls and compact grids.
- Q: What should users see on Home after successful login? → A: A role-based dashboard with KPI cards, sales charts, recent transactions, stock alerts and quick actions using available, authorized data.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Know where I am and switch tasks (Priority P1)

As a shop manager, I want to move between authorized pages without returning to Home to find the menu.

**Why this priority** — The full menu currently appears on Home. Other pages leave the user without that navigation context.

**Independent Test** — Sign in with a restricted shop account and then a platform account. Compare visible destinations and open a nested page directly.

**Acceptance Scenarios**

1. **Given** a successful sign-in, **when** Home opens, **then** the user sees their workspace, permitted destinations and quick links without a duplicate menu.
2. **Given** a manager on Users, **when** they open Audit log, **then** the side menu highlights Audit log, its group expands and the breadcrumb matches the page title.
3. **Given** a shop account, **when** someone opens a platform-only address, **then** access is denied with a way Home and no protected labels, rows or counts appear.
4. **Given** a phone in Arabic, **when** the user opens the menu, **then** it slides in from the right, closes on selection or Escape and returns focus to the new page heading or the opener respectively.
5. **Given** a manager with reporting access and posted sales, **when** Home opens, **then** sales totals and invoice counts match the shop report for the same business day and the chart shows the authorized sales trend.
6. **Given** a user without financial access, **when** Home opens, **then** restricted cards, charts and transaction details are absent. Permitted quick actions remain usable even if reporting is unavailable.

---

### User Story 2 - Find an item anywhere in the catalog (Priority P1)

As a manager, I want to compare records in aligned columns and narrow the full list, even when the item I need is on a later page.

**Why this priority** — Users currently appear as separate buttons above an edit form in a narrow card. Audit log already has filters and previous/next controls, but the two screens offer different ways to browse records.

**Independent Test** — Use 53 authorized items with 23 active items in one category and a unique barcode on the last page. Repeat paging, filtering and return navigation on every management list using its own fields.

**Acceptance Scenarios**

1. **Given** 20 rows per page, **when** the manager opens page three, **then** the grid displays records 41–53 of 53 and disables forward navigation.
2. **Given** page three, **when** the manager applies category and active status together, **then** the grid shows 1–20 of 23. The next page contains the other three matches.
3. **Given** cleared filters, **when** the manager scans the last item's barcode in Barcode mode and presses Enter, **then** only that item appears even if another code contains the same digits. An unmatched scan yields no matches. Clearing search restores the first unfiltered page.
4. **Given** a filtered list, **when** the manager changes the page size or sort direction, **then** results restart on page one with the same filters and reflect the complete matching set.
5. **Given** a read-only user, **when** they browse results, **then** they can inspect allowed details without seeing editing controls or restricted fields.
6. **Given** an active category filter on Items, **when** the user selects a template property in Advanced filters and cancels, **then** the category, results and page remain unchanged. Applying the property instead shows both chips and page one of the combined matches.
7. **Given** two applied filters, **when** the user removes one chip, **then** only that condition clears. Clear All removes search and all filters, restores unfiltered results on page one and preserves sort and page size.

---

### User Story 3 - Return to the same place after inspecting a record (Priority P2)

As a staff member, I want to open a record and continue reviewing the same results after returning.

**Why this priority** — Repeating a search after every inspection slows down reviews.

**Independent Test** — Open an item with variants from page two of filtered results, return using the breadcrumb, then repeat using browser Back.

**Acceptance Scenarios**

1. **Given** a selected record, **when** its details open, **then** the breadcrumb ends with its readable name and the parent list is a link.
2. **Given** unchanged records, **when** the user returns by either route, **then** filters, ordering, page size, page, scroll position and focus on that row are restored.
3. **Given** the sole match on the last page, **when** an edit removes it from the results, **then** the refreshed grid shows the last valid page and updated count.
4. **Given** a Users grid, **when** a permitted user opens a simple record form, **then** a side drawer opens over the grid. Closing it returns focus to the opener.
5. **Given** an Items grid, **when** a manager edits an item with variants, **then** a dedicated page opens with a breadcrumb back to Items. Saving returns to the refreshed grid with the prior criteria.

6. **Given** grants on three permission pages, **when** an authorized editor changes a grant on page two and saves while filtered, **then** reopening the role shows only the intended change, including unchanged scopes and discount limits elsewhere.
7. **Given** a direct role or page address, **when** access is authorized, **then** the correct record opens without prior list state. Denial or a missing record reveals no protected name.
8. **Given** an edited page within a filtered grid, **when** saved, **then** other pages remain unchanged and the complete hierarchy is still valid.

### Edge Cases

- With no records, explain how to get started and offer creation only where permitted. With no matches, keep the criteria visible and offer Clear All.
- During loading, announce progress. If two searches finish out of order, display only the latest result. On failure, preserve criteria and offer Retry without showing a false zero count.
- Reject invalid date ranges with a localized message next to the controls. Keep the previous valid results clearly identified until corrected.
- On lost connectivity, clear private rows, detail forms, drafts, dashboard values, menu and return state. Only the static shell and previously cached public content may remain visible, labeled offline and read-only. Disable mutations. After reconnection offer refresh, restore authorization and fetch fresh private data.
- On permission loss or account change, remove inaccessible content and discard prior list state. If a row disappears, move focus to the results heading.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** — Every signed-in screen must share a collapsible desktop side menu, compact header and flexible content area. Keep workspace identity, language, help, tour and sign-out accessible. Home must show permitted shortcuts and retain existing authorized tools.
- **FR-002** — Follow the configured menu hierarchy and order. Hide empty groups, distinguish the current page by text emphasis and a visible marker, and give collapsed icons accessible labels. Keep platform and shop destinations separate.
- **FR-003** — Show a localized breadcrumb above each page title, including direct visits. For example, Home › Catalog › Items › Blue shirt. Link accessible ancestors, render group-only labels as text and identify the current location without a link.
- **FR-004** — Use the available width for lists. Place the title and permitted primary action above the filter bar, followed by the grid and pager. Keep editing separate from browsing. Use consistent spacing, contrasting headers, aligned numbers, labeled statuses and visible keyboard focus.
- **FR-005** — Use server-side grids for every management list. Keep existing authorized actions and show a clearly labeled detail action per row where details exist.

| Grid | Main columns | Search and filters |
| --- | --- | --- |
| Items | Localized name, code, barcode, category, unit, sale price with currency, status | Arabic or English name, code, exact barcode, category, status and applicable template properties |
| Users | Full name, username, roles, status | Name or username, role and status |
| Roles | Role name, permissions summary | Role name, permission |
| Pages | Label, route, parent | Label or route, parent |
| Shops | Shop name, slug, status | Name or slug, status |
| Store types | Localized name, status | Name, status |
| Shop and platform support tickets | Subject, status | Subject, status |
| Audit log | Time, actor and action, with expandable change details | Actor, action and date range |

- **FR-006** — The server must enforce access and shop scope before filtering, counting, sorting and paging. Return only the requested page and matching total. Exclude unauthorized records from filter choices and totals. Never require downloading the entire list.
- **FR-007** — Combine distinct filters with AND. Default to Text mode for name or code fragments. In Barcode mode, Enter submits an exact match across assigned barcodes, preserving leading zeros with no text fallback. Display each matching item or variant only once. Show each applied criterion as a removable labeled chip. Clear All resets search and filters while preserving sort and page size.
- **FR-008** — Offer ascending and descending order on item name, username and audit time in their respective grids. Default to name or username ascending and newest audit events first. For other grids, sort by the first column ascending by default and allow reversing it. Break ties consistently by record identity.
- **FR-009** — Show the current range, matching total, page number, page count, previous, next, page selection and 20, 50 or 100 rows per page. Disable invalid moves. Show zero results without a fictitious page when empty.
- **FR-010** — Reset to page one after changing filters, ordering or page size. Preserve context for detail returns as in Story 3, rechecking access and current records before display. Implement the recovery behavior in Edge Cases.
- **FR-011** — Default to Arabic right-to-left and respect the user's English left-to-right preference. Mirror menu placement and breadcrumb direction. Preserve readable codes and prices. Switching languages preserves the destination, applied criteria, sort choice, size and current page number. Requery under the new locale. If the focused record moves off that page, keep the page and focus the results heading without following the record. Apply the last-page rule if the page no longer exists.
- **FR-012** — On narrow screens use a dismissible menu drawer and keep record identity and actions visible. Allow secondary fields to expand within the row. Support keyboard-only operation, named controls, announced result counts and visible focus throughout.
- **FR-013** — Open simple view, create and edit forms in a side drawer, including user details. Use a dedicated page for multi-step forms, permission matrices and records with editable child lists such as item variants. Keep read-only audit changes expandable in the grid.
- **FR-014** — On narrow screens the drawer fills the screen. Move focus into the drawer on open and keep keyboard focus inside until closed. Provide a labeled close control and Escape. Confirm before discarding unsaved edits on any exit. Save returns to refreshed results and Cancel restores the original view. Keep the form open with entered values and an error message if saving fails.
- **FR-015** — Place quick search and common filters above every grid. Use the text fields in FR-005 for search and show status where available, category for Items, role for Users, permission for Roles, parent for Pages and date range for Audit log. Submit search with Enter or Search. Apply common selections immediately.
- **FR-016** — Advanced filters opens a drawer with the full filter set for that grid, including item template properties and audit actor. Start from applied values. Apply commits valid changes together, closes the drawer and returns to page one. Cancel, Escape or closing the drawer discards draft filters without changing results. Show the applied filter count on the drawer control. The unsaved record warning applies only to record forms.
- **FR-017** — Use a dark navy sidebar and mobile navigation drawer, a light workspace and blue accents for primary actions, selected destinations and focus. Use rounded controls and subtle shadows for raised surfaces. Sign-in, registration and activation use the same light surfaces and controls without workspace navigation.
- **FR-018** — Use compact grid rows with aligned headers and consistent padding. At 1440 × 900 and default zoom, show at least ten single-line rows with the standard toolbar visible and no open panels when enough records exist. On touch screens keep interactive targets at least 44 × 44 pixels. Pair color with text or shape for selection and status.
- **FR-019** — After sign-in, open Home with quick actions for permitted tasks. Show authorized dashboard sections where available, including cards for today's sales and invoice count, a sales trend chart with a text summary, recent posted transactions and low-stock alerts. Use the shop business day and currency. Enforce workspace and reporting permissions for each section and its links.
- **FR-020** — Omit unconfigured and unauthorized sections. Show genuine empty results separately from temporary failures. A failed section offers Retry and leaves other sections usable. If no reporting sections are available, show workspace identity, authorized shortcuts and help.
- **FR-021** — Resolve role and page details independently by authorized identity within the current shop. Require role viewing or page management respectively. Reject unauthorized or missing records without exposing protected labels. A single-page edit must preserve other pages and validate the complete resulting tree.
- **FR-022** — Only authorized grant assigners may replace grants. Preserve the complete assignment set across filtering and paging, including scopes, limits and uncapped discounts. Remove only explicit revocations. Block submission with incomplete data. Reject stale saves without overwriting newer grants and offer a fresh review before resubmission.

### Key Entities

- **Dashboard section** — A summary, chart, activity list, alert list or group of actions scoped to the current workspace and permissions.
- **Navigation entry** — A localized destination or group with a parent, display order and access rules.
- **Grid view** — A user's current list, search, filters, sort, page, size and return position within one workspace.
- **Result page** — Authorized matching records for the selected range, with a total for the same criteria.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** — At least 9 of 10 representative users can reach Users from Audit log and identify their current location within 15 seconds without help.
- **SC-002** — At least 9 of 10 users can find a specified item, inspect it and return to the same filtered page within 45 seconds without reapplying filters.
- **SC-003** — On a 10,000-item catalog with 10 Mbps down, 2 Mbps up and 100 ms round-trip latency, at least 95 of 100 sequential changes (50 filters and 50 page changes) must show current rows, matching total and interactive pager within two seconds of submission. Count errors and timeouts as misses. Follow the [measurement protocol](quickstart.md#sc-003-measurement-protocol).
- **SC-004** — For unchanged test data, traversing all pages at each supported size returns every authorized match exactly once, with correct totals and zero unauthorized disclosures.
- **SC-005** — All three journeys pass in Arabic and English at 360, 768 and 1440 pixels wide without page-level horizontal scrolling, clipped actions or keyboard traps.
- **SC-006** — Every existing screen passes a review of the shared visual rules in FR-004 and FR-017–FR-018 and bilingual layouts in FR-011 and FR-012. Every management list passes the paging and access checks in SC-004.
- **SC-007** — In manager, restricted staff and platform account tests, every displayed total matches its authorized report, no restricted data appears and every permitted shortcut remains usable during a reporting outage.

## Assumptions

- [Dashboard and Reports 007](../007-dashboard-reports/spec.md) owns reporting calculations and business-day rules. The redesign uses available data and does not add new reporting calculations.
- The redesign covers all existing screens, including login, password change, registration, activation, Home, settings, shop profile, notifications, uploads and management screens. Only signed-in screens show workspace navigation. Forms, permission selectors, personal inbox messages and ticket conversations retain task-specific layouts. Future management lists follow the same grid standard. New marketplace and checkout workflows remain separate.
- Items depends on [Catalog 002](../002-catalog-items/spec.md) for records, variants and permissions. The current signed-in navigation has no Items destination. Expose it once authorized catalog browsing is available. Users and Audit log can be verified independently.
- Existing sign-in, page permissions, translations and shop boundaries remain authoritative. The proposed default of 20 rows follows the current Audit log experience. Performance and usability figures are acceptance targets pending validation.
