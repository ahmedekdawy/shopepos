# Enterprise UI validation

## Baseline

Angular production build passed. Vitest passed 16 tests across seven files with Node 26.15.1 (above the project pin). API port 7043 active, web port 4200 inactive. Debug assembly locks from the existing Visual Studio process prevent concurrent rebuild. Release build and 31 unit tests passed. Integration results tracked separately. No credentials used.
## Foundation and Home

18 web tests passed, including navigation and section failures. Docker baseline after starting Docker Desktop: 22 of 24 integration tests passed. Existing failures are FinalSchemaTests.AllModules (6 migrations vs 5 expected) and OnboardingContractTests.EmailActivationAndIndependentProposal (403 vs expected 404). Real report sources are absent.

## Live browser and backend

Chrome with synthetic responses on localhost:4200 exercised shop and platform login, lazy Home and grid routes, user drawer Escape, role detail and browser Back on page two, draft cancellation and mobile menu dismissal. No reporting data supplied. Offline event removed navigation. SC-001 still needs timed participants. API validation used Release and disposable PostgreSQL. Unit tests passed 32/32 and integration tests passed 25/27 with only the two baseline failures.

## Final checks for available modules

Angular production build succeeded. Vitest passed 29/29 tests in 13 files including architecture checks. Release .NET results remain 32/32 unit and 25/27 integration on disposable PostgreSQL. Both failures match the baseline above. The running Visual Studio API still needs a rebuild and restart before a live client test.

Chrome loaded the production build on an isolated loopback origin. Disconnecting during first installation could fail the reload. After the worker served an online navigation, offline reload returned HTTP 200 from the worker, displayed the Arabic offline message and restored the login form on reconnect. This verifies the installed worker, not a first visit without connectivity. Login and navigation checks used simulated API responses and no live accounts.

SC-001 and SC-002 participant timings remain unmeasured. SC-003 and real barcode traversal require Catalog 002 with the prescribed dataset. SC-007 requires Reports 007 and posted documents. Keep these acceptance checks open.

## Continued implementation checks

The Catalog adapter maps localized name/code, exact barcode strings, category, active state and template properties. Variant rows route to the item editor. Simple rows open a drawer with a Catalog-owned optional update command. Edits require view and management grants, and price changes additionally require `items.price.change`. Failed saves retain the dirty form. Browser Back, parent navigation and successful last-row removal return to the saved Items view. These behaviors are covered by 38 frontend tests.

The real Catalog 002 API and its 10,000-record dataset are absent from this checkout, so barcode uniqueness, 100 timed changes and participant timing remain unverified. Reports 007 is also absent, so reconciliation remains open.
