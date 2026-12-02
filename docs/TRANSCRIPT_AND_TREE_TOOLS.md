# Transcript import and tree tools — implementation and verification

Verified locally on 2026-12-02. No deployment or commit was performed.

## Implemented behavior

- **ייבוא גיליון ציונים** appears beside Cheesefork with equal import-button styling. The responsive RTL modal supports local PDF selection/drop, processing progress, a scrollable preview, selection controls, warnings and explicit confirmation. Its only destination is the marked list. Cancelling leaves application progress intact.
- **פחות שכבה** appears beside **עוד שכבה**, including inside mobile tools. It changes forward expansion state while keeping explicit additions, markings, backward exploration, filters and preferences.
- **הוסף קורסי חובה לעץ** is available in the selected catalog interface. Its confirmation previews the curriculum, identified/existing/new counts, coverage warning, filter warning and course list. Additions are ordinary removable tree anchors; no courses are marked.

## Supplied examples

The real files stayed outside tracked repository files. Permanent fixtures are synthetic. Both originals were read locally with PDF.js, compared field by field and verified through the production browser interface in Chromium and WebKit without screenshots or traces containing their contents.

| Result | Hebrew example | English example |
| --- | ---: | ---: |
| Pages examined | 2 | 2 |
| Course records | 21 | 21 |
| Numerical passes | 8 | 8 |
| Credit-bearing exemptions | 7 | 7 |
| Default-selected records | 15 | 15 |
| Failed records | 2 | 2 |
| Zero-credit exemptions | 4 | 4 |
| Default-selected transcript credits | 54.5 | 54.5 |
| Records on confirmation/signature page | 0 | 0 |
| Records matched to existing database | 19 | 19 |
| Matched default-selected records | 15 | 15 |

Normalized source IDs, numerical grades, credits, semesters and completion classifications were equivalent between the two files. The two unmatched records were excluded zero-credit exemptions. No course-name matching or new database records were used.

## Parsing and academic statuses

The importer lazy-loads bundled PDF.js 6.5.438 and its same-origin worker after file selection. It extracts text items from every page and reconstructs tables using Hebrew/English column labels and page-relative coordinates, rather than PDF extraction order or fixed example coordinates. Multiline names are attached within course-row boundaries. Exact duplicate text artifacts and duplicate academic records are deduplicated. Continuation pages reuse the last recognized columns. A split row is completed only when there is one aligned credit/grade/semester continuation; otherwise it requires review. Empty text pages, extraction failures, table headers without records and partially parsed rows generate warnings.

A reliably identified document passing threshold is used; the undergraduate-format fallback is 55. Exactly 55 passes. Numerical grades below the threshold fail. Valid graded exemptions, explicit credit-bearing exemptions, P+ and explicit binary pass statuses are recognized. P-, zero-credit exemptions, unknown statuses, incomplete/pending/withdrawal text and contradictory records are not automatically selected. Choosing failed or uncertain courses requires acknowledging the prerequisite-highlighting warning.

The existing marked list stores course IDs and quantities and calculates credits from catalog records. It cannot represent zero-credit exemptions separately, so these are displayed but disabled. Preview totals explicitly distinguish transcript credits for completed occurrences from catalog credits for selected courses, with missing-credit information. No individual grades or credit overrides are persisted.

Ordinary courses are added once. A failed attempt does not erase a successful one. Repeatable courses use the existing whitelist and bounded quantity rules: documented successful occurrences in distinct semesters reconcile to `max(existing quantity, transcript quantity)`, never a repeated increment. Same-term conflicting occurrences or differing successful credit values require manual review. Existing larger quantities are retained.

The grade vocabulary was checked against [Technion undergraduate regulations](https://ugportal.technion.ac.il/wp-content/uploads/2021/11/Catalogue-2021_2_Translation.pdf), which document numeric and binary grades and P+/P- exemptions. Extraction follows the [PDF.js API](https://mozilla.github.io/pdf.js/api/).

## Privacy and resource handling

PDF bytes enter PDF.js from `File.arrayBuffer()` in the browser. The feature has no upload endpoint, AI/OCR call, analytics event or external document request. It never uses PDF scripting/viewer, annotations, links, attachments or rendering APIs. Parsing uses a dedicated worker, strict extraction errors and disabled font-face/system-font loading. Errors exposed to users are fixed messages, not library errors or document contents.

Only approved canonical course IDs and repeat quantities enter the existing local-progress model. PDF bytes, text, names, IDs, grades, GPA and the original filename are not persisted. Temporary preview state disappears on close/confirmation. Parsing pages are discarded and the PDF loading task/worker is destroyed in `finally`; closing aborts pending parsing. There are no document object URLs. The About privacy policy describes this behavior.

Bounds: 20 MiB per file, 200 pages, 200,000 text items and a 60-second processing timeout. Scans without usable text, corrupt/unsupported documents and password-protected/encrypted documents produce Hebrew errors. There is no three-page limit.

Browser request monitoring for synthetic and both real PDFs observed only same-origin GETs for lazy code/worker assets during import, with no transcript upload or outbound document request. Tests also checked storage for transcript-only strings. PDF/worker requests were absent before file selection.

## Graph algorithms and catalog scope

Each global expansion stores a bounded delta of changed forward sources and their previous automatic/manual provenance in existing progress. Reduction reverses the newest delta against the current state. Manual forward edits take ownership; explicitly opening deeper forward/backward exploration protects its current visible route. Hidden connections and unrelated manual selections remain current. Shared-node reachability is still derived by the existing graph builder.

Without global history, reduction closes the deepest structurally reachable forward expansion sources, measured by traversal from explicit anchors. It never uses visual coordinates and never removes explicit anchors or owned connecting paths. The button is disabled when there is neither history nor a collapsible frontier. Refresh retains deltas and the resulting graph state through the existing schema-7 progress validation.

Mandatory-course extraction uses the selected catalog's explicit mandatory IDs, unconditional mandatory groups and unconditional `all`/course requirements. It excludes alternatives, choose-N/credit pools, conditional branches and substitutions, with alias-aware exclusions. An explicitly unconditional course requirement can still require a course that also appears elsewhere in an optional pool. There is no name-based classification, hardcoded degree list or automatic combination of unrelated programs. Inventory-only catalogs offer no action; partial coverage is disclosed.

Bulk addition uses the existing `addCourses` reducer action with a compact mode: one state update, no per-course graph reconstruction, no automatic long-path search and no external dependency expansion. Direct relationships among included anchors are recorded once and displayed through existing filters/layout. Existing hidden connections and branch state remain intact. Repeated additions are a true no-op. A 150-course synthetic curriculum test checks the bounded operation.

## Verification

- Final full unit suite: **347 passed, 0 failed** (`npm test`).
- Final TypeScript/production build/SEO validation: passed (`npm run build`).
- Broad Chromium regression run: 104 of 107 initially passed. It exposed a 641px toolbar-wrap regression, which was fixed. Two later cases were disrupted by overlapping local QA artifact/build operations; all affected cases passed isolated final verification.
- Final isolated Chromium verification: **17 passed**, covering all 10 initial new workflows, partial/manual branches, filters and the repaired 641px layout.
- Final WebKit verification: **10 passed**, covering the same new workflows, desktop/mobile widths and both themes.
- Additional final large-curriculum browser case: **1 passed in Chromium and 1 passed in WebKit**, adding 120 mandatory courses, rendering 121 canonical nodes including the existing anchor, preserving markings/expansions and excluding an unrelated successor.
- Both real PDFs passed independent Chromium and WebKit previews: 21 records, 15 selected, 54.5 credits, no outbound transcript requests or runtime errors.
- Relevant existing browser coverage passed for Cheesefork, equal additions/search, hidden/shared branches, filters, persistence/cross-tab behavior, repeatable sports and mobile tools. Across the broad run and final reruns, all 109 distinct selected Chromium scenarios passed.
- Multipage tests cover 1/2/3/7/25 pages with reconstructed text items, actual generated PDFs with 1/2/3/7 course pages plus a signature page, unrepeated/repeated headers, split rows and multiline names. Browser tests also reject 201-page and oversized PDFs, corrupt PDFs and PDFs without text.
- `git diff --check` passed. The repository has no configured lint script.

Earlier duplicate-artifact and progress-provenance test failures were fixed before the final unit run. The production build emits a size warning for the lazy PDF.js chunk (about 509 kB, 156 kB gzip); network tests confirm it is excluded from initial loading.

## Limits and assumptions

- Browser compatibility was tested in Chromium and Playwright WebKit on Linux, including 320px layouts. Physical iOS Safari hardware was not available.
- Password/encrypted handling is implemented through the PDF.js password/error path, but a genuine password-protected fixture was not used in this verification.
- The parser targets official machine-readable Hebrew/English Technion tables, not arbitrary transcript templates or OCR. Unrecognizable layouts and ambiguous page-boundary continuations may need manual review.
- Identical repeated sports records without distinct semesters cannot prove multiple legitimate occurrences; conflicting same-term occurrences require review. The existing repeat limit remains eight.
- Catalog accuracy remains limited by the structured data's coverage. Conditional/alternative requirements are deliberately conservative and never become inferred mandatory courses.
- Markings and prerequisite highlighting remain personal planning aids, consistent with the existing application; the importer does not certify academic eligibility.

## Changed files

- Integration: `src/App.tsx`, `src/components/CourseCollections.tsx`, `src/components/SiteFooter.tsx`, `src/components/MobileToolsDrawer.tsx`, `src/components/FilterPanel.tsx`.
- New UI: `src/components/ImportDialog.tsx`, `src/components/TranscriptImport.tsx`, `src/components/MandatoryImport.tsx`.
- Parsing and matching: `src/lib/transcript.ts`, `src/lib/transcript-pdf.ts`.
- Graph/catalog/persistence: `src/lib/exploration.ts`, `src/lib/mandatory-courses.ts`, `src/lib/progress.ts`.
- Styling/privacy: `src/components/cheesefork-import.css`, `src/styles.css`, `src/components/PublicContent.tsx`.
- Dependency/build: `package.json`, `package-lock.json`, `vite.config.ts`.
- Verification: `tests/transcript.test.ts`, `tests/layers-mandatory.test.ts`, `tests/transcript.spec.ts`, `tests/fixtures/transcript.ts`, `tests/serve-production.mjs` (module-worker MIME type).
- Documentation: this report and `README.md`.
