# Implementation Plan — Enterprise navigation and record grids

**Spec Kit feature** `011-modernize-enterprise-ui` · **Git branch** `frontend-component-structure` · **Date** 2026-12-31 · [Approved decisions and specification](spec.md)

## Summary

Redesign every existing screen around the bilingual shell and apply server-side grids to every management list. Deliver navigation and a usable Home independently of future business data. Replace eager list loading with typed, cancellable reads. Retain existing permissions and legacy commands. Add authorized detail queries and a single-page update so grid edits cannot replace a partial hierarchy. Protect grant replacement with a complete baseline. [Research](research.md) explains the choices.

## Technical Context

| Area | Project constraints and decisions |
| --- | --- |
| Languages and runtime | TypeScript 6, Angular 22.3, Node 24 and npm 11. C# targeting net11.0 with SDK from global.json. |
| Dependencies | Angular Router, Reactive Forms, signals, RxJS, ngx-translate, SCSS and service worker. ASP.NET Core, MediatR, FluentValidation, EF Core 11 and Npgsql. No new UI library planned. |
| Storage | PostgreSQL, existing scoped records and ephemeral per-session views. No schema change proposed. |
| Tests | Angular CLI Vitest and jsdom including architecture checks, xUnit and PostgreSQL Testcontainers, live browser and representative-user checks. |
| Target | Installable web application on desktop POS, tablet and mobile with Arabic RTL by default and English LTR. Existing modular monolith. |
| Scale and outcomes | All current routes, eight existing management list destinations including both support audiences, plus Catalog Items when available. At least 95 of 100 interactions within two seconds on 10,000 items. See SC-001–007 for acceptance. |

## Constitution Check

| Principle | Before research | After design |
| --- | --- | --- |
| I. Spec before code | Pass, five decisions recorded | Pass, planning documents only. Checklist, tasks and analysis precede implementation. |
| II. Money and stock | Pass, display scope only | Pass, posted totals, currency and stock figures come from owning modules. No recalculation or stock mutation. |
| III. Server permissions | Pass, existing live policies | Pass, scoped reads, options, counts and dashboard sections. Preserve command guards, audit and platform separation. |
| IV. Modular monolith | Pass, existing projects | Pass, query handlers and module-owned projections. No cross-module table access. |
| V. Test business rules | Pass, existing suites identified | Pass for design, validation matrix covers permissions, isolation, paging, accessibility and regressions. Execution remains pending. |
| VI. AI approval | Pass, no generation scope | Pass, no changes to approval or publication. |
| Technology and tenancy | Pass, current stack retained | Pass, separate component files, Reactive Forms, localized PWA, versioned contracts, tenant scoping, private configuration and no new public sharing. |

## Project Structure

### Documentation (this feature)

Under `specs/011-modernize-enterprise-ui/` use [research](research.md), [data model](data-model.md), [read contracts](contracts/reads.md), [UI contract](contracts/ui.md) and [validation guide](quickstart.md). Task decomposition follows in a separate command.

### Source Code (repository root)

| Location | Responsibility |
| --- | --- |
| src/shop-pos-web/src/styles.scss and src/app under that web project | Define layout, typography, spacing, color and focus variables. Scope narrow cards to entry forms. |
| src/shop-pos-web/src/app/{app,shell,navigation,auth} and app.routes.ts | Coordinate branding, language, restored session, authorized destination checks, breadcrumbs, menu, dashboard and route error recovery. |
| src/shop-pos-web/src/app/shared | Add grid, pager, filter and dialog components plus typed read state. Every component has its own named folder with separate .component.ts, .component.html and .component.scss files. |
| src/shop-pos-web/src/app/{users,roles,pages,audit,platform,support,settings,notifications,tenancy} | Retain lazy feature boundaries, supply allowed columns and filters, adopt shared presentation and preserve existing commands. Restyle upload tools in place. |
| src/ShopPos.Api/Controllers and src/ShopPos.Application/{Common,Identity,Navigation,Audit,Tenancy,Support} | Bind optional list parameters, validate typed queries and project allowed rows. Extend Lists, AuditQuery, Tickets and ListRequest without changing legacy callers. |
| src/ShopPos.Infrastructure/{Tenancy,Support} | Forward criteria through TenantService.Tenants and SupportAccess.List within existing platform checks. |
| tests/ShopPos.UnitTests, tests/ShopPos.IntegrationTests and colocated web specs | Validate query rules, PostgreSQL translation, isolation, accessible workflows and navigation. |

### Delivery sequence

1. **Navigation and surfaces** (FR-001–004, 011–012, 017–020). Establish visual rules and entry screens, move the authorized menu out of Home, resolve direct visits and build the role-aware Home fallback. Restrict offline content to the public cache and shell. Verify sign-in, lazy navigation and offline recovery before adding data sections.
2. **First complete grid** (FR-005–010, 013–016, 021–022). Use Users to prove query validation, one-page reads, independent lookups, drawer focus and state recovery. Add tests with duplicates, restricted accounts and out-of-order responses. Deploy compatible server changes before clients that depend on them.
3. **Remaining screens**. Apply the contract to Roles, Pages, Audit, Shops, Store types and both ticket lists. Add scoped role and page detail handlers before direct entry. Merge explicit grant edits by permission code over a complete snapshot, compare the original grants under the existing mutation lock and retain audit and Admin protections. Use the [detail contracts](contracts/reads.md#role-and-page-details) for single-page saves and stale-edit recovery. Cover signed-in forms, uploads and inbox. Review all routes against the UI matrix.
4. **Dependent integration**. Connect [Catalog 002](../002-catalog-items/spec.md) and [Reports 007](../007-dashboard-reports/spec.md) only when their authorized sources exist. Validate contracts against fixtures first. Keep real catalog and reconciliation checks open until those modules can run. Never count fixture-only checks as end-to-end completion.

## Complexity Tracking

No constitutional exceptions requested. The primary delivery risk is unavailable module data. The fallback and dependency-specific acceptance checks above separate usable functionality from outstanding integration work.
