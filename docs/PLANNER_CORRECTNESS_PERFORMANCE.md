# Planner correctness, drag reliability and performance

7 December 2026. Branch: `feature/integrated-degree-planner`. This refines the existing React/TypeScript/Vite implementation. No production deployment, commit, push, account system, backend, dataset replacement or redesign was performed.

## Drag and drop: reproduced cause and fix

A real mouse sequence on the pre-task production build reproduced `dragstart → pointercancel → dragover → dragend`, with no committed drop in Chromium. The handle mixed native HTML dragging and a touch pointer controller. Its `onPointerCancel` called the shared stop routine when the browser handed control to the native drag operation, clearing the active course before drop. The equivalent WebKit sequence behaved differently. Plain card surfaces also had no desktop drag activation. These failures were observable with the actual real-catalog board, beyond the previous small/synthetic drag coverage.

The replacement uses **`@dnd-kit/react` 0.5.3**, its current React integration supporting React 18/19, with a pointer sensor and the existing accessible non-drag editor. SortableJS was considered and PlanIt's pinned `planDrag.ts` was reviewed again. dnd-kit fits React-owned DOM and offers input/cancellation/accessibility infrastructure without optimistic DOM moves that must later be reversed. References: [current React integration](https://dndkit.com/react/quickstart/), [sensor configuration](https://dndkit.com/react/guides/sensors/), [PlanIt source](https://github.com/selfint/degree-planner). The existing PlanIt reference attribution remains; installed dependency license texts are preserved in `public/THIRD_PARTY_NOTICES.txt` and `docs/licenses/planner-drag-license-*.txt`.

Desktop users can drag from a handle or a noninteractive card surface; buttons retain their click behavior. Touch dragging uses the handle with an 8-pixel threshold and `touch-action: none`, allowing ordinary scrolling elsewhere. The handle owns accessibility attributes. Enter and Space retain the existing non-drag editor and semester selector. Drag activation is pointer-specific, avoiding a conflicting extra keyboard mode or misleading default keyboard-drag instructions.

The academic reducer remains the only source of truth. Pointer movement updates refs and a contained overlay, target classes and insertion markers, never saved academic state. Raw viewport pointer coordinates and the actual release event avoid stale sensor coordinates during fast WebKit/touch sequences. Elapsed-time RTL rail/list/page edge scrolling continues when the pointer is stationary, with bounded compensation for slow frames. The former two-frame speed cap was too restrictive in headless WebKit; a 100 ms bound keeps forward progress without an unbounded jump after a stall. React keeps course order unchanged until the drop; there are no sortable DOM relocations to fight reconciliation.

Valid drops commit one move preserving ID, status, grade, quantity, credit overrides and allocation. Wishlist/exemption destinations retain existing status restrictions. Empty terms, same-term ordering and alternatives are supported. Escape, invalid targets, blur, cancellation and unmount leave the model intact. A plan changed during a drag is detected before commit. Undo and click/keyboard editing remain available.

## Academic correctness

Three concepts are now independent: **named-course fulfillment**, **prerequisite evidence**, and **awarded credits**. `fulfillsCourse` in `src/lib/academic.ts` is the shared definition for completed and named exempt records; compatibility helpers use that definition. A zero-credit exemption fulfills the course and its matching prerequisite without inventing credit points. A credited exemption uses the saved award or known course credit. Failed/review/wishlist records do not establish academic fulfillment. A general degree waiver is not converted into an exemption from an arbitrary named course.

The previous implementation automatically wrote `waivesPrerequisites: false` on new manual/transcript exemptions. It then required opt-in for those records to satisfy prerequisites, unlike legacy records. That was application behavior, not a catalog rule. This obsolete flag remains readable as legacy backup metadata but no longer vetoes a named-course exemption. Existing saved exemptions therefore work immediately without reimport, storage clearing or a destructive migration. Unverified cases should remain review records instead of confirmed exemption records. Actual awarded-credit values remain unchanged.

A transcript's exemption semester records administrative placement of prior-learning recognition; it no longer makes the exempt course behave as a planned class that must first be taken. Confirmed exemptions can satisfy the matching prerequisite even without a semester, grade or points. Actual completed courses retain semester ordering when dated. Concurrent, AND/OR and projected requirements still use the existing AST. Inactive semester alternatives cannot provide evidence to the active plan; the existing comparison context remains supported.

The supplied documents were inspected locally. Regression fixtures are synthetic and contain no student identifiers or original transcript content. The parser/import tests exercise named exemptions separately from the downstream recognition and catalog calculations. The parser additionally recognizes explicit plain `Exemption`/`פטור` tokens when credits are known, and explicit graded exemptions independently of the normal course passing threshold. Unknown/missing award information remains reviewable. The preview and confirmation flow is retained.

The tree uses the same canonical fulfilled-course set alongside existing independent personal markings; no academic import recolors personal marks. Semester warnings, details, badges, degree calculations and active alternatives share that evidence. Changing/removing an exemption creates a new evaluator snapshot, so stale cached evidence cannot survive the edit.

### Specific course checks

- **01240120, יסודות הכימיה**, including historical alias **124120**, is in `cs-science` and `cs-list-b` in the existing CS three-year 2025–2026 catalog. **01250001, כימיה כללית**, is also covered by the real-data regression. Membership and aliases were verified against the checked-in dataset rather than hardcoded into the engine.
- **01250801, כימיה אורגנית**, has the source OR expression **01250001 / 01240120 / 01240114 / 01250011**. A recognized exemption from a matching alternative satisfies that prerequisite, including a zero-credit exemption. It does not waive unrelated AND terms.
- **02340124, מבוא לתכנות מערכות**, requires **02340114 OR 02340117**. The **02340114 / 234114** exemption is recognized. Chemistry alone cannot satisfy it. The separate math course **01040824** has its own **01040814 OR 02340114** expression; names were not used to conflate courses.

These results express the existing source AST, not a guarantee of registration eligibility or an assertion about every degree edition.

### Catalog groups and credit allocation

Conditional elective groups were previously filtered out before allocation and then skipped again when summing. This hid legitimate scientific-list evidence. Canonical membership is now indexed once per immutable catalog/dataset, including historical numbers and existing automatic source rules. Named exemptions are visible in their applicable groups with their recorded status, including **פטור ללא ניקוד**.

A unique applicable group is allocated automatically. When several groups apply, every applicable group shows the evidence and an explicit pending-allocation notice; the editor offers those groups, including conditional ones. Points contribute to only the chosen group. Recognition is also visible where a mandatory course belongs to another list; that list shows “assigned to another group” rather than incorrectly asking for allocation again. Pending allocation does not erase named-course fulfillment or remove credits from the overall deduplicated academic total.

Group membership/allocated points do **not** resolve additional catalog conditions. For example, the CS science list still requires at least eight points and an applicable chain; its conditional recognition remains unknown pending authoritative review. A zero-credit exemption does not satisfy an eight-credit minimum. Nested all/any/choose rules, overlap conservatism, repeat caps, mandatory-course counts and incomplete-coverage warnings remain. Confirmed duplicate attempts are prioritized by awarded credits, so an earlier zero-credit exemption cannot hide earned points from a completed/credited occurrence of the same canonical course.

## Performance investigation and implementation

The baseline is the actual **pre-task local working implementation**, frozen with its production assets and source manifest in `.cache/reliability/`. It includes the previous uncommitted planner work; it is not claimed to be a separate deployed commit. `HEAD` was `3750979`. Baseline and optimized runs use the same real dataset, CS catalog, 124 synthetic academic records across 14 terms, completions, exemptions, future planning and a 32-node expanded real prerequisite graph. A separate 18-term/121-record stress case tests sustained desktop and touch dragging. The import workflow expands 124 records to 214 with a synthetic 90-page/90-record official-format PDF; no student's transcript was used for timing.

Measurements use Chromium, desktop 1440px and mobile 390px viewports, normal and 4× CPU throttling, the Performance API, long-task observation, V8 CPU profiles, root commit observation and post-GC heap samples. Both production and development builds are measured. The isolated baseline development server has its own Vite dependency cache; failed setup/probe attempts were corrected and excluded. Timing runs use loopback servers; separate gated cold-load regressions cover network-throttled loading. Scores are local observations, not hardware-independent promises. Development timings describe the main optimization checkpoint; subsequent keyboard-preservation and allocation-display fixes were verified separately. Production/browser computation timings were refreshed against the exact final source.

The main bottlenecks were repeated full-dataset alias scans inside nested record/prerequisite loops; rebuilding per-course evidence while rendering every card; rerendering that workspace for local warning/drag presentation; and mounting large closed secondary lists. Changes:

1. An immutable course-index alias lookup preserves exact-ID precedence and ambiguity checks while resolving subsequent aliases in constant time. Different dataset/index identities have independent weakly held lookups.
2. A snapshot evaluator indexes records by canonical course and semester once, caches individual AST results, and is recreated for academic/index changes. Search, cards and comparison terms use that evidence instead of rescanning all records for each leaf.
3. Canonical catalog membership/roles are prepared per catalog/index. The degree engine still responds to actual academic/catalog changes, not tooltip or pointer movement.
4. A memoized semester workspace has stable local-action boundaries. Warning/details UI no longer runs the whole card loop. Closed secondary list contents mount on demand. Existing group expansion limits remain.
5. Temporary drag state is isolated in the sensor controller. Pointer frames never recalculate degree totals or serialize storage. Unchanged moves do not create an undo entry or write saved state; meaningful edits remain synchronously durable.
6. The new drag dependency stays in a separate lazy chunk. The shared vendor chunk remains **465.78 kB / 151.42 kB gzip**, matching the baseline; the planner-only drag chunk is about **102 kB / 34.5 kB gzip**. The tree entry does not fetch it. Existing dependency versions were not upgraded.

No worker, new global state architecture, speculative memoization pass, debounced academic persistence or simultaneous background rendering of both views was introduced. Graph topology/layout memoization and the existing shared dataset/index lifecycle were retained. The existing tree persistence already coalesces viewport/filter writes and flushes on page hide; it was preserved.

### Production measurements

The warning/group values below measure the DOM action through two animation frames, with warning data actually rendered. Navigation includes automation click/visible-view completion. Warnings use five repeated samples; warm navigation uses three round trips. Cold values are one fresh-context observation per environment, so differences are descriptive rather than statistical conclusions.

| Environment | Warning before / after | Open group before / after | Tree → planner before / after | Planner → tree before / after | Cold planner before / after |
| --- | --- | --- | --- | --- | --- |
| desktop | 58.8 / 14.6 ms | 57.5 / 29.9 ms | 247 / 162 ms | 200 / 167 ms | 1130 / 1075 ms |
| desktop-throttled | 280.8 / 36.2 ms | 239.5 / 31.2 ms | 849 / 544 ms | 465 / 417 ms | 3379 / 2222 ms |
| mobile-throttled | 244.4 / 37.6 ms | 251 / 29.1 ms | 829 / 543 ms | 527 / 434 ms | 2663 / 2216 ms |

### Development measurements

Development mode includes React development/StrictMode overhead and is reported separately.

| Environment | Warning before / after | Open group before / after | Tree → planner before / after | Planner → tree before / after | Cold planner before / after |
| --- | --- | --- | --- | --- | --- |
| desktop | 124.3 / 58.7 ms | 416.5 / 35.1 ms | 745 / 378 ms | 301 / 500 ms | 2723 / 2422 ms |
| desktop-throttled | 1674.9 / 158.8 ms | 1525.6 / 107.5 ms | 3862 / 2828 ms | 2266 / 2300 ms | 4912 / 4590 ms |
| mobile-throttled | 1729.2 / 170.6 ms | 1701.3 / 119 ms | 3702 / 2693 ms | 2412 / 2316 ms | 4699 / 4647 ms |

### Academic computation samples

These are local Node execution medians, not end-to-end browser latency. The optimized card/search samples include construction of the shared evaluator and all requested results. There are five samples for most operations; the full-dataset eligible search has two. A sub-millisecond change in semester-summary timing is treated as noise, not a claimed improvement.

| Computation | Before median | After median |
| --- | --- | --- |
| degree-progress | 8.98 ms | 2.06 ms |
| all-card-eligibility | 69.48 ms | 1.78 ms |
| all-semester-summaries | 0.75 ms | 0.45 ms |
| eligible-search-all-courses | 625.36 ms | 20.17 ms |
| alias-lookups | 42.09 ms | 0.01 ms |

### Additional complete UI workflows

These include browser automation, validation, persistence and two animation frames. Search/details have three samples; the other rows are individual workflow observations. They should not be compared directly with the in-page warning timings.

| End-to-end UI workflow | Desktop before / after | Mobile 4× CPU before / after |
| --- | --- | --- |
| course-search | 68.1 / 64.6 ms | 194.1 / 154.5 ms |
| course-details | 323.9 / 154.9 ms | 411.2 / 247.5 ms |
| add-course | 382.1 / 382.5 ms | 532.8 / 395.5 ms |
| change-status-save | 282.5 / 345.6 ms | 452.3 / 298.2 ms |
| non-drag-move-save | 521.7 / 308.6 ms | 460.9 / 307.8 ms |
| remove-course | 442.4 / 383.6 ms | 491.9 / 377.5 ms |
| display-filter | 180.1 / 80.7 ms | 332.5 / 164.7 ms |
| eligible-search-filter | 143.6 / 48.8 ms | 664.3 / 131.9 ms |
| open-catalog | 173.8 / 91.7 ms | 514.2 / 247.5 ms |
| remove-catalog-filter | 360.8 / 308.8 ms | 916.2 / 816.6 ms |
| restore-catalog-filter | 370 / 333.4 ms | 971.1 / 650 ms |
| parse-preview-90-record-transcript | 836.4 / 729.1 ms | 2186.2 / 2051.8 ms |
| confirm-90-record-transcript | 240.4 / 135.7 ms | 552.9 / 260.8 ms |

Catalog switching and PDF preview generation did not improve consistently. They still perform real validation/filtering/rendering or PDF extraction work. The 90-record confirmation path, eligible-search filtering and everyday academic edits improve; no work was hidden after the measured completion condition. Significant cold-load/navigation/large-catalog long tasks remain, especially under 4× throttling. Near-immediate navigation and elimination of all >50 ms tasks are **not** claimed. Numeric semester means remain local statistics, not an official GPA.

## Verification

- **434 unit tests passed**, including the new named-exemption, alias, credit, duplicate, nested-rule, allocation and invalidation regressions.
- **299 tests passed in the full Chromium regression sweep.** After final input fixes, **58 affected planner/academic/keyboard tests passed** in a clean Chromium run.
- **56 affected tests passed in WebKit**, with two expected skips for Chromium-only CDP touch dispatch. **12 additional touch-enabled mobile WebKit checks passed** at narrow viewports.
- The last recognition/allocation-display change was then verified with **11 academic browser tests in Chromium and 11 in WebKit**, both clean. These are focused follow-up runs, not additional unique scenarios added to the 299 count.
- **Production TypeScript/build/SEO checks passed**: four public pages, production indexability, canonical/social metadata, sitemap, robots, JSON-LD/CSP and 404/sharing artifacts. The existing >500 kB PDF bundle advisory remains. There is no lint task or ESLint configuration; no lint run is claimed.
- Final development-preview smoke check: 14 semesters and 100 rendered course cards with the real catalog, zero page/hydration/CSP errors observed, and no horizontal page overflow.
- Relevant browser flows include actual mouse and touch moves, empty targets, ordering, wishlist/alternative moves, 18-term edge scrolling, cancellation/blur, preserved grades/status/IDs, refresh/persistence, non-drag keyboard editing, real scientific-list status, imports, shared plan privacy, backups, cross-tab updates, resets, theme/RTL/mobile, and the complete existing tree/security/feedback/SEO/import regression suite.

Initial failures were investigated rather than hidden: the real native cancellation and stale-input issues were replaced/fixed; WebKit's low-frame-rate edge progress needed a wider elapsed-time bound; new tests were corrected where synthetic PDF cells overlapped or selectors matched multiple legitimate records. The original keyboard editor was retained on both Enter and Space instead of introducing a conflicting second keyboard mode. No outstanding failing verification remains. Physical devices were not used.

### Long tasks, heap and drag frames

| Environment | Long tasks before / after | Largest task before / after | Final post-GC heap before / after five extra view round trips |
| --- | --- | --- | --- |
| desktop | 23 / 10 | 183 / 93 ms | 19.02 / 19.33 MB |
| desktop-throttled | 50 / 33 | 646 / 396 ms | 19.06 / 19.47 MB |
| mobile-throttled | 48 / 34 | 692 / 444 ms | 18.99 / 19.40 MB |

The optimized heap is roughly two MB larger than the original production run, reflecting the library and reusable indexes; memory reduction is not claimed. The additional five view round trips retained a few hundred KB after GC, without large growth in this finite test. This does not prove absence of every leak. Root commit counts stayed around 101–102 for the complete profile; they are not individual component render counts. The measured gain is reduced work per interaction, not a fabricated claim that all React rendering disappeared.

| Isolated drag | Median interval | 95th percentile interval | Academic writes during drag / after drop |
| --- | --- | --- | --- |
| Chromium desktop | 16.7 ms | 16.8 ms | 0 / 1 |
| Chromium touch 390px | 16.7 ms | 16.8 ms | 0 / 1 |
| headless WebKit desktop | 152.0 ms | 224.0 ms | 0 / 1 |

Chromium's median drag interval is about 16.7 ms, near 60 FPS in these unthrottled cases. Headless WebKit in this Linux/WSL environment remains far below that target (about 6–7 FPS by its median interval), despite now completing the full move and preserving state. This remaining rendering limitation is explicit; no universal 60 FPS claim is made. There is no comparable successful native-Chromium baseline FPS figure because that original drag sequence failed to commit. Frame timing includes the real drag/drop presentation and commitment, and is not a pure renderer microbenchmark.

A durable, non-identifying [measurement artifact](performance/planner-metrics-2026-12-07.json) contains the raw comparison values and verification counts. The local `.cache/reliability/` directory retains the runners, frozen source/build baseline, CPU profiles and logs. `.playwright/reliability-*` contains synthetic-plan screenshots/traces. These local debug artifacts are not application assets or production uploads.

## Preservation, operational notes and remaining limits

The semester layout, faculty colors, RTL behavior, dark/light themes, search, catalog/degree choices, progress interface, wishlist, exemption lists, transcript/CheeseFork previews, sharing, alternatives, resets, undo and tree functionality remain. The academic storage key/schema remains compatible with versions 1/2; grades, credit awards, existing records, settings and personal tree storage were not cleared. Cross-tab synchronization and blocked/quota recovery remain covered. Shared plans continue to strip grades/private outcomes and independent wishlist/history; backups retain private academic records.

The eight pre-existing unrelated curriculum/audit edits are hash-checked and untouched. Existing SEO identity, production indexability, routes, canonical/sitemap/robots rules, CSP, preview restrictions and feedback privacy behavior are retained. The new dependency and its licenses are the only package expansion; existing package versions are unchanged. Nothing has been pushed, merged or deployed.

Remaining limitations: catalog conditions and missing source data still prevent official degree/registration certification; course-specific exemptions do not waive unrelated prerequisites, threshold rules or general degree requirements. Browser-engine/touch emulation does not replace physical-device testing. Frame timing and memory observations cannot prove universal 60 FPS or absence of every leak. The shared local-storage model retains its existing last-writer-wins cross-tab limitation. Older clients using the former opt-in logic can interpret legacy false flags differently; use the updated client consistently. Previously discarded grades still require reimport/manual entry.
