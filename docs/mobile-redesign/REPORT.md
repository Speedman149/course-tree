# BranchQuest mobile redesign implementation report

10 December 2026 · Approach B with the bounded improvements from Approach A

The candidate gives mobile planning a compact header, four direct navigation actions and a semester-focused workspace. It retains the horizontal board, alternatives, academic records and existing import and calculation architecture. At 390×844, the comparable current semester starts at approximately 323 px rather than 551 px, with three complete course cards instead of two and 161 px of net space recovered after the bottom bar. At validation time, the changes were local and uncommitted. No deployment command was run during implementation.

The comparison uses revision `9aaad8d07d11e1dadfc77acc5611ca6ebc60443a` on `feature/degree-planner-ux-sharing`. The original [mobile investigation](../mobile-ui-investigation/REPORT.md) remains unchanged. Screenshots in this report show working builds with fictional academic data, rather than the investigation's mockups.

| Before: current semester, 390×844 | After: same semester, 390×844 |
| --- | --- |
| ![Original current-semester planner](before/screenshots/comparison-before-390x844-light-planner-normal.png) | ![Redesigned current-semester planner](after/screenshots/comparison-after-390x844-light-planner-normal.png) |

Additional actual-build views: [320×568](after/screenshots/chromium-320x568-short-light-planner.png), [short landscape](after/screenshots/chromium-844x390-landscape-light-planner.png), [dark planner](after/screenshots/chromium-390x844-dark-planner.png), [dark tree](after/screenshots/chromium-390x844-dark-tree.png), [top-only comparison](after/screenshots/comparison-after-390x844-light-planner-top-only.png), [desktop planner](after/screenshots/comparison-after-1440x1000-light-planner-normal.png). Raw geometry and screenshot references: [mobile sweep](after/measurements.json), [original sweep](before/measurements.json), [controlled comparisons](comparison.json).



## Terminology and compatibility

User-facing `רשימת משאלות` is now `רשימת רצויים`, with `רצויים` in compact controls. The change covers the planner, lists, destination tiles, add/move forms, drag feedback, reset explanations, public sharing, shared previews and copy/import summaries, tutorial and public help text, accessible labels and success messages.

Internal `wishlist` locations, types, property names, academic storage keys, backup content and sharing fields retain their existing names. No migration was introduced. Old backups and links use the same readers and importers. Desired courses remain excluded from earned-credit calculations.

The desktop planner's former `כלים` menu is now `ייבוא וניהול`, with separate labels for importing, sharing/backups and data management. The graph's menu is `פעולות עץ`. The shared mobile navigation menu is `עוד`.

## Navigation and workspace

The mobile header is 56 CSS px high and retains the BranchQuest identity and shared academic Undo. The full desktop route tabs and utilities are replaced by one mobile navigation bar: `תכנון`, `עץ קדמים`, `חיפוש`, `עוד`, each with an icon and visible Hebrew label. Only tree/planner receive the active-route highlight. Search and More expose temporary task state without changing the active workspace.

Normal phone portrait uses a 68 px bottom bar, plus any device safe-area inset. Page padding permits the last course and footer to scroll above it. The bar has an opaque surface in both themes. Full editing/search/list tasks hide it, and modal footers use the visual viewport. Short, wide screens use the same navigation inline in the 56 px top header. The compact breakpoint considers both width and height: up to 760 px wide, or up to 1100 px wide and 500 px high; the inline landscape arrangement starts at 650 px wide.

The actual 390×844 comparison uses the same current arrangement and records. Bottom navigation gives a 322.7 px first-course offset and 453.3 px of space down to the bar. The top-only comparison uses a 104 px header, starts that course at 370.7 px and leaves 473.3 px to the viewport bottom. Top-only gains 20 px net; both show three complete current-semester cards. The preferred bottom arrangement was retained for portrait because that small gain did not add a complete card in this fixture. Short landscape uses inline top navigation to avoid the 68 px bottom cost. This is a layout comparison, not evidence of one-handed physical-phone usability.

More groups its entries into studies/planning; imports, sharing and backup; display/help; and data management. Theme, guide, feedback, About and source limitations remain accessible. Public sharing and private backups have distinct entries and explanations. Academic reset and tree reset retain their separate meanings and confirmation steps. The recommended-plan/exam-data limitation remains available rather than disappearing with the old toolbar.

The planner shows a compact faculty/degree/catalog context with the partial-data cue. Tapping it opens the existing filters. Earned credits and the local cumulative-average estimate use the existing calculations; the detailed progress sheet retains enrolled/planned credits, requirement allocations, uncertainty explanations, catalog coverage and calculation policies. No unsupported overall degree percentage is invented.

Desired courses stay one tap away, with their count. `רשימות` opens the other lists with counts and exemption totals/average. There is no horizontal launcher rail to discover. Relevant review indicators and academic/storage warnings remain available outside More.

The semester navigator combines `נוכחי` and a direct chronological period picker. It lists all years/seasons, alternative counts and the current marker, and offers semester creation. On first meaningful mobile entry it reveals the current semester, when defined; within the session it restores the last viewed period. This is session presentation state only. It does not activate an alternative, alter semester dates, move records or change the current-semester marker.

All semester-period groups stay mounted, preserving the existing drag targets and alternative viewing behavior. Document scrolling, the horizontal board and bounded vertical course lists remain purposeful scroll areas; the list-launcher and semester-navigation rails are removed on mobile. Portrait semester width leaves an adjacent-semester hint; landscape uses narrower columns to show more chronological context. Empty flags regions are omitted, actual warnings retained, and headers combine readable credits/counts with local actions. Semester plus and menu controls, alternative tabs, Move, Close and Undo have larger touch targets. Titles use 14 px text, course numbers and key metadata 12 px, and compact task inputs 16 px. Long course titles may make cards taller; the measurements include that cost.

## Contextual tasks and academic operations

Global Search opens the existing CourseSearch in a dedicated planner sheet. A semester plus opens the same flow with that exact arrangement selected and a semester/alternative heading. Destination changes remain explicit. Search supports repeated additions, statuses, numerical grades, exemptions, recognized credits, prerequisite information, out-of-scope search and duplicate review through the existing editors.

Lists and semester menus can enter local selection. They use the same selection set and academic actions as explicit global selection; they do not introduce a second academic model. The active list has its own selection/action bar and visual selection state. Bulk movement opens the existing destination picker above the list, and the list stays available afterward. Invalid operations on protected records continue using the existing restrictions and confirmations.

Save feedback and Undo appear inside the active list/search/progress task, using the existing transaction history. If the operation ends the task, feedback is available in the workspace. The mobile header preserves global Undo after leaving a task. Undo has the existing in-memory lifetime; no reload persistence is claimed.

Temporary mobile tasks have one browser-history entry per task layer. Back dismisses details before the underlying list, then the list before the route. Field edits and destination-tile selections do not create entries. Leaving More for Feedback/About drains its task entries. In-place course-URL changes are preserved while draining task history, so reset cannot resurrect an old linked course. Unfinished academic input can be retained when Back or Close requests a discard; consequential import review retains confirmation protections.

Covered sheets/dialogs are inert, focus returns to the originating task, and an intentional newer focus action takes precedence over queued restoration. Existing visual-viewport bounds and shared scroll leases are reused. Menus can dismiss outside; academic forms retain safe cancellation behavior. Tree search remains a dismissible nonmodal search surface, and passive prerequisite popovers do not hide primary navigation.

## Tree and secondary workflows

The tree uses the same navigation and More structure. Catalog context collapses without resetting filters; explicit reset remains a separate control. Degree/catalog and partial-data information remain visible, including an out-of-scope root cue. The graph canvas fills the remaining space instead of shrinking to a fixed minimum. Filters, layer operations, personal markings, eligibility highlighting, collections, clear/reset, search, pan, zoom, fit and official course links retain their existing handlers.

Node controls are enlarged where possible. Because graph zoom also scales node hit areas, selected-course actions additionally have a screen-sized control tray with marking, prerequisites, forward exploration and the official link. That provides useful targets without changing graph topology or replacing existing node actions.

Sharing, plan copying, automatic missing-semester creation, addition/selected-replacement/full-replacement policies, active-alternative protections, transcript parsing, CheeseFork imports and private backups retain their existing import/store logic. The redesign changes their entry points and mobile presentation. Transcript tests use synthetic PDFs, and CheeseFork tests intercept fictional upstream responses; they do not establish live upstream availability.

## Where important controls are now

| Previous control | Mobile location | Interaction change |
| --- | --- | --- |
| Tree/planner top tabs | Bottom navigation in portrait; inline top navigation in short landscape | One action to switch workspace |
| Permanent planner search | Navigation `חיפוש` | One action to open, then type |
| Semester course addition | Plus beside that semester heading | Direct; exact arrangement preselected |
| Move/grade/status/prerequisites | Existing course controls and editor | Direct; larger Move target |
| Long semester chip rail | Period picker and `נוכחי` | Picker then period; Current remains direct |
| Desired list | `רצויים` beside Lists | Direct |
| Exemptions/unassigned/completed/review | `רשימות` then named list; also More | One extra opening action |
| Progress summary | Compact earned-credit/average summary | Direct; full details in sheet |
| Global selection | More → `בחירה בין סמסטרים` | One additional menu opening |
| List bulk selection/actions | Inside the list | No need to close the list to move or Undo |
| Semester operations/share | Local semester menu | Share opens the existing flow preselected |
| Global sharing/import/backups | More → named action | One menu opening; task opens directly |
| Theme/help/feedback/About/source details | More → display/help group | One additional menu opening |
| Tree collections/layers/marking display | `פעולות עץ`; also More → tree actions | Existing tree drawer remains available |
| Academic reset/tree reset | Clearly separated management entries | Existing confirmation protections retained |
| Undo | Active-task feedback and shared header Undo | Same academic history |

The extra activations concern occasional configuration and secondary lists. Common actions remain direct. No feature is intentionally removed to save space.

## Measured layout results

All values are CSS pixels in desktop-hosted touch emulation, DPR 1, using the same 35 fictional records and seven arrangements. The comparable current arrangement has three courses and alternatives. The old default/neighbor first course is about 500 px down; the first course **inside the selected current arrangement** is 551.4 px down. The table uses that arrangement consistently, rather than counting a sliver of a neighboring column.

| 390×844 current arrangement | Before | After |
| --- | ---: | ---: |
| Header height | 104 px | 56 px |
| First primary course | 551.4 px | 322.7 px |
| Fixed bottom navigation | 0 px | 68 px |
| Space below primary course to viewport/bar | 292.6 px | 453.3 px |
| Complete current-semester cards | 2 | 3 |

Net available span improves by **160.8 px**, after subtracting the bottom bar, rather than the 228.8 px top-space saving alone. This is about 55% more geometric course span in this state. The implemented offset is approximately 323 px, slightly above the preferred 290–320 px range; readable fields, warnings and alternative controls remain intact.

| Viewport | Before primary course | After primary course | Before → after complete current cards | After bottom bar |
| --- | ---: | ---: | ---: | ---: |
| 320×568 | 550.2 px | 322.7 px | 0 → 1 | 68.0 px |
| 320×844 | 550.2 px | 322.7 px | 2 → 3 | 68.0 px |
| 360×844 | 550.2 px | 322.7 px | 2 → 3 | 68.0 px |
| 375×667 | 551.4 px | 322.7 px | 0 → 2 | 68.0 px |
| 375×844 | 551.4 px | 322.7 px | 2 → 3 | 68.0 px |
| 390×844 | 551.4 px | 322.7 px | 2 → 3 | 68.0 px |
| 430×844 | 551.4 px | 322.7 px | 2 → 3 | 68.0 px |
| 800×360 | 635.3 px | 270.7 px | 0 → 0 | 0.0 px |
| 844×390 | 592.3 px | 270.7 px | 0 → 0 | 0.0 px |
| 932×430 | 548.3 px | 270.7 px | 0 → 1 | 0.0 px |

The visible global controls before the board, plus primary navigation, reduce from 23 to 11 in the 390 px fixture. This count includes viewport-intersecting native controls and excludes semester/course-local controls. Long names, warnings, notifications and different course states can increase the measured height.

The two shortest landscape views still require vertical scrolling for a complete course in this alternative-bearing current arrangement. The course begins on screen instead of below the viewport. Safe-area insets measured zero in emulation; real device insets add to navigation/padding and remain on the phone checklist.

At 1280×1000 and 1440×1000 in both themes, before/after desktop geometry matches: 91 px header, 559.3 px current-course offset, and 611.0 px tree canvas height. No page overflow was recorded in the 80 mobile route/theme/engine scenes or the desktop comparisons. Navigation-only scenes preserved the academic storage snapshot.

## Performance and preservation

There is one shared planner and academic store, with no virtualization, backend changes or dependency additions. The board retains mounted drag targets. Pointer movement remains presentation-only. Progress/average/eligibility calculations keep their existing memoization. The hidden desktop planner search is not mounted on mobile, feedback props remain memoized, and passive semester-scroll tracking updates the lightweight navigator/session preference rather than recalculating academic state.

Five warmed samples per available operation and fixture, using isolated original/candidate production builds on the same host. Each sample measures automation action → readiness → two animation frames, without CPU/network throttling and with no competing automated browser workload. Values below are **median ms (minimum–maximum)**. They include interaction/rendering and automation overhead; they do not isolate calculation CPU time.

| Interaction | 35 records before | 35 after | 124 before | 124 after |
| --- | ---: | ---: | ---: | ---: |
| Planner reload | 1033 (1016–1066) | 1033 (949–1068) | 1028 (1000–1133) | 1034 (999–1082) |
| Planner → tree | 158 (125–181) | 171 (154–190) | 171 (153–206) | 172 (136–189) |
| Tree → planner | 164 (148–291) | 180 (161–194) | 245 (228–278) | 228 (210–278) |
| Search | 99 (99–100) | 133 (116–134) | 117 (117–135) | 133 (116–152) |
| Progress | 100 (99–116) | 117 (99–118) | 117 (116–133) | 117 (115–118) |
| Desired list | 151 (150–166) | 133 (100–135) | 200 (166–202) | 146 (132–167) |
| Exemptions | 151 (116–167) | 200 (183–246) | 150 (133–170) | 267 (251–300) |
| Destination picker | 141 (126–227) | 153 (136–188) | 172 (153–268) | 190 (158–272) |
| Prerequisite warning | 124 (113–156) | 133 (121–164) | 154 (138–163) | 173 (160–215) |
| View alternative | 107 (87–111) | 111 (85–129) | — | — |
| Management / More open | 101 (89–102) | 144 (111–192) | 111 (105–118) | 147 (134–167) |
| Management / More close | 67 (67–68) | 69 (63–81) | 67 (65–67) | 92 (76–109) |
| Move three selected courses | 560 (480–576) | 536 (443–559) | 606 (549–639) | 559 (507–594) |

The 124-record fixture has no alternative group, so that cell is unavailable; alternatives are measured in the 35-record plan. Exemptions now require Lists → Exemptions, adding an activation. The previous management popup and the new grouped More sheet differ in content. Bulk timing begins with three courses selected and ends after confirming movement; the old path closes the list, and the new path keeps it open. Fixture Undo occurs outside that timed sample.

The results show a workflow/layout improvement with mixed latency changes. In the larger fixture, Desired opens in about 146 ms versus 200 ms, while Exemptions takes about 267 ms versus 150 ms with its additional activation. The richer More sheet takes about 147 ms versus 111 ms. Stable editor/tree callbacks retain board memoization when More opens. No general computational speedup or phone latency guarantee is claimed. DOM element counts are 1,333 → 1,367 and 5,988 → 6,021; all period groups remain rendered.

In five cancelled touch drags per fixture/build, the median of the per-drag 95th-percentile frame intervals is **16.8 ms before and after** for both fixtures. All 20 samples produce zero academic writes during movement/cancellation and preserve the academic snapshot. Separate touch checks verify body scrolling without drag, handle activation, horizontal auto-scroll into an empty semester, Desired/exemption drops and alternative-view cancellation. Each successful drop writes once; direct list drops retain grades and Undo restores the original records. The full suite also exercises pointer/touch dragging across 18 semesters. These are host-browser observations, not physical-phone FPS.

Raw evidence: [before timings](before/performance.json), [after timings](after/performance.json), [before drag frames](before/drag-frame-performance.json), [after drag frames](after/drag-frame-performance.json), [touch behavior](after/drag-performance.json), [list-drop Undo](after/list-drag-checks.json).

## Verification

- **Unit/data:** 598 passed. Academic averages, allocation, recognition, repeatable courses, conflicts, sharing formats, import policies and history remain covered.
- **Full browser run:** 458 scenarios exercised; 457 passed and one desktop tutorial exceeded its 30-second overall budget during the five-worker run. The entire nine-test tutorial file passed on serial rerun. No assertion was removed and no timeout was increased.
- **Final focused browser checks:** 34 passed after the Undo focus recovery and callback memoization changes, covering local selection/Undo/Escape, Back, search/add/edit/move, alternatives, imports, sharing, themes, sheet focus and resizing.
- **Cross-browser:** 16 supplemental task flows passed in Chromium and WebKit. The 80-scene mobile sweep covers every requested size, both themes and both routes. Desktop comparisons cover 1280/1440 widths in both themes.
- **Build:** TypeScript project checks, Vite production build, SEO artifacts and private shared-preview artifacts passed. The preview/noindex build profile was also checked during implementation; production-profile builds were used for primary-host SEO regressions and the final comparison.
- **Integrity:** original unrelated dirty files remain byte-identical. Core academic store, average/progress engines, transcript parser, conflict/history modules and sharing codec/transfer remain unchanged; academic/import library edits are terminology literals. Validation used the reviewed revision as its base.

The two main fixes found during browser checks were flex sizing that could shrink the tree canvas and task-history cleanup that could resurrect an old linked course after reset. Further checks corrected focus restoration during rapid task changes and after Undo removes its own button. Unfinished academic fields and consequential import reviews retain their protection.

Machine-readable summaries: [verification](verification.json), [integrity](integrity.json), [cross-browser workflows](after/workflows.json). The automation used isolated fictional browser storage. Actual Android/iPhone hardware, software keyboards, address bars and native file pickers remain manual checks.

## Manual physical-phone checklist

Desktop-hosted mobile emulation cannot establish physical Android/iPhone behavior. Use an isolated browser profile with fictional plan data for this checklist. Before production release, run the local candidate on actual Android Chrome and iPhone Safari:

- Open the same populated plan and an empty plan; confirm Current and a session-restored semester, then scroll to the final card and footer above navigation.
- Open Search and a graded course/exemption editor with the software keyboard. Check results, numbers, status/destination choices, validation, confirmation buttons and keyboard dismissal without automatic zoom or trapped scrolling.
- Check notches/home indicators, browser address-bar expansion/collapse and safe-area spacing in both themes. Rotate portrait/landscape with a sheet open and after closing it.
- Use device/browser Back through list → details, decline a draft discard, then accept it. Verify More → Feedback/About → Back has no stale task layer.
- Scroll long lists using card bodies; drag only with handles. Reorder, move to a distant/empty term, drag from Desired/exemptions, cancel, and Undo. Check graph pan/pinch, fit and the selected-course controls separately.
- Select several desired courses locally, move them without closing the list, and Undo inside it. Edit a graded exemption and verify its recognition, grade, credits and average.
- Use native file selection for a synthetic transcript and a private backup; review, cancel, confirm and Undo. Open an older sharing link, copy a semester/full plan with a missing date, repeat the import and verify history protection.

No production deployment is part of this task. These checks can be performed against the local candidate or a separately authorized preview.
