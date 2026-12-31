# Read contracts

These are proposed additive changes to existing authenticated GET routes under `/api/v1/`. Preserve existing write routes, live authorization, audit logging and detail payloads. Server code selects the policy. Never accept a policy, tenant boundary or arbitrary query expression from the browser.

## Grid requests

The grid sends `page=1&pageSize=20` initially, explicit `sort` and `direction=asc|desc`, plus optional criteria below. Offer 20, 50 and 100. Preserve existing omitted-parameter behavior for older clients including page size 50 and prior ordering. Keep API limits of 1–1,000,000 pages and 1–200 rows. Trim search, omit blanks, encode query values, match literal case-insensitive fragments across the indicated fields and AND distinct criteria. Exact codes for statuses come from the owning domain. Use a closed per-route mapping for sort keys, followed by stable ID in the same direction. Name and title sorts use display language with fallback. On locale change send the current page number again.

| Route | Existing policy | Search and other parameters | Grid default sort |
| --- | --- | --- | --- |
| users | users.view | q on fullName or userName, roleId UUID, isActive boolean | userName asc |
| roles | roles.view | q on either name, permissionId UUID | name asc |
| pages | pages.manage | q on either title or route, parentId UUID | title asc |
| platform/tenants | tenants.manage | q on either name or slug, status | name asc |
| platform/store-types | store_types.manage | q on either name, status | name asc |
| support/tickets | support.create | q on subject, status | subject asc |
| platform/tickets | support.manage | q on subject, status | subject asc |
| audit | audit.view | actor UUID, exact action, from inclusive and to exclusive with explicit timezone offsets | createdAt desc |

For audit, label quick search as exact action. Normalize instants to UTC. Reject from ≥ to. Use Accept-Language for display order. Only the listed sort field and its reverse are required on each grid.

Example request for the second page of active users

```http
GET /api/v1/users?page=2&pageSize=20&sort=userName&direction=asc&isActive=true
Accept-Language: en
```

Return 200 with `{items, page, pageSize, total}`. With 23 active users this example returns three rows and total 23. A valid out-of-range page returns empty items and the matching total. Apply access and criteria before count, order and slice. Use membership predicates to avoid duplicate rows. Keep existing row properties. Add authorized role summaries to the users page, localized parent labels to pages and derive role summaries from permitted grants. Resolve related labels in batches for the returned IDs.

Provide paged options independently of grid filters. Reuse permissions and roles under roles.view and pages under pages.manage where authorized. For users.view without roles.view, provide a scoped `users/role-options` read with only id and localized names under users.view, limited to roles visible for that shop. Never expose grants via this lookup. Preserve selected IDs across option pages and untouched grants when editing. Keep the anonymous approved store-types lookup separate.

Return localized ProblemDetails with trace ID for invalid typed criteria or sort (400), missing session after refresh (401), denied policy (403) and missing or inaccessible detail (404 within an authorized scope). Clear protected content on denial. Retry transient failures without replacing counts with zeros.

## Role and page details

Under the same versioned root, add independent queries. Never use a list page or interpret the permissions lookup sentinel as a role ID. Require live authorization and shop scope before projection. Return 401 without a valid session, 403 for missing policy, 404 for absent or outside-shop IDs. Errors omit record names.

| Request | Policy | Successful response |
| --- | --- | --- |
| GET roles/{id} | roles.view | 200 with id, nameAr, nameEn, systemKey and complete assigned grants (code, scope, limitValue, uncapped), independent of the paged permission catalog |
| GET pages/{id} | pages.manage | 200 with id, parentId, route, titleAr, titleEn, icon, sortOrder, requiredPermissionId and isActive |
| PUT pages/{id} | pages.manage | 204 after applying one complete page DTO to the scoped tree under the existing mutation lock. Reject identity or route changes. Validate availability, permission references and the full tree before committing and auditing. Preserve the legacy whole-tree operation. |

For PUT roles/{id}/grants keep permissions.assign and the existing grants array. The new editor also sends expectedGrants, the complete original assignment set. Preserve compatibility with legacy clients that omit it. Compare submitted baseline to current grants by code, scope, decimal limit and uncapped flag under the mutation lock before any removal. A null sales.discount limit denotes uncapped. Return 409 on mismatch without mutation. Require fresh review of current values before another save. Keep existing validation, Admin protection and audit. Return 204 on success. Never derive replacement grants from the current permission page.

## Navigation and module boundaries

- Keep `GET me` and `GET me/menu`. Use the server-supplied route, titleAr, titleEn, icon and children. Match menu destinations to registered routes. Session restoration and each protected read must succeed independently.
- **Catalog 002 integration contract** — When available, adapt its authorized item list to the same paging envelope. Inputs are mutually exclusive text (name/code fragment) or barcode (exact string, preserving leading zeros, no fallback on a miss), category ID, active status, template property IDs and permitted values, and name order. Match either localized name. Return one row per sellable ID with localized name, code, matching or primary barcode, category, unit, sale price, currency and status. Never join multiple matching barcodes into duplicate rows. Keep unavailable links hidden.
- **Reports 007 integration contract** — Consume authorized summaries with shop business-day boundaries and currency, dated sales points, posted transaction IDs and labels, and low-stock item IDs and levels. Use source-provided amounts and formatted currency precision. Each section supports independent loading and retry. Only link to authorized registered destinations. No new public API or fabricated reporting route is assumed.
