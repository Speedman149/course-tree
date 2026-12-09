# Planner visual redesign — implementation report

Implemented 9 December 2026. The redesign covers the five phases in the implementation brief. It runs locally in the existing React, TypeScript and Vite application. No commit, push, merge or deployment was performed.

## Result

The planner now uses course cards, semester tiles and contextual panels for the main decisions. The academic model, calculation engine, catalog data, storage format and sharing codec are preserved. Existing history, optional grades, personal credit overrides and exemption distinctions remain available.

The screenshots below use synthetic academic records with public course identifiers. They contain no real student's plan or grades.

![Desktop planner](visual-redesign/board-1440-light.png)

## Visual and interaction changes

| Area | Implemented behavior |
| --- | --- |
| Duplicate courses | The existing and incoming records appear as separate cards. Each card owns its Keep/Use action. Grade, credit and destination differences are visible beside the decision. Multiple conflicts require a choice in every group. Consequential replacements keep their final confirmation and Undo. |
| Destination selection | One reusable picker groups lightweight semester tiles by period. Tiles show arrangement, current contents, count, credits, active state and selected destination. Wishlist, exemptions and unassigned destinations appear only when valid for the selected status. A new semester can be created within the operation. |
| Adding courses | Every semester has a prominent header plus and empty semesters have an add action. Contextual search keeps the semester selected and remains available for consecutive additions. The add dialog shows its destination and a Change action. |
| Academic record before adding | A compact status strip includes planned, enrolled, completed, failed, exemption with credit and exemption without credit. Grade and credit fields appear where relevant. Switching status preserves entered values while enforcing compatible destinations. |
| Course cards | Board, list, duplicate, course details and shared preview use a common visual shell. Course number, title, credits, faculty color and status retain a consistent hierarchy. Editable records expose Edit and Move; read-only cards omit editing controls. |
| Semester headers | Period and arrangement identity lead, followed by compact totals and status. Add is prominent. Current-period selection and destructive or less frequent actions remain available in their menu. |
| Wishlist and exemptions | Persistent launchers open searchable card panels beside the desktop board and sheets on mobile. Exemption type, approved credits and optional grades remain visible. The wishlist supports drag, an explicit Move action and bulk selection. |
| Other academic lists | Unassigned, completed and review records use the same panel pattern, with counts, search for long lists and meaningful empty states. They are no longer a long stack of expanded content below the board. |
| Progress | A compact summary opens a detailed panel with the original requirement groups, recognition details, remaining requirements and unofficial averages. Earned and projected credit remain separate. Percentages are shown only where a reliable target exists. |
| Alternatives | One period groups its arrangements as tabs. Viewing an arrangement changes presentation only. Activation is a separate explicit action and warns when history is involved. Comparison shows multiple arrangements on request. Empty and duplicate alternatives remain separate actions. |
| Prerequisites | Nested visual AND/OR groups and concurrent conditions preserve the source expression. Saved-record evidence shows the actual status and period, using the existing evaluator. Warnings offer course details/add and prerequisite-tree actions. Projected fulfillment remains labeled as projected. |
| Bulk actions | Explicit card selection offers Move, Complete and Remove. One action creates one academic transaction and one Undo snapshot. Completion excludes archived attempts and preserves their grades. Existing history protections and duplicate resolution remain in the transaction pipeline. |
| Sharing | Public share, private backup and import are separate tasks. Semester tiles support visual selection, with optional wishlist/exemption sections and a visible privacy summary. Public previews use consistent read-only cards. |
| Selective copy | Users select source semesters visually, choose recipient periods and exact arrangements, and review additions, skips and removals. Replacing planned records retains explicit scope and confirmation; personal history remains protected. |
| Imports | Transcript previews group by source semester; CheeseFork selection uses recognizable course rows and visual target semesters. Summaries distinguish selected rows from actual additions. Existing parsing, validation and personal-backup formats remain unchanged. |

### Workflow comparison

The benefit is primarily recognition, placement and continuity. It is not a universal reduction in clicks.

- **Add from a semester:** the old plus → search → course → Add flow already preselected the semester. That remains true. The new tray makes the target visible, stays open after adding, and supports the next course without reopening search.
- **Move:** a dedicated Move action opens the spatial picker directly. Full academic editing remains a separate option.
- **Global add:** a visual tile replaces a destination dropdown. The number of academic decisions is similar, but the user can recognize the semester and its contents.
- **Resolve a duplicate:** the action now belongs to the record being kept. Replacements involving meaningful history deliberately retain an extra confirmation.
- **Inspect progress or a list:** a launcher opens the relevant panel without expanding a large permanent section. Desktop users can continue working on the board; mobile users close the sheet to return to it.
- **Compare alternatives:** viewing no longer implies activation. A separate comparison action deliberately mounts the additional boards.

![Duplicate record decision](visual-redesign/duplicate-desktop.png)

![Visual destination picker](visual-redesign/destination-1440-light.png)

![Alternative comparison](visual-redesign/comparison-desktop.png)

![Wishlist beside the board](visual-redesign/wishlist-desktop.png)

![Detailed progress panel](visual-redesign/progress-desktop.png)

## Mobile, accessibility and visual identity

The existing Hebrew RTL direction, faculty colors, BranchQuest typography and light/dark tokens are retained. Numbers and course identifiers use explicit bidirectional isolation. Icons supplement readable text; selection, academic status and warnings do not depend on color alone.

Mobile uses a compact heading/toolbar, optional search filters, a semester navigator and responsive sheets. The first board card moves upward by reducing permanent controls and explanatory copy. Destination tiles wrap at narrow widths. Sheets respect the visual viewport and safe areas, contain keyboard focus, and restore focus on close. Nested overlays share a scroll-lock lease so closing a dialog cannot leave the page locked. Menus retain outside-click and Escape dismissal. Reduced-motion preferences disable decorative transitions.

Drag and drop retains the existing backend. Horizontal snapping is disabled during a drag so it does not fight edge scrolling. A mobile wishlist drag exposes the board without unmounting the source. Explicit Move provides the same destination operation without requiring a gesture.

![390px planner, light](visual-redesign/board-390-light.png)

![390px destination picker, light](visual-redesign/destination-390-light.png)

![320px planner, dark](visual-redesign/board-320-dark.png)

![320px destination picker, dark](visual-redesign/destination-320-dark.png)

## Architecture and data protections

`PlannerCourseCard` supplies the shared visual shell. `PlannerEntryCard` adds a stable memo boundary around real academic entries. `PlannerDestinationPicker` and `SemesterTile` serve add, edit, move, copy and share flows. `PlannerMoveDialog`, `PlannerSidePanel`, `PlannerPrerequisites` and `ImportChangeSummary` isolate the new interactions. `PlannerSemesterNavigation` owns its scroll-position state so navigation highlighting does not rerender the course boards. `planner-presentation.ts` contains presentation grouping, compatible destination intersections and guarded bulk transformations; it delegates academic rules to the existing helpers. `overlay-scroll.ts` coordinates nested overlays. Styling lives in `planner-visual.css` and uses existing tokens.

Inactive boards are not mounted by default, closed panels are not rendered, and destination previews contain only a small number of miniature rows. The original shared eligibility snapshots, drag provider, academic mutation preparation, persistence and Undo mechanisms remain in use. Public preview cards do not mount the planner editor, drag provider or academic evaluation engine.

There is no academic schema migration, new dependency, backend, authentication system or tracking flow. Viewing preferences use a separate validated session-storage key, `branchquest.planner.viewed`; they never update the academic plan. Comparison resets after refresh. Academic activation persists through the existing store.

The protected-file hash check covers the course/catalog datasets, manifests, academic types and store, average and eligibility engines, conflict preparation, import/transfer/codec/parsing modules, and drag provider. All 15 must match the baseline. Browser QA uses fresh isolated contexts and synthetic records; the user's saved browser plan is not reset or edited.

## Performance measurements

The primary comparison uses the original UI and redesigned UI as **production builds**, served locally with the same installed Chromium 156.0.8078.4, at 1440 × 1000. Both receive the same real-course fixture: 132 academic records and 15 arrangements. Each interaction has seven warmed samples, with no other browser test runner active. Times include browser automation input, rendering and two animation frames; they are not pure React execution times or physical-phone promises. Timing preceded the final tile-text containment CSS correction; the viewport and tile-geometry checks were repeated afterward.

| Interaction | Before (ms) | After (ms) | Change (ms) |
| --- | ---: | ---: | ---: |
| Planner reload | 1286.0 | 1154.3 | -131.7 |
| Course details | 164.2 | 178.7 | +14.5 |
| Destination editor / visual Move picker | 376.1 | 285.9 | -90.2 |
| Prerequisite warning | 173.4 | 202.3 | +28.9 |
| Wishlist list / card panel | 117.8 | 143.6 | +25.8 |
| Detailed progress | 100.6 | 95.7 | -4.9 |
| Planner → tree | 186.2 | 217.0 | +30.8 |
| Tree → planner | 190.3 | 244.7 | +54.4 |
| Add course commit | 179.2 | 166.1 | -13.1 |
| Shared-plan import commit | 1048.6 | 995.3 | -53.3 |

Lower values are better. These are medians from a small local sample. The raw sample arrays and observed tails are in [performance.json](visual-redesign/performance.json); with seven interaction samples, the recorded 95th percentile is the largest observed sample.

The redesign is **not uniformly faster**. Richer course details, warning evidence, card panels and board navigation add some rendering cost. The largest median increase here is returning to the planner: **+54.4 ms**. The largest observed new warning-opening sample was **564.2 ms**, against a 202.3 ms median. That warning tail and the richer board/card mount remain the first places to profile further. This fixture did not reproduce the previous multi-second warning or route-switch freezes. The destination comparison follows the same task but uses the old full editor versus the new dedicated Move picker; it is not a comparison of identical dialogs.

Viewing an alternative, without activation, took **127.7 ms** at the median in the new interface. Closed panels and inactive arrangements remain unmounted; the seeded board mounted **108 cards before and 100 after**. On the same 390 × 844 fixture, the first card moved from **616.8 px to 547.2 px** below the viewport top, about 70 px higher, with no page-level horizontal overflow in either version.

Drag frame intervals stayed at **16.7 ms median / 16.8 ms 95th percentile** before and after. Both measurements recorded **zero academic writes during movement and one after drop**. The separate 120-course, 18-semester desktop/touch stress regressions also passed: 16.7 ms median and 16.8 ms 95th percentile, with occasional maximum frames of 99.9 ms desktop and 83.3 ms touch. This does not imply every frame is perfect.

After forced garbage collection, retained heap increased by about **0.36 MiB before and 0.26 MiB after** over 20 open/close cycles. This short probe is not a long-term leak proof. Both before/after runs recorded zero page errors. Nested scroll-lock cleanup also has direct unit coverage.

Development builds were measured separately: tree-to-planner was 341.0 → 475.6 ms, illustrating the larger development-mode rendering cost. [development-performance.json](visual-redesign/development-performance.json) preserves those results rather than mixing them with production timings. Profiling pointed to React/DOM work; the protected academic engines remain byte-for-byte unchanged. Navigation highlighting was isolated into its own component to avoid rerendering the board when scroll position changes.


## Verification

| Check | Result |
| --- | --- |
| Unit and data suite | **582 passed; 0 failed; 0 skipped.** |
| Production build | TypeScript, Vite and SEO artifact checks passed. Four public pages, private preview/noindex, canonical metadata, CSP/JSON-LD, sitemap, robots and 404 checks passed. |
| Broad Chromium sweep | **423 scenarios executed.** Its initial 407 passes and 16 failures were followed by targeted corrections and passing verification of every failed scenario. |
| Final focused Chromium coverage | **44 focused scenarios resolved across final runs.** The last 44-case run passed 43; its remaining search-field selector was corrected, then all **27 new UI/history scenarios passed** on the final production build. |
| WebKit | The same **27 UI/history scenarios passed**, including touch, narrow viewports and nested-overlay navigation. No skipped scenarios. |
| Cold refresh | The previously failing development case passed on a fresh current-source server with its original timeouts, as did the original UI baseline. The other seven cold-refresh cases passed in the broad sweep. |
| Final viewport polish | After the tile containment correction, **6 Chromium and 6 WebKit viewport scenarios passed**. A separate real-course check confirmed every miniature course row stays inside its semester tile. |
| Academic/data protection | **15 / 15 protected file hashes unchanged.** |
| Screenshots | Ten screenshots regenerated from the final production build and visually inspected; zero page errors. Entrance animations were finished before capture. |

Coverage includes contextual and consecutive additions; all six pre-add statuses; grades and personal credits; allowed and forbidden destinations; new semesters; single and batch conflicts; cancellation and Undo; archived failures and repeated attempts; inactive alternatives and explicit activation; visual AND/OR/concurrent prerequisites; requirement totals and unofficial averages; atomic bulk moves/completion/removal; wishlist/exemptions; private backups; public preview privacy; selective copying and replacement scopes; transcript and CheeseFork previews; drag and explicit Move; keyboard focus; RTL; light/dark contrast; 320/390/1440 layouts; and nested mobile overlays.

Legacy tests were adapted to the real new controls and to deliberately reopen a viewed alternative after refresh. Academic, privacy and history assertions were retained. A regression reproduced during implementation—bulk completion changing an archived failed attempt—was fixed with an explicit archive guard and checked with its original grade of 47.

The final polish was verified with focused reruns, not another single uninterrupted 424-case full sweep. [verification.json](visual-redesign/verification.json) records the run counts and protected-file results. The browser checks use isolated synthetic plans and do not clear or alter the user's browser data.


## Deliberate choices and remaining limits

- Dense prerequisite expressions remain nested AND/OR groups rather than a new general-purpose diagram engine. This preserves logic and keeps opening warnings inexpensive.
- Public previews share course identity and styling, while staying read-only and avoiding the editable planner bundle.
- Multi-source transcript imports group by their original semesters; they do not imply that every selected record belongs in one target semester.
- Lists with long content scroll inside the panel. Full window virtualization was not introduced for this update.
- Averages remain local, unofficial calculations. This update does not claim official academic certification or invent credit toward unknown requirement targets.
- Cross-tab persistence retains the existing storage behavior; no new synchronization protocol was introduced.
- Automated browser viewport, touch and contrast checks do not constitute physical-device testing or a formal whole-site accessibility certification.
- The existing large PDF-library bundle advisory remains. PDF code is still lazy loaded.

Nothing has been deployed automatically.
