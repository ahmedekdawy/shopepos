# Route coverage

| Audience | Routes | Actions and localization | Evidence |
| --- | --- | --- | --- |
| Public | login, register, activate | password change, onboarding, activation | SC-005/006 |
| Signed in | /, notifications | workspace shortcuts, preferences, uploads | SC-001/005/007 |
| Authorized shop | users, roles, pages, audit | manage, grant, organize, inspect | SC-001/004/005/006 |
| Authorized shop | settings, tenant-profile, support | configure, update, conversations | SC-004/005/006 |
| Platform | platform/tenants, platform/store-types, platform/tickets | approvals, deletion, reply | SC-004/005/006 |
| Catalog dependency | Items | lookup and inspection | SC-002/003/004 |

All rows require Arabic RTL and English LTR. Timing and real-user checks remain pending until recorded.

## Browser evidence

Chrome, simulated API responses. Both directions at widths 360, 768 and 1440 had no page-level overflow on Users, Roles, Pages, Audit, Settings, profile, inbox, shop tickets, platform tickets, shops and store types. All eight grids met the ten-row desktop target after moving help into an expandable section. User and role searches returned simulated totals of 23, including the last three rows on page two. These checks cover presentation. API scope checks used the PostgreSQL suite separately.

## Grid and interaction audit

In Chrome each of Users, Roles, Pages, Audit, shop tickets, platform tickets, Shops and Store types traversed 53 fixture records in ranges 1–20, 21–40 and 41–53. Each move issued one page request. Switching to 50, 100 and 20 issued one page-one request each. The independent role picker exposed 53 distinct IDs in three pages. PostgreSQL GridContractTests checked a foreign role filter, denial after revocation, scoped user results and invalid criteria. Full production option sets and tenant isolation on every deployed endpoint still need a live rollout check.

For every grid above the 1440 × 900 desktop check showed ten rows. At 360 the additional row fields expanded and the menu closed with Escape. Arabic and English at 360, 768 and 1440 showed no document overflow, including mixed Arabic and Latin menu labels. Login, activation, registration, settings, profile and notifications passed the width check too. Users retained dialog focus across four Tabs, discarded a filter draft on Escape and restored page two. Roles returned to page two via Back. Touch emulation exposed small Home links, corrected and retested at 360. Notification checkboxes use 44px minimum clickable labels. Shared colors give approximately 12.1:1 for menu text, 5.6:1 for active navigation, 6.6:1 for grid headings and 7.7:1 for text badges. These samples do not certify every keyboard path or every translated record.

Deploy the API first, verify existing requests and scoped detail and option endpoints, then deploy the web build with its matching worker manifest and bundles. Preserve prior lazy chunks for existing sessions. Leave Items hidden until a permitted menu entry and Catalog 002 provider are available. The client preserves barcode strings and separates them from text search. Variant identity, writes and price permissions require verification with the catalog owner. Home omits unavailable report sections. Final acceptance awaits the dependencies and timings in validation.md.

The available Catalog integration surface is implemented in `src/app/catalog`. It is injectable and remains hidden unless the authorized menu contains `/items` and a Catalog provider is registered. This prevents fabricated inventory data while keeping the UI compatible with the owning module. The provider owns detail reads, writes, audit behavior and price enforcement.
