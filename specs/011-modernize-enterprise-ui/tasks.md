# Tasks — Enterprise navigation and record grids

**Input** — [Specification](spec.md), [plan](plan.md), [research](research.md), [model](data-model.md), [UI](contracts/ui.md), [reads](contracts/reads.md) and [quickstart](quickstart.md).

**Organization** — Complete setup and foundation before story work. Each story has its own acceptance checkpoint. Capture the specified scenarios with automated coverage where possible and record manual evidence for live UX checks. Review the [UX checklist](checklists/ux.md) separately.

## Format and path conventions

IDs are sequential. [P] marks independent files within the parallel groups below once their prerequisites are ready. Paths start at the repository root. Each component path includes its sibling .component.html and .component.scss in the same named folder. Use typed Reactive Forms, localized labels and colocated component specs throughout. Paths for new files name the intended destination.

## Phase 1 — Setup

- [X] T001 Record baseline build, architecture, session, API and browser results using quickstart.md in `specs/011-modernize-enterprise-ui/validation.md`, distinguishing pre-existing failures from regressions.
- [X] T002 Create a route-to-screen inventory with audience, actions, translation needs and SC-001–007 evidence slots in `specs/011-modernize-enterprise-ui/coverage.md` using `src/shop-pos-web/src/app/app.routes.ts` and contracts/ui.md.

## Phase 2 — Foundation

- [X] T003 [P] Define navy and light surfaces, blue accents, spacing, type, focus and logical RTL layout tokens in src/shop-pos-web/src/styles.scss. Scope narrow entry cards separately from full-width workspaces (FR-004, FR-017–018).
- [X] T004 [P] Bind private view lifetime to the authenticated identity in `src/shop-pos-web/src/app/auth/session.service.ts` and invalidate on logout, denial, offline or account change. Apply [data-model.md](data-model.md) — `Workspace.Session generation`, `Workspace.profile ID`, `Workspace.tenant ID`, `Workspace.audience`, `Workspace.grants`, `Workspace.language`.
- [X] T005 [P] Centralize bilingual labels, fallback and direction changes in `src/shop-pos-web/src/app/i18n/language.service.ts` without resetting active criteria (FR-011).
- [X] T006 Build the reusable responsive dialog in `src/shop-pos-web/src/app/shared/drawer/drawer.component.ts` with logical side selection, accessible title, trapped focus, Escape, opener restoration and mobile full-screen forms (FR-012–014).
- [X] T007 Integrate shared branding, language selection, skip link and private/public layout boundaries in `src/shop-pos-web/src/app/app/app.component.ts`. Keep logo fallback and localized direction.

**Checkpoint** — Both languages and workspace invalidation are available to all stories.

## Phase 3 — US1 · Know where I am and switch tasks (P1, MVP)

**Goal** — Give each audience a safe landing page and persistent navigation (FR-001–003, FR-011–012, FR-017–020).

**Independent test** — Compare manager, restricted and platform sessions after sign-in. Open an allowed nested destination and a forbidden direct address. Check breadcrumbs, keyboard focus and Home when reporting is absent or fails. Apply SC-001 and SC-007.

### Acceptance coverage

- [X] T008 [P] [US1] Cover authorized trees, unknown routes, empty groups, deep links and denied labels in `src/shop-pos-web/src/app/navigation/navigation.spec.ts`.
- [X] T009 [P] [US1] Cover role-specific Home, partial failure, missing sources and stale workspace replies in `src/shop-pos-web/src/app/shell/home/home.component.spec.ts`.

### Implementation

- [X] T010 [US1] Model permitted menu paths in `src/shop-pos-web/src/app/navigation/navigation.ts` using me/menu, adding the icon field to `src/shop-pos-web/src/app/auth/session.service.ts`. Resolve groups and registered destinations, prune unavailable leaves and preserve order per [data-model.md](data-model.md) — `Navigation entry.Registered route`, `Navigation entry.titleAr`, `Navigation entry.titleEn`, `Navigation entry.icon`, `Navigation entry.ordered children`.
- [X] T011 [P] [US1] Move recursive navigation into the collapsible sidebar in `src/shop-pos-web/src/app/navigation/menu/menu.component.ts` with keyboard operation, localized labels, safe icon mapping and active ancestor expansion.
- [X] T012 [P] [US1] Derive direct-entry paths, linked ancestors, group-only text and the current label from authorized paths in `src/shop-pos-web/src/app/navigation/breadcrumbs/breadcrumbs.component.ts`.
- [X] T013 [US1] Guard registered lazy destinations after session restoration in `src/shop-pos-web/src/app/app.routes.ts`. Match platform and shop policies separately, including authorized destinations outside the configured menu, and supply a safe Home denial state.
- [X] T014 [US1] Compose sidebar, breadcrumbs, compact header, mobile focus handling, public-only offline shell and reauthorized reconnect flow in `src/shop-pos-web/src/app/shell/shell/shell.component.ts`. Preserve existing tour, shortcuts, install, update and sign-out actions.
- [X] T015 [P] [US1] Restyle login and password challenge in `src/shop-pos-web/src/app/auth/login/login.component.ts`. Distinguish credential errors from failed Home navigation in `src/shop-pos-web/src/app/auth/session.service.ts` and retry route transitions without resending credentials.
- [X] T016 [P] [US1] Apply the bilingual entry layout and validation feedback in `src/shop-pos-web/src/app/tenancy/registration/registration.component.ts` and `src/shop-pos-web/src/app/tenancy/activation/activation.component.ts`.
- [X] T017 [P] [US1] Model independent authorized sections, retry and stale-result suppression in `src/shop-pos-web/src/app/shell/home/dashboard.ts` per [data-model.md](data-model.md) — `Dashboard section.Workspace`, `Dashboard section.section kind`, `Dashboard section.required grants`, `Dashboard section.reporting period`, `Dashboard section.source status`, `Dashboard section.authorized target`, `Dashboard section.content`.
- [X] T018 [US1] Replace the duplicate Home menu in `src/shop-pos-web/src/app/shell/home/home.component.ts` with authorized shortcuts, help, uploads and optional KPI, trend, text summary, posted activity and alert sections. Distinguish empty, missing and failed sources.
- [X] T019 [P] [US1] Apply shared headings, validation and responsive controls to settings and shop profile in `src/shop-pos-web/src/app/settings/settings/settings.component.ts`.
- [X] T020 [P] [US1] Preserve message and preference workflows while adopting the shared layout in `src/shop-pos-web/src/app/notifications/inbox/inbox.component.ts`.
- [X] T021 [P] [US1] Preserve progress, retry and access restrictions while restyling `src/shop-pos-web/src/app/files/uploads/uploads.component.ts`.
- [X] T022 [US1] Record SC-001, no-report Home, offline recovery, sign-in and lazy chunk availability for both audiences in `specs/011-modernize-enterprise-ui/validation.md`.
- [ ] T023 [US1] **Requires Reports 007** — Connect the authorized reports source in `src/shop-pos-web/src/app/shell/home/report-sections.ts` to the Home section model. Reconcile shop-day amounts and currency with posted documents and record SC-007 in `specs/011-modernize-enterprise-ui/validation.md`.

**Checkpoint** — Navigation and Home fallback can ship independently. Full reporting acceptance remains open until the real source is connected.

## Phase 4 — US2 · Find an item anywhere in the catalog (P1)

**Goal** — Deliver consistent server-side grids across all management lists (FR-004–012, FR-015–018, FR-021–022).

**Independent test** — Use 53 authorized rows and 23 matches. Expect 20/20/13 then 20/3 at size 20. Traverse all sizes in both directions with tied labels. Repeat for each audience and scan a last-page barcode on Items. Apply SC-003–006.

### Acceptance coverage

- [X] T024 [P] [US2] Specify typed filtering, legacy defaults, invalid sort, bounds and stable ordering cases in tests/ShopPos.UnitTests/Common/GridQueryTests.cs.
- [X] T025 [P] [US2] Cover pagination, scoped options, cross-shop totals, unauthorized reads and unaffected older callers in tests/ShopPos.IntegrationTests/Infrastructure/GridContractTests.cs using PostgreSQL.
- [X] T026 [P] [US2] Add authorized, denied, absent and outside-shop direct role/page GET cases plus single-page save, invalid tree rollback and audit assertions in tests/ShopPos.IntegrationTests/Navigation/ManagementDetailTests.cs (FR-021).
- [X] T027 [P] [US2] Cover grant round trips across three pages, filtered edits, scope and discount preservation, explicit revocation, stale conflict, denied assignment and protected Admin in tests/ShopPos.IntegrationTests/Identity/GrantReplacementTests.cs (FR-022).
- [X] T028 [P] [US2] Cover draft dismissal, chip removal, Clear All, late responses, locale changes retaining page number when a focused row moves, barcode versus text collisions, leading zeros, unmatched scans and page correction in `src/shop-pos-web/src/app/shared/grid-view.spec.ts`.

### Shared reads and presentation

- [X] T029 [P] [US2] Define allowlisted per-list criteria, direction, locale and validators in `src/ShopPos.Application/Common/GridQuery.cs`. Retain existing limits and wire optional criteria through ListRequest in `src/ShopPos.Application/Tenancy/RegistrationHandlers.cs` without altering legacy defaults (contracts/reads.md).
- [X] T030 [P] [US2] Define view identity, filter draft, applied state, locale requery on the same page and reset transitions in `src/shop-pos-web/src/app/shared/grid-view.ts` per [data-model.md](data-model.md) — `Grid view.Workspace`, `Grid view.list route`, `Grid view.navigation instance`, `Grid view.applied search`, `Grid view.typed filters`, `Grid view.sort key`, `Grid view.direction`, `Grid view.page`, `Grid view.size`, `Grid view.scroll offset`, `Grid view.focused row ID`, `Grid view.active query`, `Grid view.advanced filter draft`.
- [X] T031 [US2] Define the typed response envelope and cancellable page stream in `src/shop-pos-web/src/app/shared/grid-read.ts` using `src/shop-pos-web/src/app/shared/api.ts` with private cache protections per [data-model.md](data-model.md) — `Result page.Query generation`, `Result page.items`, `Result page.page`, `Result page.pageSize`, `Result page.total`. Reject stale generations and bound last-page correction.
- [X] T032 [P] [US2] Build semantic sortable rows, labeled actions, responsive detail expansion, error retry, empty and no-match states in `src/shop-pos-web/src/app/shared/grid/grid.component.ts`. Announce results and expose direction without relying on color.
- [X] T033 [P] [US2] Build range, total, page selection, bounded moves and size control in `src/shop-pos-web/src/app/shared/pager/pager.component.ts` including zero-result behavior.
- [X] T034 [P] [US2] Build quick search with explicit Text and Barcode modes for Items, Enter submission, common controls, removable chips, applied count, Clear All and advanced draft Apply/Cancel in `src/shop-pos-web/src/app/shared/grid-filters/grid-filters.component.ts`.
- [X] T035 [US2] Implement independently paged option selection in `src/shop-pos-web/src/app/shared/lookup/lookup.component.ts`. Preserve selected IDs across pages and restrict choices to the active workspace.

### First complete list

- [X] T036 [US2] Filter users by name, login, membership and active state before slicing in `src/ShopPos.Application/Identity/UserHandlers.cs`. Batch visible role labels and add scoped role options without exposing grants.
- [X] T037 [US2] Bind user criteria and users/role-options in `src/ShopPos.Api/Controllers/UsersController.cs` under users.view. Preserve existing detail and write authorization.
- [X] T038 [US2] Integrate Users in `src/shop-pos-web/src/app/users/users/users.component.ts` with the new controls, role choices, active status and authorized actions. Replace eager list reads and keep commands protected against duplicate submission.

### Other management lists

- [X] T039 [US2] Add role name and permission membership filters plus localized page title, route and parent filters in `src/ShopPos.Application/Identity/UserHandlers.cs`. Project parent labels and retain the roles versus permissions distinction.
- [X] T040 [P] [US2] Implement RoleDetailQuery and its handler in src/ShopPos.Application/Identity/RoleDetailQuery.cs under roles.view. Resolve the scoped role by ID and return the complete assigned grant snapshot per contracts/reads.md.
- [X] T041 [P] [US2] Implement PageDetailQuery and its handler in src/ShopPos.Application/Navigation/PageDetailQuery.cs under pages.manage. Resolve one scoped PageDto by ID and enforce missing-record semantics per contracts/reads.md.
- [X] T042 [P] [US2] Add an audited single-page command in src/ShopPos.Application/Navigation/PageHandlers.cs. Reuse mutation locking, immutable route checks, reference validation and whole-tree checks without changing unrelated rows or the legacy operation.
- [X] T043 [P] [US2] Compare optional expected grants to current assignments under the existing lock in src/ShopPos.Application/Identity/RoleHandlers.cs before replacement. Reject stale baselines without mutation and preserve permissions.assign, validation, protected Admin and audit.
- [X] T044 [P] [US2] Expose T040–T043 via scoped detail GETs, single-page PUT and the optional expectedGrants input. Bind optional list and lookup criteria in `src/ShopPos.Api/Controllers/RolesController.cs` and `src/ShopPos.Api/Controllers/PagesController.cs` retaining roles.view and pages.manage boundaries.
- [X] T045 [P] [US2] Forward platform shop and store-type criteria from `src/ShopPos.Api/Controllers/TenantsController.cs` to `src/ShopPos.Application/Identity/UserHandlers.cs` and src/ShopPos.Infrastructure/Tenancy/TenantService.cs. Preserve platform checks and the approved-only public lookup.
- [X] T046 [P] [US2] Support exact action, actor and inclusive-start/exclusive-end UTC bounds with invalid-range feedback and reversible time order in `src/ShopPos.Api/Controllers/AuditController.cs` and `src/ShopPos.Application/Audit/AuditQuery.cs`.
- [X] T047 [P] [US2] Carry subject and status filters through `src/ShopPos.Api/Controllers/SupportController.cs`, `src/ShopPos.Application/Support/TicketHandlers.cs` and src/ShopPos.Infrastructure/Support/SupportAccess.cs. Retain distinct shop and platform policies and detail reads.
- [X] T048 [P] [US2] Integrate the Roles grid and permission selector in `src/shop-pos-web/src/app/roles/roles/roles.component.ts` preserving protected Admin rules and grants beyond the visible page.
- [X] T049 [P] [US2] Integrate Pages in `src/shop-pos-web/src/app/pages/pages/pages.component.ts` with independent parent choices, localized labels and preserved hierarchy rules.
- [X] T050 [P] [US2] Integrate Shops and Store types in `src/shop-pos-web/src/app/platform/approvals/approvals.component.ts` retaining approval controls and exact slug confirmation for deletion.
- [X] T051 [P] [US2] Integrate audit filtering and paging in `src/shop-pos-web/src/app/audit/audit/audit.component.ts` retaining expandable read-only changes and prior valid results on an invalid interval.
- [X] T052 [P] [US2] Integrate both ticket grids in `src/shop-pos-web/src/app/support/tickets/tickets.component.ts` preserving conversation, attachment, reply and close permissions.
- [X] T053 [US2] Record traversal, option completeness, one-page network reads and tenant isolation for the eight existing list destinations in `specs/011-modernize-enterprise-ui/coverage.md`.
- [ ] T054 [US2] **Requires Catalog 002** — Map authorized name/code, exact string barcode with no text fallback, category, status and property queries to the catalog source in `src/shop-pos-web/src/app/catalog/item-read.ts`. Respect variant identity per data-model.md `Result page.items` and document source compatibility in `specs/011-modernize-enterprise-ui/coverage.md`.
- [X] T055 [US2] Integrate `src/shop-pos-web/src/app/catalog/items/items.component.ts` and its authorized lazy entry in `src/shop-pos-web/src/app/app.routes.ts` with localized fields, currency, scan handling and per-row actions. Keep links absent without a configured catalog source.
- [ ] T056 [US2] Record barcode uniqueness, full traversal and 100 timed changes following quickstart.md §SC-003 measurement protocol on 10,000 real catalog records per SC-003 and SC-004 in `specs/011-modernize-enterprise-ui/validation.md`.

**Checkpoint** — Existing grids are independently demonstrable. Keep item acceptance separate from sample-data coverage.

## Phase 5 — US3 · Return to the same place after inspecting a record (P2)

**Goal** — Restore list context after drawer and dedicated-page workflows (FR-003, FR-010, FR-013–014).

**Independent test** — From page two of filtered Users, dismiss a drawer and verify focus. From a dedicated Roles page return by breadcrumb and Back. Repeat with a variant in Items for SC-002. Include a removed last row, a failed save, a dirty exit and an account switch.

### Acceptance coverage

- [X] T057 [P] [US3] Specify browser history, direct visits, stale workspace, deleted-row fallback and focus restoration in `src/shop-pos-web/src/app/shared/grid-return.spec.ts`.
- [X] T058 [P] [US3] Cover read-only details, dirty exit, discard, failed save and keyboard containment in `src/shop-pos-web/src/app/shared/record-editor.spec.ts`.

### Implementation

- [X] T059 [P] [US3] Implement the editor lifecycle and unsaved-change guard in `src/shop-pos-web/src/app/shared/record-editor.ts` per [data-model.md](data-model.md) — `Record editor.Originating view`, `Record editor.record ID`, `Record editor.mode`, `Record editor.dirty flag`, `Record editor.validation errors`, `Record editor.opener`. Keep sensitive fields out of navigation state.
- [X] T060 [P] [US3] Implement in-memory snapshots and post-refresh scroll and focus restoration in `src/shop-pos-web/src/app/shared/grid-return.ts` per data-model.md `Grid view.scroll offset` and `Grid view.focused row ID`. Keep the current page and focus the results heading when localized sorting moves the row away. Invalidate on session changes.
- [X] T061 [US3] Coordinate guarded detail navigation, direct access, Back and nonduplicating parent links in `src/shop-pos-web/src/app/app.routes.ts` and `src/shop-pos-web/src/app/navigation/breadcrumbs/breadcrumbs.component.ts`. Resolve protected names only after authorization.
- [X] T062 [P] [US3] Integrate simple user views, creation and editing with `src/shop-pos-web/src/app/users/users/users.component.ts` using the shared drawer, validation feedback, opener restoration and refreshed results.
- [X] T063 [P] [US3] Use the scoped page detail and single-page PUT for drawer edits, refresh the authorized menu and integrate permitted approval details with `src/shop-pos-web/src/app/pages/pages/pages.component.ts` and `src/shop-pos-web/src/app/platform/approvals/approvals.component.ts` preserving action confirmations and list state.
- [X] T064 [P] [US3] Move role permission matrices into `src/shop-pos-web/src/app/roles/role-editor/role-editor.component.ts` and connect `src/shop-pos-web/src/app/roles/roles/roles.component.ts`. Read direct entries through T044. Merge explicit changes and revocations by code against the complete grant snapshot independently of visible options. Submit expectedGrants and merged grants, block incomplete saves and require fresh review on conflict. Cover filtered multi-page edits in src/shop-pos-web/src/app/roles/role-editor/role-editor.component.spec.ts.
- [X] T065 [P] [US3] Preserve each ticket list's criteria and focus around authorized conversations in `src/shop-pos-web/src/app/support/tickets/tickets.component.ts`. Keep audit changes inline in `src/shop-pos-web/src/app/audit/audit/audit.component.ts`.
- [ ] T066 [US3] **Requires Catalog 002 and T055** — Route editable variants to `src/shop-pos-web/src/app/catalog/item-editor/item-editor.component.ts` and simple records to drawers in `src/shop-pos-web/src/app/catalog/items/items.component.ts`. Use catalog-owned commands, enforce price permissions and refresh after save.
- [ ] T067 [US3] Record SC-002 timing and both return paths, including stale access, last-page shrink and failed-save recovery in `specs/011-modernize-enterprise-ui/validation.md`.

**Checkpoint** — Review return behavior on Users and Roles independently of Catalog. Keep SC-002 open until real-item evidence exists.

## Phase 6 — Polish and cross-cutting concerns

- [X] T068 [P] Audit bilingual layouts against SC-005–006 at 360, 768 and 1440 pixels. Record ten-row density, touch sizing, keyboard traversal, contrast, status text and mixed-direction evidence per route in `specs/011-modernize-enterprise-ui/coverage.md`.
- [X] T069 [P] Run the quickstart build and test commands, including src/shop-pos-web/src/app/architecture.spec.ts, PostgreSQL integration tests and installed offline checks. Record results and any remaining blocked scenarios in `specs/011-modernize-enterprise-ui/validation.md`.
- [ ] T070 Reconcile all seven outcomes with real evidence and document compatible server-first rollout and regressions in `specs/011-modernize-enterprise-ui/coverage.md`. Keep unverified dependencies open until rerun.

## Dependencies and execution order

- T001–T002 → T003–T007 → US1 and US2. Follow numeric order unless a parallel group or independent dependency is listed below.
- US1 core T008–T022 → Home MVP. T018 plus Reports 007 → T023. Reporting never blocks other stories.
- US2 T024–T038 → Users → T039–T053 for remaining existing lists. T038 plus Catalog 002 → T054–T056. Route edits in T055 follow T013.
- US3 T057–T061 needs T012–T014 and T038. T063 and T064 also require T044 for detail reads and protected saves. T062 can follow immediately. T063–T065 require their corresponding grids in T048–T052. T066 follows T055 and T061. T067 needs T062–T066 for full evidence.
- T068–T069 can run incrementally after each available slice. T070 requires T023, T053, T056, T067 and final T068–T069 evidence. Serialize edits to the same evidence file.

## Parallel examples

- Foundation — T003, T004 and T005 use separate files. Complete them before T006–T007.
- US1 — T008 and T009 together, then T011 and T012 after T010. T015–T017 can proceed together after T014, as can T019–T021 after T018.
- US2 — T024–T028 together, then T029 and T030. Split T032–T034 after T031. After T039 run T040–T043 in parallel, then T044–T047 in parallel and complete the corresponding reads before splitting T048–T052.
- US3 — T057 and T058 together, then T059 and T060. After T061 and the relevant grid work, split T062–T065 by feature.

## Implementation strategy

Deliver the shell and permission-aware Home fallback first. Prove server paging on Users and pair it with the first drawer before expanding across the remaining lists. Release compatible reads ahead of the UI. Keep unavailable business sections hidden and report dependency-specific acceptance separately. Follow [quickstart.md](quickstart.md) for evidence. A completed task indicates its own scope only.
