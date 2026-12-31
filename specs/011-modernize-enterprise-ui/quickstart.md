# Validation guide — Enterprise UI

Run after implementation from the repository root. Use a disposable development database, the SDK selected by global.json, trusted localhost HTTPS, Docker with Linux containers, PostgreSQL, Node 24.24 and npm 11. Supply private connection, JWT, bootstrap and storage settings using the [repository setup](../../README.md). Allow the web origin http://localhost:4200. Avoid production data and credentials.

## Start and test

PowerShell terminal one

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet tool restore
dotnet restore ShopPos.slnx
dotnet build ShopPos.slnx
dotnet test ShopPos.slnx
dotnet ef database update --project src/ShopPos.Infrastructure --startup-project src/ShopPos.Api
dotnet run --project src/ShopPos.Api --no-launch-profile --urls https://localhost:7043
```

PowerShell terminal two, also from the repository root

```powershell
Set-Location src/shop-pos-web
npm ci
npm test -- --watch=false
npm run build -- --configuration production
npm start
```

Expect passing builds, architecture tests and unit/integration tests. Keep both servers running. Visit http://localhost:4200 and verify the login page and lazy chunks load from that origin. For installed/offline checks serve the production browser output over trusted HTTPS with navigation fallback and the matching allowed API origin.

## Test data

Use authorized test accounts for a platform administrator, a manager, restricted staff and a second shop. Prepare 53 visible records in the test list with 23 matching the combined criteria, tied display names and an outside-shop duplicate label. Include choices beyond page one. For Items use 23 active items in one category, a unique last-page barcode and a separate 10,000-item performance dataset. Use posted sales and a draft for the same shop business day. Catalog and reporting checks require the owning modules. Record blocked checks explicitly.

## SC-003 measurement protocol

Use a production build, one authenticated manager, Arabic, 20 rows per page, no CPU throttling and an effective network profile of 10 Mbps down, 2 Mbps up and 100 ms round-trip latency. Record browser, device, server, actual latency and dataset revision. Warm the initial list once. Prepare two alternating categories with at least 40 items each in the 10,000-item dataset. Repeat 50 times, alternating the category on each iteration and then requesting page two. Wait for each outcome before continuing. Time from submitting each change to the first frame with matching rows, total and enabled applicable controls. Include failures in the denominator, count anything over two seconds as a miss and report the count out of 100.

## Run and record

| Coverage | Procedure and expected result |
| --- | --- |
| SC-001 | Time ten users navigating from Audit to Users and naming their location. At least nine succeed unaided within 15 seconds. Verify menu, breadcrumb, direct visits, Home and denial across both audiences. |
| SC-002 | Ask ten users to find an item, inspect it and return. At least nine finish within 45 seconds with original criteria. Repeat with browser Back and the parent link. Check drawer focus, dirty exits, failed saves and a last-row removal. |
| SC-003 | Use the SC-003 measurement protocol above. At least 95 complete within two seconds. For this unchanged dataset verify one list page per change with no background full-list fetch. |
| SC-004 | Traverse 20, 50 and 100 sizes on every grid. Compare IDs and totals to the authorized fixture. At size 20 expect 20/20/13, then 20/3 after applying the filters. Check reverse order, independent options, a Barcode-mode collision with another code, an unmatched scan, a leading zero and a separate Text-mode fragment, active chips, Clear All, draft cancellation, invalid dates, zero matches and stale replies. Verify denied reads, direct detail URLs, counts and option labels never disclose other shops. |
| SC-005 | Repeat all journeys in Arabic and English at 360, 768 and 1440 pixels using keyboard and touch. Check no page overflow, visible focus, menu direction, Escape, readable codes, announced results and language switching. Disconnect, reconnect and change account. Only public cached content and the static shell remain offline. No protected results survive authorization loss. Change language with tied labels and a row that moves off-page. Expect the original page number and focus on the results heading. |
| SC-006 | Review every [screen group](contracts/ui.md) including entry and password challenge, role matrix, confirmation controls and uploads. At 1440 × 900 verify ten single-line rows and on touch verify 44 × 44 targets. Open role and page details directly with permitted, denied and foreign-shop IDs. Save one page and compare all others, then reject a cycle. Assign grants across three pages, including own scope and a capped discount. Edit only page two under a filter. Compare all reopened assignments by code, repeat with uncapped discount and explicit revocation, and verify incomplete data blocks saving. Simulate a second editor changing grants. Expect 409 and no overwrite from the stale editor. |
| SC-007 | Compare Home figures to posted documents for the shop day, excluding the draft. Verify restricted staff and platform views. Simulate a section failure, then retry. Shortcuts still work. Without report sources verify identity, help and permitted shortcuts with no fabricated figures. |

For each check capture build revision, fixture, role, locale, viewport, observed result and pass, fail or blocked status. Attach sanitized evidence only. Use the [read contract](contracts/reads.md) for request assertions and [state model](data-model.md) for recovery checks.
