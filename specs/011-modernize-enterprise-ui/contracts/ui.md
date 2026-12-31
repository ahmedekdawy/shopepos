# User interface contract

## Screen layout

Desktop order in English, mirrored in Arabic

```text
┌────────────────┬─────────────────────────────────────────────────┐
│ Shop / logo    │ Workspace        Language   Help   Account      │
│ Home           ├─────────────────────────────────────────────────┤
│ Administration │ Home › Administration › Users                   │
│   ▸ Users      │ Users                                + New user │
│     Roles      │ Search…    Role    Status    Advanced filters 2 │
│     Pages      │ Active ×   Manager ×                  Clear All │
│ Audit log      │ Name         Username     Roles    Status       │
│                │ …                                        Open  │
│                │ 21–23 of 23      Rows 20      ‹  1  [2]  ›      │
└────────────────┴─────────────────────────────────────────────────┘
```

Illustrative labels follow the configured tree. Use a navy navigation surface, light canvas, white surfaces, blue actions, subtle elevation, rounded controls and a visible focus ring. Distinguish active links using a marker and weight. At 1440 × 900 display ten single-line rows above the fold when available. At 768 and 360 pixels use a menu drawer, wrap the toolbar, collapse secondary fields into expandable row details and keep identity and actions visible. Touch targets are at least 44 × 44 pixels. Keep codes, barcodes and amounts readable in mixed-direction text.

| Area | Behavior |
| --- | --- |
| Login, password challenge, registration, activation | Branded narrow entry surfaces with language control, localized validation, existing challenge and activation workflows. No private navigation. |
| Signed-in shell | Persistent collapsible sidebar and compact header. Preserve logo, initials, language, tour, help, sign out, install and update prompts, Alt+L, Alt+H and F1. Expose labeled icon controls and a skip link. |
| Home | Workspace and shortcuts first. Show authorized KPI cards, chart with equivalent text, latest posted transactions and low-stock alerts where available. Preserve upload tools. Distinguish failures from empty data. |
| Users, Pages, Shops, Store types | Full-width grids. Use drawers for simple details and editing. Preserve independent permissions for account actions, approvals and destructive confirmations. Keep shop deletion slug confirmation. |
| Roles, Items | Dedicated pages for grant matrices and editable variants. For simple records use drawers. Retain change protections for Admin and sensitive permissions. |
| Audit, shop and platform support | Inline read-only audit change details. Open ticket conversations with their existing attachment, response and close controls subject to authorization. |
| Settings, profile, notifications, uploads | Retain task-specific forms, preferences, inbox and file progress. Share headings, spacing, error handling and responsive controls. |

## Interaction rules

- On successful login load profile and menu and navigate to Home. Separate invalid credentials from a failed route or chunk load. Offer localized retry for navigation failures. Never retry password submission automatically.
- Use current page semantics, clickable permitted ancestors and non-link group labels. For record drawers show the record breadcrumb inside the dialog. Browser Back and parent link restore the same grid without duplicating history entries. Direct entry resolves authorized labels before display.
- Use semantic table headers and labeled sort buttons with announced direction. Provide explicit Search and Enter submission. On Items, default to Text mode and provide a labeled Barcode mode for exact scanner input without text fallback. Requery on language change, preserving the page number and focusing the results heading if the row moves away. Expose common filters per FR-015 and a full advanced draft with Apply and Cancel. Localize option labels, chips, count, loading, status and pager. Use a polite announcement for changes and an alert for errors.
- Drawers open on the logical end side for forms and filters, start side for navigation. Label the dialog, move focus inside, contain keyboard traversal and provide Escape and Close. On mobile use full-screen forms. Return focus to the opener on cancellation or the target heading on navigation. Protect dirty record edits. Keep a complete grant draft independent of the visible permission page. Offline, clear private content and show only the static shell and cached public content. Follow the [state transitions](../data-model.md).
