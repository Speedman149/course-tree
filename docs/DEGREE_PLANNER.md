# Integrated degree planner — initial implementation

> The current UX, schema-2 grades, alternatives and sharing behavior are documented in [Planner UX refinement](PLANNER_UX_REFINEMENT.md). This file records the initial implementation and its original verification.

Branch: `feature/integrated-degree-planner`
Base commit: `3750979`
Implementation date: 2026-12-07

## Architecture and integration

BranchQuest is React 19, TypeScript and Vite, rather than the Next.js architecture assumed in the request. The tree and homepage remain intact. `/planner` is a native lazy React view in the same application. There is no iframe, new backend, authentication requirement, course database, dependency or framework upgrade.

`App` owns the existing dataset, normalized index, selected catalog, faculty browsing filters, personal marks, graph state and the new academic store. Changing views keeps those values alive. Academic changes do not enter the graph topology or layout memo dependencies. Planner accounting, UI, transfers and styles are loaded separately; PDF processing retains the existing lazy import boundary.

The shared navigation uses normal links with same-origin SPA navigation and supports direct requests, refresh, back/forward and new tabs. `/planner` has matching prerendered loading markup, a canonical, metadata, sitemap entry and exact deployment rewrites. Existing homepage/About metadata, WebSite JSON-LD, CSP hashes, robots rules, noindex host protection and domain handling are unchanged.

## PlanIt investigation

Reference: https://github.com/selfint/degree-planner/tree/0abad03913e6bb586bbb6383f062be74faa930be

Pinned upstream commit: `0abad03913e6bb586bbb6383f062be74faa930be`. The actual LICENSE is Apache 2.0; no NOTICE file was found. The running guest settings, desktop semester board and narrow mobile interface were inspected. The reference clone and research screenshots remain in ignored `.cache/references/degree-planner` and `.cache/planner`.

Actual source reviewed includes `Semester.svelte`, `CourseElement.svelte`, `Catalog.svelte`, `CatalogCourseRow.svelte`, `ProgressBar.svelte`, `requirements.ts`, `schedule.ts`, `planDrag.ts` and its tests, `stores.svelte.ts`, `planCompatibility.ts`, `transcriptParser.ts`, `courseExams.ts`, plan/settings/preview routes, public data validation and relevant prerequisite/requirement tests.

At this commit, `getDegreeRequirementCourses` flattens nested course lists into paths. `Catalog.svelte` computes current/planned counts and points by list membership. Previous semester position is used as completion. Requirement fields such as count/points/overflow exist in the data schema, but the inspected catalog UI does not implement a general allocation solver for overlapping degree pools. BranchQuest therefore does not assume that copying this display would safely establish degree fulfillment. It uses explicit academic statuses, recursive conservative checks and one credit allocation per course. `loadCatalog` returns `recommended: undefined` at the pinned commit.

| Capability | Existing BranchQuest | PlanIt reference | Integrated result |
| --- | --- | --- | --- |
| Courses and search | Canonical IDs, aliases, faculty colors, search | Separate public datasets/search | Existing BranchQuest data/search reused |
| Prerequisites | AND/OR/concurrent tree AST and personal highlighting | Semester warnings, exclusives and seasons | Same AST with dated semesters and confirmed/projected/missing/unknown results |
| Degree selection | Existing catalogs, degree variants and faculty filters | Guest settings/catalog | One shared selection; browsing never clears history |
| Planning | Tree exploration and personal marks | Semester rail and wishlist | Flexible dated semester board, wishlist and unassigned records |
| Movement | Existing graph controls | SortableJS drag and fallback behavior | Native browser drag plus keyboard/touch edit, move and reorder controls; undo |
| Academic history | Personal marks only | Position-based completion/exemptions | Explicit completed, enrolled, planned, review, failed and two exemption states |
| Degree progress | Lists, conditions, repeat credit rules | Current/planned list metrics | Confirmed/enrolled/planned totals, expandable pools, explicit overlap allocation and recursive checks |
| Imports | Local transcript parser and Cheesefork preview | Transcript parser/import and plan previews | Existing import UI/parsers extended with academic mode and semester destination |
| Sharing | No degree-plan transfer | Plan previews/imports | Bounded self-contained future-only link, share file and private academic backup; recipient preview |
| Recommendations/exams | No verified dated fields | Recommended field unavailable; exams from its own data | Honest absence states; no imported dataset or fabricated schedules |

This is original React/TypeScript code informed by the reference, rather than copied upstream source. No PlanIt assets, branding, data, Firebase, credentials, auth, analytics or deployment configuration were copied. Full reference license text is included in `docs/licenses/PlanIt-Apache-2.0.txt` and the public third-party notice; About links to that notice. The software license is not treated as permission to redistribute external datasets.

## Academic semantics and storage

Existing red marks remain personal marks. They are never automatically promoted to completion. The first migration creates unassigned `review` records from the existing wrapped progress format, retaining unknown numeric IDs and repeat quantities. The migration is idempotent. Actual degree progress and semester validation use explicit academic statuses only.

Academic state is stored under version 1 `course-tree.academic`. Existing version 7 `course-tree.progress` and `branchquest.theme` retain their semantics. Before the existing tree restoration runs, a best-effort original progress snapshot is retained under `course-tree.pre-planner.progress`; it is never cleared by this feature. Unknown academic IDs survive reload, export and import without fabricated course details.

All academic mutations validate through the same bounded decoder as imports. State supports up to 64 semesters and 3,000 academic entries, with a 1MB import cap. Malformed academic storage is left untouched, editing is blocked, and the user can download its raw contents before explicitly starting over. Storage quota/unavailability preserves in-memory edits and displays a backup warning. Cross-tab updates use storage events; simultaneous edits remain last-writer-wins, as with local browser storage generally. Undo keeps the last 20 academic mutations in memory and resets after reload or an external tab update.

The academic store never silently clears saved graph expansions, starting courses, personal marks, filters or theme. Changing a degree recalculates progress without deleting plan/history. Clearing or replacing the future plan removes only explicitly `planned` records outside the independent wishlist. Removing a history record requires confirmation; other attempts and tree state remain intact.

## Correctness boundaries

* Strong prerequisites need an earlier academic date; concurrent leaves permit the same date. Reordering columns cannot manufacture eligibility. Completed unassigned work and explicit exemptions can satisfy requirements; failed/review/wishlist records cannot. Earlier planned or enrolled courses produce projected eligibility, never confirmed completion.
* A non-repeatable course and its aliases receive credits once across attempts. Existing repeatable-course rules bound sports quantities; failed attempts remain visible without credit. Zero-credit exemptions satisfy course identity with zero credits. Distinct-course requirements count distinct IDs rather than assuming every repeated attempt satisfies another named-course requirement.
* Explicit mandatory courses use the existing conservative mandatory-course extractor. Choices, conditions and substitutions are not expanded wholesale. Credits in overlapping elective pools are withheld until the user chooses one eligible pool in the course editor. Automatic overflow between pools is deliberately not inferred. Conditional/approval rules remain incomplete; there is no graduation certification or invented total-degree credit target.
* Degree groups show only available course/count/credit requirements. Recursive all/any/choose rules preserve alternatives; overlapping alternatives, conditions and substitutions require review. Group maxima and explicit required courses constrain rule completion. Catalog coverage notices remain visible.
* Historical source terms do not establish future offering, exclusivity, no-additional-credit restrictions, medians or exam dates. The current data cannot validate those features. Recommended semester assignments and exam spacing are unavailable until reliable term-specific data is added. Explicit mandatory courses can be added without a semester after previewing their count.
* Desktop browsers support native drag. Mobile and keyboard users have complete non-drag move/reorder controls. This release does not add a separate touch-drag library.

## Imports, sharing and privacy

The existing local Hebrew/English multipage PDF parser remains the sole transcript parser. Its preview now offers an explicit academic mode, initially selected in the planner and optional in the tree. It retains reliable semesters, completion states, credits, zero-credit exemptions and failed attempts. Uncertain rows can be reclassified before confirmation or edited afterwards. Ambiguous table cells remain review items until corrected. Identical academic rows are merged idempotently; existing manual history is not overwritten. Indistinguishable attempts with identical course/status/semester/credits merge because grades are intentionally not retained.

PDFs, names, student identifiers, grades and raw transcript text are not saved or sent. Only confirmed academic course IDs, status, semester, quantity and credits persist. Existing tree-only marked import remains available. Cheesefork reuses its current one-time request and preview; its additional destination chooses a semester without classifying the schedule as completed. Rejected imports stay in preview and cannot announce success.

Default friend sharing includes only scheduled `planned` records and semester/program context. It omits completions, enrolled courses, failures, exemptions, wishlists, personal marks, credit overrides, grades and identifiers. URL payloads are bounded to 6,000 encoded characters; larger plans use a file. Links are self-contained copies without permission to edit the original plan. They are encoded, not encrypted.

Private academic JSON backups include academic history but no grades/PII or tree/theme settings. Import always previews first. A recipient may add future courses or explicitly replace only their `planned` records while retaining completions, exemptions, failed attempts, current studies and tree marks. Program selection never changes silently. Analytics and feedback URLs strip the entire share fragment; no plan data is attached to analytics or automatic feedback.

## Verification

The required mobile navigation adds a compact 39px row to the former 65px header. Collapsed course search still reserves no row. At 641px the header uses a compact single row with a usable search field and no clipped controls. Regression assertions explicitly budget this requested navigation while preserving graph/footer bounds and checking zero horizontal overflow.

The full browser sweep identified responsive header geometry and a pre-existing About hydration mismatch where the theme toggle disappeared. The responsive shell was corrected and the live About header now retains the same toggle as the initial HTML. All affected suites were rerun.

Final recorded results are listed in the completion note below. Tests cover academic decoder limits, migration, aliases, AND/OR/concurrent rules, projected eligibility, failed attempts, sports repeats, zero-credit exemptions, pool allocation, nested rules, privacy, sharing limits, merge idempotence, direct routes, mobile layout, drag, keyboard/touch alternatives, undo, refresh, cross-tab updates, storage failures, local PDF previews, shared-plan previews, tree synchronization and official source links.

Manual browser inspection uses real CS catalog data in 1440px and 390px light/dark layouts. No horizontal overflow, hydration or CSP errors were observed. Narrow 320px is also covered with deterministic fixtures. Screenshots and logs are ignored QA artifacts under `.cache/planner` and `.playwright` rather than student data committed to the repository.

The eight pre-existing modified curriculum/audit/result files were SHA-256 checked against the pre-task manifest and remain unchanged by this work. Package and lock files are unchanged.

## Preview and release

Run `npm install` only if dependencies are not already installed, then `npm run dev` and open `/planner` on the local server. Use the main navigation to return to the existing tree. Academic data stays in that browser/origin. To verify production locally, run `npm run build`, then `PORT=4173 node --import tsx tests/serve-production.mjs`; this fixture disables real outgoing feedback mail. Vercel preview builds retain noindex protections. For a hosted preview, review and push this development branch through the normal repository workflow; no deployment has been created automatically.

Before release, use a preview on a real phone, verify a private transcript locally and download a personal academic backup. The fixture's synthetic PDF tests do not assert that every official transcript layout is parseable. No Google ranking outcome or degree eligibility is guaranteed.

No commit, push, merge or deployment is performed by this task. Production has not been changed. Reverting the planner code to the base application leaves the separate academic key and original progress backup available; existing tree storage and theme remain usable. Do not delete browser storage to roll back the UI. For a later release rollback, restore the previously deployed application version through the normal hosting/Git workflow and retain academic exports.

## Final recorded verification

* `npm test`: **387 passed, 0 failed** (349 baseline tests plus 38 academic/planner tests).
* Production TypeScript/Vite build and SEO artifact checks: **passed** for all four routes, including production indexability, preview host noindex, canonical/social metadata, sitemap, robots, JSON-LD/CSP and 404 behavior. The existing large PDF chunk advisory remains; no dependency was added or upgraded. An earlier development/preview build also passed its noindex checks.
* Chromium: **261 unique scenarios verified across the full sweep and corrected focused reruns**. The full sweep surfaced responsive layout/old fixture assumptions, a development reload affected during live style work, and the About theme-control hydration mismatch. Each affected scenario was rerun after correction. The final planner-only run is **18/18**, and the final mobile/tablet search/tools run is **26/26**. The 76-case affected-suite run has 73 passes plus three layout assertions subsequently superseded by the clean 26-case rerun; it is not reported as a single clean all-suite invocation.
* Cold refresh: development and production, desktop and mobile, saved filters and no saved filters, with script/data gates and network/CPU throttling, passed the affected-suite rerun. Theme, original light palette, tutorial contrast and storage-unavailable tests also passed.
* Touch-enabled WebKit: **3/3 passed**, covering 390px light/dark academic editing and synchronization plus official source links opening in a new tab. This is browser-engine emulation, not a physical iPhone certification.
* Actual private-backup download, CSP compatibility and previewed restoration: passed with synthetic academic records; wishlist and completed history remain intact.
* Real catalog inspection: 1440px/390px × light/dark; no horizontal overflow, hydration or CSP errors. Numeric year ranges and progress fractions use LTR isolation inside Hebrew text.
* All eight original modified files match their pre-task SHA-256 values. `git diff --check` passes for this task's source/test/config changes. The user's untouched pre-existing curriculum files retain their original CRLF/whitespace differences.

Detailed test logs, latest-result aggregation and screenshots remain at `.cache/planner/` and `.playwright/`. Selected real-data screenshots: [desktop light](../.cache/planner/real-1440-light.png), [desktop dark](../.cache/planner/real-1440-dark.png), [mobile light](../.cache/planner/real-390-light.png), [mobile dark](../.cache/planner/real-390-dark.png).
