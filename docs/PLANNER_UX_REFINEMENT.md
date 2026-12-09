# Degree planner UX refinement

Historical report. The subsequent [academic correctness and performance update](PLANNER_CORRECTNESS_PERFORMANCE.md) supersedes its native-drag and opt-in exemption behavior.

Date: 7 December 2026. Branch: `feature/integrated-degree-planner`. The original implementation was refined in place; no application rewrite, new dataset, dependency, backend, account system, commit, push or deployment was introduced.

## Workspace and interactions

The primary view is now a continuous, horizontally scrollable RTL semester rail with compact cards, readable full course numbers, small faculty borders and compact semester headers. A current-semester marker and jump action remain clear without dominating the page. The progress summary is always visible in a compact disclosure; its existing catalog groups, partial-coverage notices, alternative rules, overlap allocation and expandable course controls remain available. Wishlist, unassigned records, exemptions and completed courses are compact secondary disclosures instead of dashboard panels. Tree-only reset/marking controls no longer appear as planner actions in the footer.

Semester headers label course counts, completed/enrolled/planned credits and a weighted mean only when eligible numeric grades exist. The mean weights completed/failed numeric grade records by their course credits, includes recorded failed attempts and excludes ungraded records and exemptions. It is a local semester statistic, not an official GPA or grade-replacement policy. Empty/ungraded semesters do not show an invented zero average.

Existing course import and catalog selection interfaces are retained. Planner catalog selections now open the same information-first course panel as search, rather than editing a pre-existing academic record or adding immediately. Course panels show name, full ID, faculty, credits, the existing AND/OR/concurrent prerequisite expression, contextual warnings and official Technion links. Course descriptions are unavailable in the current BranchQuest dataset, so none were fabricated; the official link remains available.

The panel offers semester placement, wishlist and exemptions. Semester search actions preselect their originating destination, and a missing semester can be created inline. Selection and adding remain separate actions. An existing completed record is never silently moved or repurposed when the same course is added to another arrangement. Grade, status, quantities and credit allocation remain editable through the existing academic editor. Compact warning icons open detailed explanations and prerequisite-tree actions.

## Dragging and movement

Drag handles are visually recognizable and separate from detail/action buttons. Native desktop dragging uses the course card or list row as its preview. Touch/pen dragging starts only after deliberate handle movement and uses a viewport-contained preview with the course name and full ID. Valid containers, invalid wishlist moves, the current destination and insertion position are distinguished visually. Empty semesters are valid destinations. Horizontal edge scrolling respects RTL scroll coordinates; course-list and page edge scrolling also operate while dragging.

React retains ownership of the DOM and academic model. No academic mutation occurs until a successful drop. Escape, cancelled pointer operations, interrupted drags and invalid targets leave the original record unchanged. Moves preserve grade, completion/exemption state, recognition choices, quantities and credit data. Existing click/keyboard editing and moving remain available; undo continues to retain the last 20 academic mutations in memory.

Two interaction bugs discovered during browser testing were corrected: focus returning from a course panel no longer reopens search over the board, and a shared hash link opened while already on `/planner` now opens its preview. Inline course actions keep keyboard focus inside the dialog. A reset/removal cannot leave a stale semester destination in the next add flow, and a consumed catalog-selection request does not reopen an old panel on a view round trip.

## Chronology and semester alternatives

The stored `year` remains the **starting year of the academic year**, not an exam calendar date. Winter 2026 and spring/summer 2027 belong to academic year 2026–2027. Existing transcript strings such as `2025-2026 winter` retain that representation. Sorting uses the structured year and the sequence winter → spring → summer, never Hebrew text sorting. The representation is consistent with the [Technion undergraduate catalog's semester conventions](https://ugportal.technion.ac.il/wp-content/uploads/2021/11/Catalogue-2021_2_Translation.pdf) and [2026/27 course-registration labels](https://ugportal.technion.ac.il/en/registration/course-registration-appointment-dates/); no particular future offering or exam date is inferred.

Sorting is applied at the shared decoder/reducer boundary, so loading, editing, adding, transcript imports, schedule imports and shared-plan imports all converge on the same order. Manual arbitrary semester reordering is no longer offered. Course ordering within each semester is still supported.

Same-year/same-season semesters become adjacent alternatives numbered 1, 2, 3, etc. A single semester has no option number. One option per period is active. Existing order and explicit active choices are preserved where possible during migration; the current pointer follows the active option of its period. Duplicate actions copy the arrangement and its records into a new inactive comparison without modifying the source.

Only active arrangements feed main academic totals, completed/exemption summaries, tree academic badges and prerequisites for later active semesters. Inactive records remain saved and visible in their columns. Their own column statistics and concurrent-requirement preview can be inspected without inflating the active plan. Selecting another option is explicit and undoable; it does not delete the other records. Shared import protects an existing active semester containing the recipient's confirmed history rather than silently deactivating that history.

## Reset scope

`כלים → איפוס תכנון התואר` opens a dedicated confirmation dialog with two choices and explicit acknowledgement:

| Choice | Removed | Preserved |
| --- | --- | --- |
| Future planning | Planned records in all active/inactive semesters and unassigned planning | Completed/current/failed history, grades on retained records, exemptions, wishlist and semester structure |
| Full planner reset | All academic records, grades, semesters/options, wishlist, exemptions and the pre-migration academic snapshot | Independent tree markings, roots, branches, viewport, faculty/catalog/degree selection and theme |

Full reset persists an empty academic state with migration already handled, so personal tree marks cannot be re-imported as academic review items on refresh. Tree academic badges update immediately. No blanket `localStorage.clear()` is used. In-memory undo can recover an accidental reset before refresh or an external-tab update. Exported backup files remain under the user's control. Storage failures are surfaced; normal supported storage persists the reset.

## Grades, exemptions and migration

Academic storage migrates from schema 1 to schema 2 through the existing academic key. IDs, unknown numeric course references, semesters, statuses, quantities, allocations and preferences are retained; semester metadata is normalized rather than discarded. The original academic version-1 value is archived locally before replacement. Malformed state remains protected by the existing raw-export/recovery behavior. Independent version-7 tree storage and the theme key keep their semantics.

The initial planner did not persist numeric grades. Those old grades cannot be reconstructed from saved IDs and must be entered or re-imported. The same existing local Hebrew/English multipage transcript parser and preview now retain available numeric grades after explicit academic confirmation. Re-import can fill a missing grade; a differing existing grade is kept for manual correction. No names, student identifiers, original PDFs or raw transcript text are saved or sent. Numeric grades stay local, including private academic backups, and are excluded from shared links/files and analytics. The About privacy text, transcript explanation and repository privacy notice have been updated accordingly. Personal-mark-only transcript import retains its original behavior and confirmation wording.

The dedicated exemptions list distinguishes with-credit and zero-credit records. New exemptions do **not** automatically satisfy prerequisites: users explicitly select recognition for that course. Transcript exemptions likewise default to requiring that choice. Existing legacy exemption recognition is preserved on migration and remains editable. Recognition affects only the matching prerequisite leaf; it never waives other AND/OR terms or registration conditions. Duplicate completed/exempt occurrences still use the existing alias/repeat-aware credit accounting, preventing double credit.

## Exactly what is shared

| Included in a shared link/file | Excluded by default |
| --- | --- |
| Academic years, winter/spring/summer type, optional semester names, chronological order | Grades and original transcript data |
| All semester alternatives and which is active | Private completed/failed/exemption statuses and credit/recognition overrides |
| Assigned course IDs, quantities and ordering within each semester | Independent wishlist and exemption-list records, personal tree marks and identifying fields |

All assigned courses, including those in previously completed semesters, are shared **as planned placement records**. This reproduces the arrangement without publishing private academic outcomes. The preview is read-only until the recipient explicitly imports a copy. Existing bounded URL/file infrastructure remains: URLs have a 6,000-character encoded payload bound, larger arrangements use JSON, files are limited to 1MB and models to 64 semesters/3,000 records. Private academic backups remain a separate, clearly labeled export including grades, statuses and independent lists.

Import preserves distinct alternatives and incoming course order rather than collapsing equal-year semesters. Additive import retains existing placements and skips identical records; an explicit replace-future choice adopts the new future ordering while retaining confirmed history and independent wishlist records. Catalog selection never changes silently. The recipient can edit the copy without access to the original plan. Analytics and feedback sanitization continue to strip the complete share fragment.

## Reference, preservation and limits

PlanIt reference remains pinned at `0abad03913e6bb586bbb6383f062be74faa930be`. The live semester and course interfaces and `planDrag.ts` were inspected alongside the previous repository investigation. Its useful preview/edge-scroll/cancellation patterns informed an original React implementation. No SortableJS, Svelte, Firebase, authentication, analytics, branding or external dataset was added. Existing Apache 2.0 license text and attribution remain in the repository/public notice; no upstream NOTICE was present at the reference commit.

The original eight unrelated curriculum/audit/result edits are hash-checked and remain untouched. Homepage/About metadata, canonical URLs, sitemap/robots rules, CSP and preview noindex protections are retained. The application is still React/TypeScript/Vite; the existing tree, personal marks, filters, sports counting, help, feedback and imports remain in place.

Reliable course descriptions, future offerings, exam dates, mutually exclusive/no-additional-credit rules and complete degree targets are still missing from the existing data where previously documented. The UI does not invent them. Complex conditional degree recognition remains conservative. Browser-engine emulation does not replace a physical-device check, and a local semester weighted mean does not establish an official GPA or graduation eligibility. Simultaneous cross-tab edits retain the existing last-writer-wins limitation.

## Verification and preview

There is no configured lint command or ESLint configuration in this repository; no lint run is claimed and no lint dependency was added.

| Verification | Result |
| --- | --- |
| Unit suite, `npm test` | 406 passed, 0 failed |
| Production TypeScript/build/SEO, `BRANCHQUEST_DEPLOYMENT_ENV=production npm run build` | Passed; four public pages, production indexability, canonical/social metadata, sitemap, robots, JSON-LD/CSP and 404 artifacts verified |
| Chromium regression coverage | 286 distinct scenarios have a passing latest result across the full sweep and final reruns; no outstanding failures |
| Final affected planner, catalog and transcript suites | 64 passed in one clean run |
| Isolated saved-filter cold-load test | Passed, including three gated hard refreshes under network/CPU throttling |
| Touch-enabled mobile WebKit | 10 passed |
| Real catalog and course-panel visual checks | Desktop 1440px and mobile 390px, light/dark catalog views; full course ID/search/detail panels inspected; no page overflow, hydration/CSP errors or uncaught page errors observed |
| Existing user edits | All eight unrelated file hashes match their pre-task values |
| Whitespace checks | Passed for task-owned tracked source/test/server/SEO/privacy paths; unrelated pre-existing CRLF files were not reformatted |

The initial 282-case Chromium sweep had two failures. An existing test expected the original personal-mark transcript success wording; that wording was restored and the transcript suite passed. A throttled saved-filter development reload timed out during the wider concurrent run; the isolated frozen-source rerun passed and the timeout did not reproduce. Four subsequently added browser cases also passed. The 286 total therefore describes coverage across runs, **not** a claim that one 286-case invocation completed cleanly.

Browser coverage includes native drag/drop, touch dragging through Chromium's touch protocol, empty targets, RTL edge scrolling, cancellation, non-drag moves, date edits, active alternatives, credits/grades, reset isolation, stale destinations, search/course panels at 320/390/1440px, both themes, prerequisite recognition, existing catalog selection, transcript and CheeseFork imports, refresh/persistence, and private ordered share previews. WebKit emulates a mobile touch browser; no physical phone was used.

Evidence is retained locally in `.cache/refinement/`: `unit.log`, `build.log`, `regression.log`, `final-browser.log`, `cold.log`, `webkit.log`, `verification.json`, `qa.log` and `panel-qa.log`. Representative screenshots: [mobile search](../.cache/refinement/search-390.png), [mobile course panel](../.cache/refinement/course-390.png), [desktop course panel](../.cache/refinement/course-1440.png), [real catalog light](../.cache/refinement/real-1440-light.png) and [real catalog mobile dark](../.cache/refinement/real-390-dark.png). QA academic records were synthetic, using the public catalog; no real student's data was used. These cache artifacts are local evidence, not committed application assets.

The production build retains the existing PDF bundle size advisory above 500 kB; it is not a build failure. No new dependencies were introduced.

The local development preview is `http://localhost:5174/planner`. To run a fresh preview, use `npm run dev` and navigate to `/planner`. Current schema-2 academic data is intentionally protected from older clients; do not clear browser storage or run an older UI against it to work around compatibility. Download a private academic backup before changing versions. Nothing has been committed, pushed, merged or deployed by this refinement task.
