# BranchQuest — Mobile UI/UX Investigation

**Report only · 9 December 2026 · Planner first, prerequisite tree second**

Reviewed build: `9aaad8d07d11e1dadfc77acc5611ca6ebc60443a`, branch `feature/degree-planner-ux-sharing`. The existing production build was served locally. This report does not establish that the phone URL you used serves that same revision.

Evidence labels: **Observed** = measured or exercised in the browser; **Source** = implementation inspection; **Proposal** = design judgement or mockup, awaiting usability validation. Frequency classifications are hypotheses about student tasks, not analytics.

## 1. Executive summary

**The crowding is real, and organization matters more than smaller controls.** At 390×844, the first course begins about **500px** below the viewport top: 59% of the initial view has already been used. At 320×568, it begins at 499px, leaving only 69px and no fully visible course. In the tested landscape layouts, the first course starts below the initial viewport altogether.

The main contributors are a 104px application header, a separate planner heading/toolbar, permanent search, progress, list launchers, semester navigation, then a substantial semester heading/statistics area. Three horizontal rails coexist with document scrolling and separate course-list scrolling. Many useful features compete at the same visual level.

**Recommend Approach B: a deliberate mobile presentation over the existing academic state and components.** Use compact branding, one semester navigator, visible progress/wishlist context, contextual semester/course/list actions, an organized More sheet, and one consistent search entry. Compare a four-item bottom navigation with a compact top-only variant before adopting it. Bottom navigation is a candidate, not a prerequisite.

Approach A is a useful first stage with lower risk. Approach C, a single-semester-focused planner, offers a stronger change but substantially complicates dragging, comparison and continuity. Do not start by virtualizing or rewriting academic logic.

Several good interactions already exist: contextual semester addition, visual destination selection, explicit course movement, protected duplicate resolution, alternatives separate from activation, import previews and Undo. Preserve and reuse them. The most valuable workflow changes concern reaching the current semester, list-local bulk actions, understanding nested sheets, and keeping confirmation feedback beside the active task.

**Scope and protection:** all interaction used new, isolated browser profiles with fictional academic records. No existing saved plan or user browser profile was opened. No application source, CSS, dependency, configuration or tracked data was edited. No commit, push or deployment is part of this task.

## 2. Current mobile screenshots and observations

**Observed test environment:** headless Chromium **156.0.8078.4** and Playwright WebKit **27.2**, touch/mobile contexts, Hebrew locale, DPR 1. These are desktop-hosted browser engines with viewport emulation, **not physical Android Chrome or iOS Safari**. Real browser address bars, notches, home indicators, device CPU, VoiceOver/TalkBack and an OS keyboard were not reproduced.

The fixture has 35 academic records, seven arrangements across six periods, two alternatives in the current semester, completed courses, a failed attempt followed by a retake, enrolled/planned courses, grades, 12 wishlist entries, three exemptions including zero-credit recognition and decimal grades, unassigned/review entries, and an empty future semester. Real public course/catalog data was used with fictional academic history.

The visual sweep contains **68 scenes**: Chromium at 320/360/375/390/430×844, 320×568, 375×667, 800×360, 844×390 and 932×430; WebKit at the five portrait widths, 375×667 and 844×390. Both routes and both themes were captured. No document-wide horizontal overflow or uncaught page error occurred in those initial scenes. This does not mean every nested control is visible without scrolling.

![Current planner, 390×844 light](screenshots/chromium-390x844-light-planner.png)

![Current narrow planner, 320×568 dark](screenshots/chromium-320x568-short-dark-planner.png)

![Current landscape planner, 844×390 light](screenshots/chromium-844x390-landscape-light-planner.png)

![Current prerequisite tree, 390×844 light](screenshots/chromium-390x844-light-tree.png)

The HTML report includes an annotated version of the current planner and side-by-side proposal images. Original screenshots remain unmodified. Raw rectangles, target inventories and screenshots are indexed in [measurements.json](measurements.json).

## 3. Main usability problems

**Observed: too many layers before the work.** At 390px, 25 interactive elements intersect the viewport above the first course, including navigation links, search and partially visible rail controls. This is an intersection count, not 25 equally prominent buttons. Tools inside closed menus are excluded. The planner heading repeats information already conveyed by route navigation, while global and contextual controls all use similarly outlined surfaces.

**Observed: the current semester is not initially the primary semester.** This fixture opens at the earliest period, winter 2025–2026, although winter 2026–2027 is marked current. The existing Current button solves this in one tap, but also naturally scrolls the document about 66px at 390×844. On 320×568, the document moves about 257px. Remembering the last viewed period or initially revealing the current period is a presentation choice; it must not change academic activation.

**Observed: lists contain a hidden dependency on a global selection mode.** Moving three wishlist entries in bulk required enabling selection before opening the sheet, selecting three entries, closing the sheet, then using the global bulk bar. The bar is outside the sheet and covered by it. The functionality works, but its location makes the path hard to discover.

**Observed: task layers need clearer continuity.** Semester plus → search sheet → course dialog → confirmation returns to the search sheet, which is useful for repeated addition. The saved message and Undo are rendered in the underlying planner, behind the dimmed background rather than inside the active sheet. A user must interpret a global message while continuing a local task. The lower sheet correctly becomes inert while the course dialog is open; the problem is continuity, not an assumption that all nested dialogs are broken.

**Observed: browser Back and sheet Close mean different things.** With a wishlist sheet open after tree → planner navigation, browser Back returned to the tree in both engines, instead of first closing the sheet. Cancel/close controls work. A mobile navigation controller could make transient task state explicit without creating history entries for every tap.

The following action counts are task-path counts, not timed usability results. Typing, file-chooser gestures, learning time and scrolling are excluded; additional filter/scope steps are stated. Automation sometimes tapped an already focused input, so the table uses the shortest demonstrated path rather than presenting that redundant tap as a product requirement.

| Student workflow | Current path and burden | Proposal effect, not a measured outcome |
| --- | --- | --- |
| 1. Inspect current semester | One Current tap from the initial earliest-period view; document and rail move. Two current cards then fit at 390×844. | B/C could reveal current/last-viewed period immediately, saving this initial tap. A can also fix the default presentation. |
| 2. Search and add to next semester | Input → result → destination tile → Add: four activations for an in-scope result; the tested outside-filter course required an extra All courses toggle. | Search overlay usually exchanges the input tap for a search-trigger tap: often the same count. Benefit is recovered workspace and clearer task context. |
| 3. Move between distant semesters | Move on card → destination tile → Confirm: three, once the card is reached. Current jump/inner scrolling may be needed first. | Keep this working path. Make Move easier to hit; do not claim a newly invented shortcut. |
| 4. Compare two alternatives | Current → Compare: two from this initial view. Each column remains 266px wide; the second is only partly visible on a phone. | B preserves a temporary wide comparison. C needs an explicit comparison view and return to the selected period. |
| 5. Check prerequisites | One warning/info activation once the course is reached; course dialog exposes the reasons and prerequisite details. | Retain the visible warning and text meaning; avoid burying it in More. |
| 6. Inspect missing requirements | Progress → requirement-group disclosure: two; long lists then scroll in the sheet. | Keep compact progress visible; full groups remain on demand. |
| 7. Move three wishlist courses | Enable selection, open wishlist, select three, close, Move, destination, Confirm: nine activations plus list scrolling. | A shared selection bar inside the list removes the forced close and makes the task discoverable. Prototype before claiming a completion-time gain. |
| 8. Review exemptions and grades | Exemptions → edit: two; grade 98.4 and recognized credits remain available. Adding starts from Exemptions → Add exemption → result → Add, with status/grade configuration as needed. | Preserve all fields. Put list-local summary, Add and selection together. |
| 9. Open a friend's plan | Open share URL: read-only preview; horizontally browse semesters. Opening itself does not alter the recipient. | Use the same navigation vocabulary and explicit preview context. |
| 10. Copy one shared semester | Copy semester → inspect optional destination → confirm. Actually confirmed a synthetic arrangement and undid it in both engines; history was retained. | Reuse the existing picker and confirmation protections. Avoid adding a mandatory mobile wizard. |
| 11. Import transcript | Tools → Transcript → choose PDF → inspect preview. A synthetic PDF with decimal-grade exemption parsed in both engines. Preview cancelled. | More → Import may add a discovery step compared with the current menu; surface onboarding shortcuts for empty plans. Never bypass review. |
| 12. Switch tree/planner | One visible route-link activation; open panels do not create independent browser history entries. | Keep one-action switching in B/C navigation or A top tabs. Preserve each workspace's presentation state. |

Actual flow evidence is in [workflows.json](workflows.json), [tree-workflows.json](tree-workflows.json), and [final-checks.json](final-checks.json). The initial tree automation selected an offscreen old node and was corrected to target the newly focused course; that was a harness issue, not an application failure. The final tree cases completed in both engines.

## 4. Toolbar and control density analysis

| Current element | Observation | Suggested mobile placement |
| --- | --- | --- |
| Branding, tagline, tree/planner links | Together occupy a 104px header; branding itself is useful, the two-row shell is expensive. | Compact 52–56px brand row. Route navigation either top tabs or one bottom bar, not both. |
| Feedback, help, theme | Always visible, including 30–34px icon targets. | More → Display/help/feedback; optional first-use help cue. One extra action for these occasional tasks. |
| Planner title/catalog subtitle | Separate heading repeats route context; subtitle truncates. | Use a clear workspace title plus compact selected-degree/year indicator. Full catalog details in its panel. |
| Degree/faculty/catalog filters | Configuration is occasional; active scope affects interpretation. | Configuration in More or a context chip. Active degree/year/filter state remains visible and opens it directly. |
| New semester | Global toolbar entry plus end-of-board creation. | Plus in the semester navigator/period picker; keep end-of-board access. |
| Undo | Small global icon; transient messages add another row. | Keep immediate after mutation, in task-local feedback or a compact persistent undo position. Never More-only. |
| Share | Persistent icon, although usually occasional. | More → Share/copy; context menu on a semester for selective sharing if reusing current selection logic. |
| Tools/import/reset | Already partly grouped in a tools menu. | An organized sheet with labelled groups. Destructive reset stays separated and confirmed. |
| Search + filter toggle | Permanent 41px row even while arranging existing courses. Scope controls are already collapsed. | B/C: search sheet opened globally or by semester plus. Keep context and scope visible inside search. |
| Progress summary | Useful, 42px; mobile already hides enrolled/planned detail. | Compact tappable summary, not four new permanent metric tiles. Full calculation policy and warnings in progress. |
| Wishlist/exemptions/unassigned/completed/review | Useful counts; 712px content in a 327px rail. Some launchers are offscreen. | Wishlist can stay directly visible; a labelled Lists entry opens the others. Exemptions/progress retain visible summary where relevant. |
| Global selection mode | Icon-only on mobile; bulk bar appears outside lists. | Selection starts in the affected semester/list; one shared bulk-action component follows the active selection context. |
| Semester navigation | 658px content in 370px viewport, in addition to the board rail. | One direct period selector, Current shortcut and visible neighbour cue. |
| Semester statistics/flags | Statistics are 10px; an empty flags region still reserves 27px in the sampled older semester. | Remove genuinely empty presentation space; combine concise statistics with header. Preserve real warnings. |
| Alternative tabs/Compare | Already correctly local; adds roughly 46px above a group. | Keep local and distinguish viewed from academically active. Expand comparison only when requested. |
| Instructional/privacy text | Much instructional text is already hidden/collapsed on mobile; bottom note is 34px. | Keep essential save/privacy/academic caveats, with detail on demand. Do not blame hidden copy for the whole problem. |

The solution should not be another row of floating icons. Each permanent control needs a specific everyday task; each hidden control needs a named, discoverable home.

## 5. Screen-space measurements

All values are CSS pixels, measured on the unmodified build at initial scroll position. First-course position depends on content, alternatives, notices and viewing state. It is not an invariant across every academic plan.

| Viewport | First planner course, from top | Initial space below that point | Fully visible course cards | Tree canvas visible height |
| --- | --- | --- | --- | --- |
| 320×844 | 499 | 345 (41%) | 2 | 440 (52%) |
| 360×844 | 499 | 345 (41%) | 2 | 467 (55%) |
| 375×844 | 500 | 344 (41%) | 2 | 467 (55%) |
| 390×844 | 500 | 344 (41%) | 2 | 467 (55%) |
| 430×844 | 500 | 344 (41%) | 2 | 479 (57%) |
| 320×568 | 499 | 69 (12%) | 0 | 250 (44%) |
| 375×667 | 500 | 167 (25%) | 1 | 250 (37%) |
| 800×360 landscape | 588 | 0 | 0 | 120 (33%) |
| 844×390 landscape | 545 | 0 | 0 | 150 (39%) |
| 932×430 landscape | 501 | 0 | 0 | 190 (44%) |

Course counts require at least 95% of both card dimensions to be visible after ancestor clipping. The tree has a 250px minimum canvas in landscape, but only its intersection with the viewport is reported here; calling all 250px visible would overstate the usable workspace. Light/dark and the overlapping WebKit configurations produced the same principal layout measurements.

At 390×844, the vertical budget is:

| Region | Approximate span | Interpretation |
| --- | --- | --- |
| Application header | 0–104 | Brand, global navigation and utility controls. |
| Planner heading + toolbar and spacing | 104–164.5 | Separate route heading and five toolbar controls. |
| Search and following gap | 164.5–212.5 | Search itself is 41px. |
| Progress and following gap | 212.5–261.5 | Progress itself is 42px. |
| Lists/selection and following gap | 261.5–315.5 | Launcher region 48px; the exemption summary makes its button taller. |
| Period navigation and following gap | 315.5–360.5 | Navigation itself is 39px. |
| Semester frame, heading, statistics, flags and gaps | 360.5–500.4 | First group has no alternatives; another group has a 46px alternative strip. |

The page is scrollable; the entire 500px stack is not permanently sticky. At 390px, reaching the board requires no scroll, but reaching more than two full cards requires the course-list scroll and sometimes document scroll. The first current-semester card is around y=485 after the Current jump; the initial 500px metric above refers to the earliest visible semester. Comparison, notices and selection change those positions.

The board is 370px wide with 1,874px of horizontal content. Its primary group is 282px wide, with a 266px course region and a neighbour peek. The sampled older semester has a 314px course scroller containing 545px of content. These intentionally contained overflows are different from an accidental page-wide horizontal overflow.

## 6. Frequent versus occasional functionality

This classification is a task-based design hypothesis. Validate it with students before permanently moving controls.

| Frequency/context | Functions | Access rule |
| --- | --- | --- |
| Repeated during ordinary planning | Current period, period jump, course Add, Move, warning/details, search | Visible in workspace or one direct trigger; labels as well as icons. |
| Frequent checks, not constant editing | Progress, wishlist, alternatives, comparison | Compact persistent cue; full content on one activation. Alternatives remain attached to the period. |
| Relevant only to the open object | Semester rename/complete/clear, alternative create/activate, course status/grade, exemption recognition, list selection | Context menu or dedicated panel for that object, with a clear return path. |
| Occasional setup | Degree, catalog year, faculty, discovery filters, display preferences | Named settings group; visible active-state indicator. |
| Occasional transfer | Transcript, CheeseFork, sharing, selective copy, personal backups | Named Import/save/share group; previews and policy remain explicit. Empty-state onboarding exposes these entry points. |
| Administrative/destructive | Reset academic planning, reset tree, clear marks/branches | Separated from ordinary actions, explicit scope and existing confirmation. |
| Global and state-sensitive | Route switch, Undo, storage errors, unsaved/preview state | Keep readily available or visible exactly when relevant. Errors must not disappear into More. |

Global search, route navigation, data/storage status and Undo should remain global. New semester belongs to the semester navigator, while Add course belongs to the destination. Share is global when sharing a whole plan, contextual when sharing selected arrangements. Catalog selection is global configuration, but its active state belongs beside the workspace it filters.

## 7. Mobile semester workspace assessment

The existing board has real advantages: chronological context, a visible neighbour, course ordering, dragging to nearby periods, and comparison within a group. A 282px group is reasonable at 320px, but leaves more unused width at 430px. Making the primary width responsive, with a controlled neighbour peek, could improve long Hebrew titles without reducing text size. Full course numbers were visible in the sampled planner cards; do not replace them with shortened numbers.

Course cards already separate number, title, status, grade/credits and actions. Keep status text and grade alongside the record, not only in an edit dialog. The first failed card is roughly 151px high because its status/grade content wraps; current enrolled cards are about 122–123px. These differences are legitimate information, not automatically wasted space. Optional grade/credit configuration should stay behind the status that needs it, as it currently does.

Semester headers are relatively tall because they include period, total credits, count, actions, statistics and flags. Combine related statistics into one readable line and render warning/flag regions only when meaningful. Do not remove the distinction between current semester, viewed alternative and active academic alternative. Empty semesters need a visible Add action and a real drop target, not an invisible blank page.

**Navigator options:** retain the board with a compact direct period picker as the lowest-risk change. Previous/next buttons are discoverable but add two permanent targets; a single selected-period button plus Current is cheaper. Swiping can complement these controls but must not become the only path. A fully focused single-semester view requires an explicit comparison mode and reliable Move picker; it reduces the overview that makes the current board useful.

**Addition:** global search successfully added an outside-filter course to the next semester, then Undo restored the fixture. Semester plus added two courses consecutively to the preselected current arrangement. Exemptions → Add exemption defaulted to zero-credit recognition; changing to recognized credits saved grade 98.4 and 2.5 credits in the isolated fixture. Keep the existing status choices, decimal fields, prerequisite detail, duplicate checks and destination compatibility. A search overlay should reuse CourseSearch and the course dialog, not create a faster path that skips academic configuration.

**Secondary surfaces:** wishlist, exemptions, unassigned and progress already become mobile sheets. Long requirements and transcripts benefit from a full-height temporary view with a fixed heading and confirmation footer, rather than several tiny stacked sheets. Course detail/edit can stay a dialog over a browsing sheet if the underlying sheet remains inert and return focus/context are clear. The tested exemption editor returned to its original list. Add task-local saved/Undo feedback and a destination breadcrumb such as “הוספה לחורף 2026–2027 · אפשרות 1”. Retain cancellation; do not auto-dismiss import review on an accidental backdrop tap.

![Context search remains open after adding; save feedback is in the dimmed planner](screenshots/flow-chromium-context-after-02340231.png)

![Bulk wishlist selection, with no bulk action bar inside the sheet](screenshots/flow-chromium-wishlist-selected.png)

![Current side-by-side comparison requires horizontal browsing](screenshots/flow-chromium-compare.png)

**Touch dragging, observed in Chromium through real CDP touch streams:** a 5px handle movement did not activate drag; 15px did. Body swipes did not activate it or write academic state. Holding at the rail edge for 2.2 seconds moved scrollLeft from about −582 to −1504; dropping into the distant empty semester committed one academic write. No academic writes occurred while the pointer was moving. This confirms the core optimization and working empty target.

Dragging from wishlist and exemptions activated and collapsed the sheet to a 65px strip, exposing the board. The first edge-scroll path passed the original target and was cancelled. Follow-up gestures dropped a wishlist course and a graded exemption directly into the visible current semester, and Undo restored each original record. The exemption retained status, grade 95 and 1.5 credits. The sheet reopened after drop; reaching global Undo required closing it, reinforcing the case for local feedback. See [list-drag-checks.json](list-drag-checks.json). The explicit Move flow completed separately. Moving a course between alternatives of its own group by hovering the other tab did not switch it; the source stayed mounted, consistent with the source-group protection in code. The destination picker remains the dependable route for this task. Physical touch reliability and WebKit touch-drag success remain unverified.

Keep drag and drop, but make the existing labelled Move target comfortably tappable. Do not make users hold near an edge to perform every distant move. New swipe navigation must not take over handle drags or vertical course scrolling.

## 8. Mobile prerequisite tree assessment

The tree is less crowded because mobile search is already a floating trigger and advanced tools already use a drawer. At 390×844, the graph begins around y=259 and is 467px high, about 55% of the viewport. At 320px, the catalog banner wraps further and the graph starts around y=286. At 844×390, the visible canvas intersection is only 150px.

The active catalog banner is useful but about 80px high at 390px. It repeats the program/year, scope caveat, counts and a root-filter warning. Keep a visible degree/year and active-filter cue; put the full explanation behind an explicit details control. The current X **resets filters**, rather than merely dismissing the banner. Do not relabel it as collapse without changing and testing the interaction intentionally.

Actual browser actions exercised search, the All courses scope toggle, adding/focusing an outside-filter course, node prerequisite information, personal marking, zoom in/out, fit, filter panel, tools drawer and switching routes in both engines. Expanding branches, extensive graph panning and every possible accidental-touch combination were inspected in source but not exhaustively touch-tested. Search correctly states that choosing outside scope does not silently change filters.

Tree node controls scale with the graph. Small mark/expand buttons become smaller still at the observed 75% zoom, so their unscaled CSS dimensions are not a sufficient touch assessment. Provide accessible selection/detail actions outside the transformed world when a node is selected; keep zoom controls at screen scale. Preserve strong/concurrent relation labels, missing-source caveats, branch expansion/restoration, added/marked lists and filtering.

A shared mobile shell can unify route navigation, More, feedback and safe-area handling. The workspace itself should remain graph-specific. Distinguish personal marking from academic completion and prerequisite eligibility; a visual mark must never silently complete an academic record.

## 9. Technical limitations

| Area | Current implementation or observation | Consequence for a redesign |
| --- | --- | --- |
| Responsive breakpoints | Tree mobile layout uses 640px; planner sheets/visual overrides use 760px; other planner CSS changes around 800px. Landscape widths therefore receive wider-screen controls despite little height. | Add height/coarse-pointer cases and align shell decisions. This is more than choosing one phone width. |
| Component organization | DegreePlanner/PlannerWorkspace own presentation; academic store, progression, importer, conflict logic and persistence are shared. CourseSearch, destination picker, side panel and ImportDialog are reusable. | Separate a small mobile navigation/presentation controller from academic mutations. Avoid two academic applications or duplicated calculations. |
| Scroll ownership | Document, board, semester course lists, launcher rail, period rail and modal bodies can all scroll. Headers are sticky within their containers. | Define which area owns each gesture. Reducing one axis is helpful; adding another sticky/fixed layer without a space budget can worsen the problem. |
| Touch/pointer input | PointerSensor uses touch distance 8px, not a long-press delay. Touch dragging is limited to handles. Custom requestAnimationFrame edge scrolling hit-tests mounted drop zones. | Preserve body scrolling and cancellation. Swipe/drag arbitration must be designed before adding gesture handlers. |
| RTL | The tested rail uses negative scrollLeft for later periods. Dates/course IDs use direction isolation. | Navigate by academic period and measured element position, not assumptions about positive scrollLeft or LTR arrows. Preserve chronological order and isolated numbers. |
| Virtualization | Drop detection uses elementFromPoint and real mounted course/semester elements; source state changes cancel a drag. | Unmounting offscreen semesters or the dragged source can break drop targets, ordering and comparison. Partial rendering is a larger, separately tested project. |
| Overlays/focus | PlannerSidePanel and ImportDialog use visualViewport bounds, scroll-lock leases and focus restoration; underlying sheet becomes inert beneath a modal. Other overlays have separate implementations. | Reuse these protections and audit the whole stack. Do not independently mount two active modal focus traps. Filter-panel scroll locking deserves a targeted real-device check; source review alone does not establish a failure. |
| Browser Back | Route navigation uses history; local panels do not. Back with an open wishlist left the route. | A task stack can make Close/Back predictable. Avoid polluting history with each result or destination tile, and handle unsaved edits explicitly. |
| Safe areas/fixed UI | Desktop emulation reports no real notch/home-indicator inset. | Bottom bars need safe-area padding and reserved content space; final cards and confirmation buttons must stay reachable. |
| Keyboard | The 375×390 reduced-height editor stayed inside the viewport with a scrollable body and visible Save/Cancel. This was a stress resize, not a software keyboard. | Reuse viewport listeners, scroll focused inputs into the visible task, and collapse/hide bottom navigation while editing. Validate actual iOS/Android behavior. |

A mobile keyboard can shrink the **visual** viewport without equivalently shrinking layout. `visualViewport.height/offsetTop` and its events are relevant to the existing overlay strategy. [MDN: VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport).

Use safe-area environment variables for fixed chrome, with sensible fallbacks; emulation does not validate a real home indicator. [MDN: env()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env). Dynamic viewport units can follow browser chrome but may resize content during scrolling, so avoid forcing graph relayout on every small height change. [MDN: viewport lengths](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length).

Native panning and application dragging compete through touch-action and pointer cancellation; changing touch-action halfway through a gesture cannot reliably rescue the gesture. [MDN: touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action). Scroll containment can limit chaining between scroll containers, but must be applied deliberately so it does not trap ordinary page navigation. [MDN: overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior).

Styling-only work can improve empty regions, spacing, header wrapping, target areas and landscape rules. Search relocation, sheet-local bulk actions, coherent Back behavior and responsive shell navigation require component/state organization. A single-semester rendering model requires still deeper work around mounted drag targets and comparison.

## 10. Proposed design approaches

### Approach A — Minimal responsive improvements

Keep top route tabs, the horizontally scrolling planner and its existing task structure. Compact the brand, combine heading/context, keep search visible, reduce empty header/flag space, and group utilities. Keep list access visible, but make the full list collection explicit rather than relying on horizontal discovery. Enlarge hit areas through organization, not smaller type.

The conservative mockup keeps many controls and places its first course at **458px**. That is only about 42px earlier than the sampled initial 500px view; this is a useful warning that modest rearrangement alone has limited impact. Actual savings depend on which rows are combined and the current alternative strip. A still needs a specific landscape treatment.

Advantages: strongest continuity, shared components retained, comparatively small regression surface, low maintenance burden. Disadvantages: much of the stacked structure remains; long list launchers and repeated context still consume space. Complexity: low to medium, with component changes for list-local selection and feedback. Performance: likely neutral; fewer empty elements do not eliminate academic calculation costs. Risk: accidental loss of warnings/context while compacting, or target areas overlapping.

### Approach B — Mobile navigation and contextual workspace — recommended

A 52–56px brand/workspace header, compact progress/wishlist context, then one semester picker with Current. Search opens from a clearly labelled trigger or semester plus; no duplicate permanent search field. Keep a predominantly visible semester with an intentional neighbour cue and the existing board model. Semester plus/menu, alternative tabs, Compare and course Move remain local. Lists receive their own Add/selection/action area.

Use a grouped More sheet: **Studies and lists**; **Import, sharing and personal backup**; **Display, help and feedback**. Maintain a visible active-degree/year/filter indicator opening its configuration. Keep Undo immediate after a change, preferably in the active task. Storage failures and unresolved academic warnings remain prominent.

The visual candidate uses four bottom destinations: **תכנון / עץ קדמים / חיפוש / עוד**. Progress remains a compact cue above the workspace, rather than becoming a fifth permanent destination. Compare this with a top-only route switch plus search/More; use one system, not duplicated top and bottom navigation.

The standalone mockup starts courses around **290px**, with a **68px** bottom bar. Relative to the sampled initial 500px view, the geometric difference is about 210px at the top, or 142px after paying for that bar. A hypothetical additional 34px bottom safe area reduces that gain to about 108px. These are layout-budget estimates from a mockup of different content/state, **not measured gains in the application or student task performance**.

Bottom navigation improves reach for some one-handed users, but hand size and device size were not tested. It uses about 8% of 844px before additional inset, or about 12% with 34px extra. At 390px landscape height, 102px would consume 26%: use compact top navigation there. While a modal/search sheet or keyboard task is active, the bottom bar should be replaced/hidden within a clear task hierarchy. Reserve content padding so the final card is never behind the bar. Do not stack a bar, toast, keyboard accessory and sheet footer.

Advantages: meaningful workspace recovery without replacing academic features, clearer task context, reusable current search/picker/dialogs. Disadvantages: occasional utilities require another discovery step, and navigation needs a coherent transient-task model. Complexity: medium, mostly presentation/component work. Maintenance: one shared academic state and shared content components, with responsive shell composition. Performance: potentially less persistent DOM and fewer simultaneous panels, but mounting duplicate hidden desktop/mobile trees would negate this. Risks: hidden feature discovery, Back/focus regressions, safe-area/keyboard overlap and inadvertent comparison state loss.

### Approach C — Dedicated semester-focused mobile planning

Show one selected period as the main temporary workspace, with clear previous/next controls, a direct visual period selector and Current. A single list owns vertical scrolling. Add, select and arrange courses within that period; Move opens the existing picker for distant destinations. Comparison opens a dedicated wide temporary view and returns to the same period/alternative. Global navigation and academic state stay shared with desktop.

The mockup starts course content around **287px**, similar to B; C's main potential benefit is simpler navigation/scroll ownership, not a guaranteed additional height saving. Its value needs task testing. Swiping must be optional, and users need a visible way to understand neighbouring workload.

Advantages: strongest semester focus, room for full-width Hebrew titles, potentially fewer simultaneously mounted cards. Disadvantages: reduced overview, less direct dragging to adjacent periods, extra comparison transition, risk of losing track of workload across a year. Complexity: high. Maintenance: a separate presentation flow can share all academic logic, but still doubles the navigation/interaction cases requiring regression coverage. Performance: conditional benefit if rendering fewer semesters; caching, drag targets and comparison complicate this. Risks: unmounted drag source/targets, altered course order, lost scroll/focus state and a slower planning task despite a cleaner first impression.

## 11. Visual mockups

**These are standalone proposals, not screenshots of implemented changes.** They retain BranchQuest's purple palette, Heebo typography, Hebrew RTL, full course identifiers, status text, semester alternatives and visual destinations. The examples are schematic: they do not implement academic calculations or every field. The existing application's full dialogs would be reused.

![Approach A: compact top, conservative row retention](mockup-a.png)

![Approach B: contextual semester workspace and four-item navigation](mockup-b.png)

![Approach C: semester-focused navigator](mockup-c.png)

![Proposed mobile search sheet with retained destination](mockup-b-search.png)

![Proposed grouped More sheet](mockup-b-more.png)

![Proposed visual course-movement sheet](mockup-b-move.png)

The interactive comparison in the conversation demonstrates local search/More/Move placement and selection highlighting, including New semester. Its confirmations are labelled demonstrations and cannot change a plan. Some full screens are represented by placeholders; this is an information-architecture preview, not a replacement application.

Measured proposal geometry is in [mockup-measurements.json](mockup-measurements.json). Each contained example is approximately 390px wide and 748px high, whereas the principal current screenshots are 390×844. Compare the first-course offset rather than counting visible cards as if the test surfaces were identical.

The HTML report contains a current-screen annotation and a before/after visual budget, alongside the full original screenshots. No screenshot of the existing app was restyled to resemble a proposed implementation.

## 12. Functionality preservation analysis

Access legend: **Immediate** = directly visible at the relevant time; **+1** = one additional menu/sheet activation; **Context** = attached to the affected object; **Panel** = existing detail/review surface. This is the recommended B placement; A retains more current global controls, while C inherits the same panel contents but changes semester navigation/comparison entry.

| Feature to preserve | Recommended access | Protection and discoverability requirement |
| --- | --- | --- |
| Tree/planner navigation | Immediate | One route activation; restore view without academic mutation. |
| Full tree search | Immediate trigger → Panel | Label Search; retain All courses scope and outside-filter explanations. |
| Tree expand/collapse/restore/pan/zoom | Context + Immediate screen-scale zoom | Keep strong/concurrent distinctions, hidden-branch access and touch alternatives. |
| Added/marked courses and eligibility highlights | Context; lists +1 in More | Personal marking stays separate from academic status. Label display/highlight controls. |
| Global planner search | Immediate trigger → Panel | Additional opening replaces field focus; do not silently narrow the searchable catalog. |
| Semester-targeted addition | Context plus | Keep destination through repeated additions; new semester remains visibly selected. |
| All academic status choices | Panel | Planned, enrolled, completed, failed and exemption types retain compatibility rules. |
| Grades, decimal values, repeat attempts | Panel | Never hide a saved grade on its course; do not infer academic history from a move. |
| Credits, quantity, group assignment | Panel/advanced context | Retain overrides and calculations; label default versus recognized credits. |
| Weighted averages/calculation policy | Immediate summary → Panel | Preserve exclusions, partial-data caveats and non-official status. |
| Academic progress/missing requirements | Immediate cue → Panel | Keep groups, recognition allocation and warnings; not a decorative percentage alone. |
| Exemptions/recognition | Lists/More +1 → Panel | Preserve zero-credit recognition, credits, grades and prerequisite policy. Less discoverable if hidden; expose during onboarding and relevant tasks. |
| Wishlist | Immediate cue → Panel | List Add/selection/Move stay together; wishlist does not count as earned credit. |
| Unassigned/completed/review/archive | Lists +1 → Panel | Counts/status cues must explain unresolved items and retained history. |
| Alternative viewing and active arrangement | Context | Viewing never automatically activates an alternative. Active state remains textually explicit. |
| Alternative creation/duplication | Context menu | Keep empty/duplicate options, ordering and active protections. One additional local menu is acceptable. |
| Side-by-side comparison | Immediate in alternative strip → temporary view | Preserve wide browsing; C must retain a return to the original period/alternative. |
| Course Move and ordering | Immediate Move; drag handle | Keep picker, same-period alternatives, destination compatibility and order. Do not require drag. |
| Drag/drop and empty targets | Context | Keep native body scroll, edge scrolling, cancel, no writes until drop and stable mounted source. |
| Duplicate resolution | Panel at attempted mutation | Existing/new cards, grades/credits/history and explicit retention choice remain visible. No automatic dismissal or hidden overwrite. |
| Transcript import | More +1 → Panel | Existing parsing, preview, status/grade review and cancellation preserved. Empty-plan shortcut reduces discovery cost. |
| CheeseFork import | More +1 → Panel | Retain course matches/unknowns, semester destination, one-time import and upstream privacy explanation. |
| Whole-plan sharing | More +1 → Panel | Preserve selected semesters/lists, preview and public-versus-private distinction. |
| Selective/individual semester copying | Shared semester Context → Panel | Keep existing destination picker, original dates, auto-created semester indication and optional manual selection. |
| Three full-plan import policies | Panel | Add, replace selected planning and replace all planning remain distinct. Automatic missing-semester creation must not widen deletion scope. |
| Personal backups/recovery | More +1 → Panel | Keep local grades/history separate from public share. Recovery/storage errors remain visible immediately. |
| Undo, including imports | Immediate after mutation | Available inside active task or accessible global position; do not bury it under More. |
| Bulk move/complete/remove | Context selection + local action bar | Reuse one action component in semester/list; retain status restrictions, confirmation and Undo. |
| Semester clearing/completion | Semester menu → confirmation | Explicitly identify affected arrangement and preserve existing protections/grades. |
| Catalog, degree, faculty and filters | Active cue Immediate → Panel | Configuration can move +1, but scope and partial-catalog caveats remain visible. |
| Local persistence/existing records/privacy | Unchanged shared store | No migration required for layout. Do not create an independent mobile academic model. |
| Reset actions | More → separated confirmation | Explicit scope, backup/recovery and existing safeguards; never neighbouring ordinary Add without separation. |
| Light/dark, help, feedback | More +1 | Label themes; preserve route/accessibility and contrast. |

Actual synthetic single-semester copying added a new four-course arrangement: records went from 35 to 39 and arrangements from seven to eight. Completed/failed grade records and exemptions remained present; Undo returned to 35 records in both engines. Cancelling a duplicate attempt also left 35 records. These are targeted checks, not a substitute for every academic regression test before a future implementation.

The mobile report does not rerun the earlier full importer regression suite or claim that a future layout is already safe. The matrix above is an acceptance contract for that implementation.

## 13. Performance implications

**Observed benchmark method:** existing local production build, Chromium, 390×844, host CPU, no CPU/network throttle, five warmed samples per interaction. Timings start before the Playwright action and finish after readiness plus two animation frames. They include automation, possible automatic scrolling and frame scheduling. These are reproducible harness response times, **not phone CPU benchmarks, Core Web Vitals, pure React render times or field percentiles**. Reload samples use a warm browser cache, not a simulated mobile network. The larger fixture has 124 records across 14 arrangements; its DOM count was about 5,988 elements versus 1,333 for the representative fixture after navigation.

| Interaction | 35-record median, observed range (ms) | 124-record median, observed range (ms) |
| --- | --- | --- |
| Reload to planner cards | 1101 (1066–1169) | 1167 (1114–1533) |
| Planner → tree | 241 (170–264) | 263 (205–286) |
| Tree → planner | 228 (195–245) | 380 (312–411) |
| Open progress | 117 (114–132) | 133 (116–134) |
| Open search dropdown | 121 (112–123) | 158 (137–174) |
| Open Move destination picker | 194 (176–225) | 290 (267–309) |
| Open prerequisite warning | 162 (124–189) | 249 (186–258) |
| Switch viewed alternative | 178 (134–191) | Not present in fixture |

No uncaught page error occurred in the recorded performance/drag cases. Ordinary panel/search actions did not exhibit a multi-second freeze in these local tests. The larger planner incurred more work when mounting the route and destination picker. Five samples are too few for robust tail-latency claims, and a desktop host can mask low-end phone problems.

The touch drag committed zero academic-storage writes during pointer motion and one on a successful drop. Keep this separation. Native scroll/edge-scroll behavior was exercised, but frame-rate traces, thermal throttling, physical GPU behavior, pinch/pan latency and long-session memory were not measured. Do not claim sustained 60fps from these results.

A/B can reduce permanent controls and simultaneous overlay work, but moving a toolbar to the bottom by itself does not accelerate academic computation. Preserve memoized indexes/evaluators, lazy heavy import views, independent tree state, bounded search results and existing animation-frame drag updates. Mount one responsive shell, not hidden duplicate desktop and mobile planners. Search should mount on request and be reusable across global/semester entry points.

C could reduce rendered semesters, but only if its data/model work also remains shared and stable. Keep neighbouring drop targets and comparison contents mounted when needed; unmounting everything outside the current semester can make a visually fast view functionally worse. Measure before adopting virtualization. Do not repeatedly trigger graph layout on every browser-bar resize.

A future implementation should compare the same fixtures before/after, record renderer traces and long tasks on real hardware, and reject changes that recreate large academic calculations during each pointer move or scroll. Use the current measurements as a baseline, not an assertion that performance work is unnecessary. Raw samples: [drag-performance.json](drag-performance.json).

## 14. Accessibility considerations

**Touch targets:** the 390px planner has 43 intersecting controls with at least one dimension below 44px, including course controls further down the visible area; 11 have a dimension below 24px. Some are inline text/title controls or partly exposed neighbouring content. These counts flag review work; they are **not automatic counts of WCAG failures**. Sample rectangles: feedback 30×30, theme 32×34, toolbar icons 34×38, semester chips about 94×33, semester plus 36×38, drag handle about 23×28, and Move about 56×40. Improve effective hit areas and spacing, especially course/graph icons, without making content smaller.

WCAG 2.2's AA minimum is generally 24×24 CSS pixels with specified exceptions, including sufficient spacing and equivalent controls. A comfortable roughly 44×44 target is a stronger design objective, not the universal AA minimum. [W3C: Target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

**Readability and contrast:** planner summaries/statistics/notes often use 10px text and numbers around 11px; the search input was 16px. Long Hebrew titles wrap, which is preferable to removing the number or status. The sampled computed secondary-text colors had adequate contrast against the nearest opaque backgrounds: the ratios below are a small color sample, not a full contrast, opacity, zoom or accessibility audit.

| Sample text | Light contrast | Dark contrast |
| --- | --- | --- |
| Progress summary | 5.80:1 | 9.66:1 |
| Semester statistics | 5.15:1 | 10.13:1 |
| Course number | 5.80:1 | 9.66:1 |
| Bottom note | 5.50:1 | 10.84:1 |

Adequate color contrast does not make 10px text comfortable to read. Normal text generally needs at least 4.5:1 contrast under WCAG AA; inspect placeholders, disabled states, alerts, focus indicators and transformed graph text separately. [W3C: Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

**Hierarchy:** reserve strong emphasis for the task's confirmation/Add, keep navigation visibly distinct, use status labels alongside color, and keep prerequisite warnings close to the affected course. Do not make More an unlabelled hamburger or rely on a theme-colored dot to explain active filters. Label icon-only controls accessibly and retain visible labels for Search, Move, Lists and route switching.

**Modals and focus:** sampled nested planner layers correctly made the covered sheet inert. Escape returned to the browsing sheet, and the reduced-height editor kept Save/Cancel visible. Future changes must preserve initial focus, Tab/Shift+Tab containment, explicit Close/Cancel, return focus and a coherent announcement of save/error state. These are modal-dialog expectations; tree prerequisite popovers need their own non-modal interpretation. [W3C: Modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

**Navigation and motor access:** preserve the existing single-pointer Move picker and keyboard Enter-on-handle path alongside drag. WCAG's dragging requirement is about an alternative usable without dragging; keyboard support alone does not replace the single-pointer alternative. [W3C: Dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

Fixed bars/sheets must not entirely obscure keyboard focus. Reserve space below content and check the last destination, last course and focused grade field with browser chrome and keyboard visible. [W3C: Focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).

**RTL and zoom:** use logical spacing properties, retain direction-isolated dates/identifiers and intentional previous/next meanings. Test long titles at increased text size and 200% zoom. Do not use swipe-only routes or a graph-only path to course details. Screen-reader and physical-device testing remain outstanding; no accessibility certification is implied.

## 15. Comparison of proposed approaches

| Criterion | A: compact existing layout | B: mobile contextual shell | C: semester-focused planning |
| --- | --- | --- | --- |
| First-course offset in standalone mockup | 458px | 290px | 287px |
| Bottom chrome in candidate | None | 68px before any extra safe area | 68px before any extra safe area |
| Everyday navigation | Familiar top tabs/rails | One route system, selected period, contextual tasks | Selected period dominates, explicit transitions |
| Cross-period overview | Retained | Retained board/neighbour model | Reduced; must deliberately recover overview |
| Distant course move | Existing picker | Existing picker, clearer prominence | Picker becomes particularly important |
| Alternatives/comparison | Current wide group | Current logic in temporary comparison | Separate comparison workspace required |
| Discovery risk | Low; familiar controls | Medium; More/list organization needs labels and onboarding | Higher; overview and comparisons less obvious |
| Implementation/maintenance | Low–medium | Medium; responsive presentation controller | High; new navigation/rendering cases |
| Performance opportunity | Small | Small/moderate DOM and panel reduction | Potentially larger, conditional on rendering strategy |
| Main regression risk | Crowding persists or targets shrink | Back, focus, keyboard, safe areas and hidden utilities | Drag/drop targets, overview, comparison, persistence of view |
| Recommendation | Start with selected quick wins | Preferred direction; validate top-only versus bottom | Research/prototype only after B task testing |

A's height saving is modest in the conservative sketch; C does not automatically save more height than B. Choose based on task completion and preserved planning power, not the number of removed controls.

## 16. Prioritized recommendations

| Priority/category | Recommendation and access change | Expected benefit | Complexity | Risk/validation |
| --- | --- | --- | --- | --- |
| 1 · Quick | Fix wide-but-short responsive treatment; keep course workspace reachable in landscape. Controls reorganize, not disappear. | Addresses the worst measured first-view failure. | Low–medium | Test all landscape widths with touch, not width alone. |
| 2 · Quick | Remove truly empty flag space; compact repeated branding/heading without reducing text/targets. | Recovers space with little workflow change. | Low | Do not suppress actual warnings, active option or current-semester state. |
| 3 · Quick | Reveal current/last-viewed period initially; keep Current immediately accessible. | Avoids the observed initial navigation step. | Low–medium | Presentation state only; preserve chronology and explicit activation. |
| 4 · Quick | Enlarge effective touch targets for Move, plus, menu and graph icons; maintain full numbers. | Better precision without smaller text. | Low–medium | Avoid overlapping hit areas at 320px and transformed graph zoom. |
| 5 · Medium | Put selection and its action bar inside the open semester/list. Context access replaces the hidden global dependency. | Makes wishlist bulk movement coherent; removes forced panel close. | Medium | Reuse status restrictions, confirmation and Undo; avoid independent selections disagreeing. |
| 6 · Medium | Add destination breadcrumb and local saved/Undo feedback in contextual addition. | Clarifies where the course went and how to recover. | Medium | Do not duplicate notices or create another permanent row. |
| 7 · Medium | Reuse search in a dedicated mobile task surface; semester plus remains direct. | Recovers persistent row space and reduces task ambiguity. | Medium | Same scope, statuses, fields, warnings, duplicate flow and repeated-add behavior. |
| 8 · Medium | Group More into Studies/lists, Import/save/share, Display/help; keep active catalog/filter cue and warnings visible. | Reduces competing global controls while retaining discoverable homes. | Medium | Some utilities gain +1 activation; empty-plan onboarding and clear names required. |
| 9 · Medium | Align overlay navigation, return focus and Back behavior across existing panels. | Clearer task stack and cancellation. | Medium | Avoid losing unsaved fields, trapping focus, or unnecessary history entries. |
| 10 · Major | Prototype B with four-item bottom navigation and a top-only alternative. Keep progress as a compact cue. | Most promising workspace/reach balance. | Medium–high | Test keyboard, insets, last-card access, landscape and one-handed use. |
| 11 · Major | Research C single-period focus with explicit comparison and Move. | Potentially simpler scroll/navigation ownership. | High | Do not remove overview or unmount drag targets before an equivalent path is proven. |

Do not prioritize smaller fonts, more horizontal icon rails, an always-visible five-item bottom bar, or an academic-state rewrite. None is justified by the evidence.

## 17. Suggested implementation phases

1. **Agree on the mobile access map.** Review this report and B's top-only/bottom candidates. Use real students to confirm frequent tasks, import discovery and the need for cross-period overview. Decide which proposal to prototype; no application changes have been implemented here.
2. **Deliver bounded responsive improvements.** Address landscape, empty layout space, current-period presentation and hit areas. Keep the desktop arrangement and academic store stable. Compare the same viewport screenshots before/after.
3. **Repair task continuity with existing components.** Local selection/action bar, local feedback/Undo, reusable mobile search and a consistent overlay controller. Verify cancel/save/Back and duplicate layering before changing global navigation.
4. **Pilot the B shell.** Choose one route-navigation system based on task testing. Include a visible scope cue, safe-area layout and keyboard policy. Reuse existing course, progress, import, comparison and destination content.
5. **Run functional and performance gates.** All 12 student workflows, both themes, 320–430px, short/landscape, real iOS Safari and Android Chrome, hardware/software Back, screen readers and keyboard. Recheck status/grade/credit preservation, repeated imports, active alternatives, protected history, course order, Undo and local-storage failure paths. Compare representative/large fixtures and renderer traces with the baseline.
6. **Consider C separately.** Only if B still leaves a demonstrated planning problem. Prototype comparison, distant moves, empty periods and cancelled drags before considering reduced semester rendering. Do not combine it with an importer rewrite.

A future release decision should require understandable navigation, no lost functionality/data, and no material performance regression. This investigation does not authorize implementation or deployment.

## 18. Remaining uncertainties

- The phone URL/build you originally saw has not been supplied, so the comparison is to the latest local branch build, not verified production parity.
- No physical phone was available. Desktop WebKit is not iOS Safari, and desktop Chromium emulation is not Android Chrome. Browser chrome, notches/home indicators, real keyboards and text autosizing remain device checks.
- Software-keyboard stress was a viewport resize; it did not reproduce keyboard-induced visual/layout-viewport differences. Native file pickers and share sheets were not evaluated.
- Search, additions, movement, alternatives, progress, exemptions, duplicate cancellation, imports, shared copy/Undo, tree tools and route Back were exercised. Not every branch, error path, confirmation, bulk status combination or import policy was rerun in this mobile investigation.
- The CheeseFork preview used a deliberately intercepted synthetic Firestore response. Its UI was tested; current upstream availability/network behavior was not. Transcript parsing used a generated synthetic PDF, never a student's transcript. No external share was sent or published.
- Successful CDP touch dragging was demonstrated for a distant empty semester in Chromium. Follow-up wishlist/exemption drops into the visible current semester and Undo succeeded. Arbitrary distant paths from those lists, alternatives, pinch/scroll conflicts and physical WebKit dragging need further testing.
- Performance samples are local, warmed, few, and include automation overhead. No mobile network, low-end CPU, FPS/long-task trace, thermal or memory study is claimed.
- Contrast checks cover selected computed colors; screen readers, zoomed layouts, every placeholder/state and formal WCAG conformance were not audited.
- Frequency and one-handed-reach judgements need actual student validation. Mockup space budgets are measured proposal geometry, not demonstrated usability or performance improvements. The mockups omit detailed academic forms because the proposal is to reuse the existing forms.
- No source-code implementation, migration, deployment or data cleanup was performed. The original unrelated dirty files were left alone. A tracked-file integrity check accompanies this report.

Evidence files: [layout measurements](measurements.json), [main workflows](workflows.json), [completed tree workflows](tree-workflows.json), [copy/duplicate/contrast checks](final-checks.json), [drag and performance](drag-performance.json), [proposal geometry](mockup-measurements.json), [annotated screenshot](annotated-current.png), [integrity verification](integrity.json). Screenshots are under the adjacent screenshots directory. All academic values shown are fictional fixtures.
