# BranchQuest — Mobile interface cleanup

Implementation report · 10 December 2026

Implemented locally against the existing BranchQuest application. The pass focused on the planner, desired-course interactions, predictable task return and useful graph space. No production deployment or new commit/push was performed.

## Findings and changes

Confirmed pre-existing bugs included the missing launcher drop target, missing wishlist duplicate scope, discarded More/Lists parent paths, premature parent/selection clearing during conflict review, and misleading or invisible mandatory-action results. Moving controls, removing routine banners, relocating averages and graph explanations, and extending the tutorial are design refinements. Import/modal layering and focus recovery were verified as part of implementing consistent task navigation.

### 1. Direct dragging into רצויים

The existing desired-course launcher is now a registered drop destination on mobile and desktop. A compatible drag gives it a dashed highlight; hovering gives it a solid fill. An ordinary move retains the course record, status, quantity and metadata. Completed, enrolled, failed and exempt records remain incompatible; a graded record is not accepted by the desired-course drag target. When the launcher scrolls out of view, a compact drag-only target uses the bottom-navigation space on mobile. It disappears after release or cancellation.

### 2. Duplicate prevention across entry points

The confirmed gap was in the shared mutation check: it grouped semester placements but omitted the wishlist. The same canonical-identity check now covers רצויים for additions, search, drag, destination selection, bulk movement and imports. Historical aliases resolve to the same course. An identical ordinary addition is a quiet no-op. An intentional identical move reuses the desired-course row and clears the source placement in one Undo transaction, retaining the source in recoverable history. Conflicting metadata opens the existing visual review.

### 3. Existing saved duplicates and repeatable courses

On loading a usable course index, genuinely redundant ordinary planned wishlist rows are consolidated once and retained as archived, recoverable records. Grades, conflicting credits, quantities, recognition, group assignment and attempt/source metadata are not indiscriminately merged. Conflicting records remain available for review. Existing backup merging may already prevent an identical incoming row before this guard is needed. Repeatable courses retain their supported registrations and quantities. This investigation used isolated saved-plan fixtures; it did not inspect or change your real browser data.

### 4. Degree and filter selection

On mobile, בחירת תואר ומסננים is in the upper header beside Undo. The large planner context row is gone. The compact degree/duration label and active/partial indicator retain context; the full program and catalog year are in the accessible label and filter panel. Faculty, degree, catalog, year and search scope remain available. Reset-all is available inside the filter panel. Opening and closing it does not change academic records. The desktop toolbar remains in place.

### 5. Routine success notifications

Repeated banners and secondary Undo buttons were removed for routine course additions, edits, moves, removals, bulk actions, semester completion, clearing, reordering and Undo itself. The visible result and list counts communicate success. Upper Undo remains the main control and reflects availability. Mobile browsing sheets have a quiet header Undo action when the workspace header is covered. Errors, storage warnings, rejection reasons, conflict review, destructive confirmations and useful import/recovery summaries remain.

### 6. Academic averages

The permanent planner summary no longer contains the cumulative average in its visible text or accessible label. It retains a compact earned-credit cue. The cumulative average and policy remain in התקדמות אקדמית; the exemption average remains in רשימת פטורים; semester averages remain in their headers. The weighted-average, recognition, repeat-course and academic-history calculation modules were preserved.

### 7. What the mandatory-course action actually does

It reads explicit, identifiable mandatory course requirements from the selected degree/catalog. It does not expand alternative or conditional pools wholesale. It excludes every canonical identity already represented by a non-archived record: completed, planned, enrolled, failed, review, exemptions, unassigned, desired and inactive alternatives. New rows are planned courses in ללא סמסטר. Consequently, “not already recorded” is more accurate than “not yet scheduled.”

### 8. Why the mandatory action appeared to do nothing

Two causes were reproduced: successful additions went into a closed unassigned list, and an empty candidate set used the same “already in planning” message even when no usable degree/catalog requirements existed. No selected degree, inventory-only coverage, unrecognized requirements and all explicit courses already recorded are different situations. Partial catalog coverage also limits the available list.

### 9. Mandatory-action correction

The action is now הוספת קורסי חובה שעדיין אינם ברשומות. A short preview explains the destination, lists the eligible courses and identifies partial coverage. Adding performs one academic transaction and opens ללא סמסטר. No-degree, inventory-only, no identifiable requirements and already-recorded cases receive accurate explanations. Repeating the action adds no duplicate rows. It does not claim the entire degree is complete.

### 10. What “בחירה בין סמסטרים” meant

It enabled selecting course records across several semesters for bulk operations. It did not compare semesters or select an active alternative. That behavior was confirmed in the workspace selection scope and exercised in the browser.

### 11. Selection terminology and location

The action is now בחירת קורסים מכמה סמסטרים in More. Semester and list selection stay contextual to their own surfaces. Bulk move, completion and removal remain available according to academic-status compatibility. Cancelling duplicate review preserves the selection; archived records are excluded from subsequent bulk actions.

### 12. Parent-task navigation

More and Lists remain mounted behind their children. Closing a child by X, Cancel or mobile Back returns to the task that opened it. Direct wishlist access closes straight to the planner. Exemptions → editor returns to exemptions → More. Search, course details, nested inspection, sharing, backup and import reviews retain parent context and drafts. A shared presentation stack handles order, inert background, focus and scroll; the existing mobile history controller handles Back. Stable task order also survives lazy-loading/stylesheet suspension. Tree collection imports return to their retained parent and import action; Escape during a disabled loading action closes only the active dialog. Pending conflict review is a child task, so cancellation does not discard its parent form.

### 13. Independent-project disclaimer

The permanent mobile tree disclosure was removed. The independent-project information remains in About, reached through More or the footer About link. Desktop disclosure and the application’s distinction from official Technion systems remain. The initial mobile workspace uses the same compact footer geometry to avoid a loading-time jump.

### 14. Graph relationship explanation

The long permanent mobile relationship paragraph was replaced by an on-demand מקרא המפה control beside tree actions. It accurately identifies solid purple forward-course edges and dashed green backward exploration. Strong/concurrent requirements and וגם / או alternatives are explained through the full course rule, rather than invented line styles. Faculty colors, personal marks and eligibility based on marks plus recognized completed/exempt records remain explained, including their limitations. Truncation and incomplete-information warnings remain. Search, zoom, pan, fit, expansion, collapse, marking and official course information remain available.

### 15. Visual tutorial

The walkthrough now has 16 steps organized into tree, navigation, planner and sharing/import sections. It retains the existing annotated cards, measured arrows and Previous/Next controls. New local demonstrations cover semesters and + buttons, status/grade entry, direct desired-course movement, destination choice, alternatives versus activation, selection, duplicate review, mandatory courses, sharing scopes, import policies and private backups. Header filters, parent return, graph legend and persistent Undo instructions match the implemented interface. Tutorial interactions do not mutate the real academic store.

### 16. Additional clutter and PlanIt inspiration

The mobile planner uses one compact control row at common phone widths; smaller widths wrap without shrinking course text. Routine feedback, a permanent average, the degree-context row and large graph explanations no longer compete with course content. Feedback remains one header action away. PlanIt’s public guest settings and empty planning board were reviewed for restrained navigation and course-first space allocation. BranchQuest retains its own palette, typography, faculty colors and broader academic capabilities. No PlanIt code, assets, branding or data were incorporated into BranchQuest.

PlanIt reference: [public application](https://tech-planit.vercel.app/app/). The guest planning view is preserved in [this reference screenshot](screenshots/planit-program.png).

## 17. Before-and-after screenshots

Matched fictional academic data at 390 × 844 CSS pixels. Course titles remain 14 px, the header 56 px and bottom navigation 68 px. The first current-semester card starts about 55 px higher; the graph gains about 147 px of height (480 → 627 px). These are layout measurements, not phone-performance claims.

| Workspace | Before | After |
| --- | --- | --- |
| Planner | [Before](screenshots/before-planner.png) | [After](screenshots/after-planner-390-light.png) |
| Prerequisite tree | [Before](screenshots/before-tree.png) | [After](screenshots/after-tree-390-light.png) |

![Planner comparison](screenshots/comparison-planner.png)

![Tree comparison](screenshots/comparison-tree.png)

Additional examples: [direct drop highlight](screenshots/direct-wishlist-drop.png), [mandatory preview](screenshots/mandatory-preview.png), [return to More](screenshots/returned-to-more.png), [planner tutorial](screenshots/tutorial-planner.png), [import tutorial](screenshots/tutorial-imports.png), [automatic import destination](screenshots/automatic-import-destination.png).

Raw evidence: [before/after measurements](before-after-measurements.json) and [layout matrix](layout-matrix.json).

## 18. Verification

| Check | Result |
| --- | --- |
| Unit and data tests | 606 passed; no failures or skips. |
| Chromium browser suite | 146 affected workflows passed together on the final build. The broader 482-test regression set was covered by an earlier full run (473 passed, 9 failed), followed by 9 successful reruns after corrections; that earlier run was not a single clean pass. |
| WebKit browser workflows | 23 workflows passed; 1 Chromium-CDP touch case skipped. Parent-return audits also passed at 390px and 1440px in both engines. |
| Build and metadata | TypeScript, production build, SEO/public metadata and shared-preview artifact checks passed. The existing large PDF chunk warning remains; PDF stays lazy-loaded. |
| Responsive matrix | 32 light/dark workspace views across 8 viewport sizes; no horizontal overflow, page errors or clipped upper-header controls. |
| Drag transaction checks | Actual pointer and Chromium touch gestures tested. Zero academic writes during motion/cancellation; saved state unchanged after cancellation. Successful moves and Undo preserve academic records. |
| Host drag-frame comparison | 35- and 124-record fixtures: median host frame interval 16.7 ms before and after; median per-run p95 about 16.7–16.8 ms. Five warmed canceled drags per fixture/build, run sequentially. No physical-phone FPS claim. |

Browser scenarios include direct and offscreen wishlist drops, cancellation, aliases, repeated additions/imports, bulk conflicts, reverse movement, completed-grade protection, repeat quantities, private backup restoration, Undo, no-degree/partial/inventory catalog cases, nested editors, X/Cancel/Back, retained context, feedback submission, graph interactions and all tutorial steps. Tests use isolated fictional data. Existing full-plan import modes, chronological creation, alternative protections, duplicate review, idempotence and import Undo are included in the existing regression suite.

Performance protections: the drag provider still updates presentation refs during pointer motion; academic changes go through the existing store once at drop/confirmation. Calculations, canonical indexes and board grouping remain memoized. No store or drag architecture was replaced.

A local host comparison used five warmed, canceled touch drags on each 35-record and 124-record fixture, with baseline and final builds run sequentially. Median frame intervals remained 16.7 ms; median per-run p95 intervals stayed around 16.7–16.8 ms. No academic writes occurred during motion or cancellation, and saved state remained identical. These headless host observations do not establish physical-phone frame rates. See [baseline observations](before/drag-frame-performance.json) and [final observations](after/drag-frame-performance.json).

Context evidence: [Chromium drafts and retained context](context-preservation.json), [WebKit drafts and retained context](context-preservation-webkit.json), and [tree import parent return in both engines](tree-import-parents.json).

The pre-existing unrelated curriculum/audit changes were preserved. See [workspace integrity](workspace-integrity.json) for the checked files.

## 19. Remaining limitations

- No physical-phone testing was performed. Chromium touch input was exercised through browser automation; Linux WebKit is not a substitute for an iPhone/iPad Safari check.
- Real device keyboards, safe-area hardware, touch ergonomics and screen-reader announcements still merit a manual phone pass. Automated tests cover reduced/offset visual viewports, focus trapping, RTL, landscape, desktop, light and dark themes.
- Catalog gaps remain explicit. Mandatory additions use the identifiable explicit subset; the application does not infer missing degree requirements or certify eligibility.
- Undo retains its existing session lifetime and history limit. Recoverable archived records and private backups provide the existing longer-lived recovery path.
- PlanIt was inspected as a public guest. Its offline-preparation warning was present, and a populated signed-in plan was not tested. The observations concern its visible navigation and empty-board layout.
