# Phase 1 — Data model

The redesign adds transient view state and read projections. Existing modules own persisted records, commands and audit history. No database migration is planned. Evaluate indexes only with representative query evidence.

| Entity | Identity and attributes | Relationships and invariants |
| --- | --- | --- |
| Workspace | Session generation, profile ID, nullable tenant ID, audience, grants, language | Platform and shop contexts are distinct. Bind all view state to this identity. Language changes preserve criteria and page number. Refresh localized ordering and focus the results heading if the prior row leaves the page. |
| Navigation entry | Registered route, titleAr, titleEn, optional icon, ordered children | Derive parent links from the authorized tree. Group labels have no destination unless registered. Ignore unknown destinations and prune empty groups. |
| Grid view | Workspace + list route + navigation instance, applied search, typed filters, sort key, direction, page, size, scroll offset, focused row ID | One active query and optional advanced filter draft per view. Data types and ranges follow the [read contract](contracts/reads.md). Never key focus by row index. |
| Result page | Query generation, items with stable ID, page, pageSize, total | Total counts authorized matches before slicing. Rows carry only permitted fields. A variant is a distinct sellable identity even with multiple barcodes. |
| Record editor | Originating view, optional record ID for create, mode, dirty flag, validation errors, opener | Drawer or dedicated page. Read-only inspection has no submit. Keep secrets out of return state. |
| Dashboard section | Workspace + section kind, required grants, reporting period, source status, optional authorized target, content | Content is a monetary value with currency, count, dated series, recent posted rows, alerts or links. Shop time and posted figures come from Reports. |

## Transitions and validation

1. Restore profile and menu before rendering private labels. A denied destination leads to a localized denial with a Home link. Invalidate outstanding requests and erase private state on logout, permission loss, offline transition or workspace change. Only static shell assets and cached public content qualify for offline display. On reconnect restore authorization and fetch fresh data.
2. Start at page 1, size 20. Text and Barcode are mutually exclusive modes of the applied search (FR-007). Search submit, chip removal, Clear All, common selection, advanced Apply, sort and size reset page to 1. Clear All retains size and order. Cancel discards the draft. Invalid ranges do not replace applied criteria.
3. Each valid request moves to loading, then populated, empty, no matches or retryable error. Discard stale generations. For positive totals use last page = ceiling(total / size). If the requested page exceeds it, request that last page once. If concurrent changes invalidate it again, offer refresh. At zero show 0 matches with no page selector.
4. Opening a record snapshots the view. Guard dirty exits including browser Back. For role edits, keep the complete original grant set and explicit changes keyed by code in the active editor only. Require a fresh review after a stale conflict. On failed save retain values while authorized. On success or return revalidate access and reload the applied query. Restore scroll and row focus after render, falling back to the results heading if missing. A direct visit without prior state returns to list defaults.
5. Resolve each dashboard section independently. Unauthorized or unconfigured sections are absent. A configured section can be loading, ready, empty or failed. Retry only the failed section and reject late data after workspace changes.
