# Academic averages and duplicate course placements — implementation report

Reviewed and implemented 8 December 2026 in Course Tree / BranchQuest. No commit, push, merge or deployment was performed. This work preserves the already pending advanced-sharing implementation on `feature/degree-planner-ux-sharing`.

1. **Confirmed cause and scope of reproduction.** The cumulative estimator grouped ordinary course records by canonical course and chose the latest *visible semester* before excluding missing grades. Consequently, a later ungraded completed/failed record could suppress an earlier numerical result. Moving a graded record past another occurrence could also change which attempt was selected, even though its academic information had not changed. Genuine same-term disagreements caused the whole course to be omitted. The semester calculator separately allowed differing duplicate grades to contribute as separate rows. These were selection and placement issues; the original weighted fraction already excluded missing numerical grades.

The supplied compact link contains arrangement structure and optional exemption types, with no original numerical grades or original semester academic statuses. It was decoded and tested as such. The failure was reproduced using controlled records rather than treating the link as a complete private transcript. The investigation did **not** reproduce irreversible grade corruption or stale memoization after a move back to exactly the starting state: the old controlled calculation returned to its old starting value. It did reproduce incorrect suppression and movement-dependent selection, which are fixed below. Matching a particular official transcript average remains outside what the public link can establish.

2. **Exact records contributing before and after.** This controlled example uses a four-credit reference course, a three-credit Combinatorics course, and an ungraded three-credit Numerical course. All terms are active; the year is the start of the academic year. The failed attempt awards zero degree credits but retains the course's three-credit grade weight.

| Course ID | Academic record ID | Status | Grade | Grade weight | Original assignment | Before, at rest | After, at rest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `00000001` | `a90` | completed | 90 | 4 | winter 2025–2026 | included: 360 / 4 | included: 360 / 4 |
| `02340141` | `failed-47` | failed | 47 | 3 | winter 2025–2026 | excluded: later ungraded occurrence selected | included: 141 / 3 |
| `02340141` | `later` | completed | missing | 3 | spring 2025–2026 | selected, then omitted for missing grade | excluded before attempt selection |
| `02340125` | `numeric-ungraded` | completed | missing | 3 | spring 2025–2026 | excluded: missing grade | excluded: missing grade |

Before: numerator **360**, denominator **4**, average **90.0**. After: numerator **501**, denominator **7**, average **71.6**. No zero grade is invented for either ungraded record. See the [complete controlled record audit](performance/academic-average-record-audit-2026-12-08.json) for record IDs, statuses, locations, weights, included flags, reasons, numerator contributions and denominator contributions before and after each movement, including a second scenario with a genuine later grade of 85. `academicAverageAudit` supplies the same diagnostic locally on demand; it is absent from public shares and analytics.

3. **Investigation of other suspected causes.** Course matching uses the normalized course index and supported historical aliases, rather than names or displayed number strings. Grade selection is separate from `creditedEntries`, which continues to prevent duplicate degree credit. The drag reducer moves the existing record ID, preserves grade/status/credits and changes its placement; it does not create a second record while dragging. The memoized average snapshot depends on academic state and the course index, so committed edits invalidate it. Reordering does not choose the first, last or highest differing grade. Inactive arrangements are filtered independently of the exemption-recognition policy used by degree progress. Graded failures use a positive explicit weight or the catalog weight even when their earned credit is zero.

4. **Final calculation policy.** Each estimate uses `sum(grade × applicable positive weight × eligible quantity) / sum(the same weights × the same quantities)`. A missing grade, missing/nonpositive weight, planned or enrolled record, wishlist item, or archived recovery record contributes neither numerator nor denominator. A numerical **0** remains a real grade. When nothing qualifies, both cumulative and exemption averages display a dash.

| Estimate | Eligible records and selection |
| --- | --- |
| Semester | Eligible completed/failed numerical records assigned to that arrangement; exemptions retain their established exclusion. An ordinary course is counted once. Unresolved differing numerical duplicates are omitted pending review. Moving a record changes its assigned semester mean; moving back restores the former means. |
| Cumulative | Directly selected eligible records from active arrangements and applicable independent records, including graded credit exemptions. It is never an average of semester averages. For ordinary subjects, use the latest recorded eligible graded attempt; a later ungraded or zero-weight occurrence cannot suppress it. |
| Exemptions | Only numerical `exempt-credit` records with positive applicable awarded/catalog weight. Zero-credit exemptions and ungraded exemptions are excluded. Use the same canonical, ambiguity and supported-quantity policy as the cumulative estimate. |

An explicit credit award overrides the catalog default. An explicitly zero-credit award does not contribute degree credit or grade weight. The established catalog default for a credit-bearing exemption with no override is preserved. Changing grades, credits or statuses updates the memoized snapshot. These are **locally calculated estimates**, and the UI continues to say they are not official Technion averages.

5. **Retakes, chronology and official rules.** Ordinary failed and passing attempts remain separate legitimate records across different semesters. A later *eligible numerical result* governs the local cumulative estimate, even if lower. An ungraded later registration does not erase an earlier numerical grade. Different undated competing grades or unresolved differing grades in the same recorded term are disclosed as ambiguous and excluded rather than guessed. Identical grade copies contribute once for an ordinary course. Known transcript provenance remains distinct meaningful information.

`attemptSemester`, then `sourceSemester`, supplies explicit chronology. An older ordinary record without either falls back to its original semester; a visual move or semester-date edit pins that original term before changing placement. The course editor allows correction of the attempt term independently of the board. An exemption with no recorded source remains undated when moved between its independent list and a visible semester. Changing an alternative legitimately changes which placements are eligible for averages.

The [2026–2027 Technion undergraduate regulations, §§2.3.1–2.3.2](https://ugportal.technion.ac.il/wp-content/uploads/2026/10/%D7%A7%D7%98%D7%9C%D7%95%D7%92-%D7%9C%D7%99%D7%9E%D7%95%D7%93%D7%99%D7%9D-%D7%AA%D7%A9%D7%A4%D7%96-2026.2027.pdf#page=34) distinguish numerical passing/failing results, binary results and exemption credit awards. [§3.1.3](https://ugportal.technion.ac.il/wp-content/uploads/2026/10/%D7%A7%D7%98%D7%9C%D7%95%D7%92-%D7%9C%D7%99%D7%9E%D7%95%D7%93%D7%99%D7%9D-%D7%AA%D7%A9%D7%A4%D7%96-2026.2027.pdf#page=35) makes the latest retake result significant. BranchQuest does not have exam dates, all special inclusion flags or authoritative same-term exam ordering. Its term-based selection and requested graded-exemption inclusion remain an explicitly local policy.

Supported repeatable subjects retain their whitelist and bounded quantity rules. Distinct manual repeatable registrations can contribute within one semester; moving one preserves its contribution. Identical copies with the same transcript source and grade are not additional awards. The cumulative quantity cap is allocated by recorded terms. If different same-term grades compete beyond the remaining cap, that term is ambiguous instead of using array order to choose grades. Credit accounting remains independent.

6. **Application-wide duplicate prevention.** A central `prepareAcademicMutation` guard runs before application academic commits. It indexes visible semester placements by **arrangement ID + canonical course ID**, excluding supported repeatable subjects and archived history. Therefore different terms and mutually exclusive alternatives remain valid. A change affecting an ordinary occupied slot requires review. An unchanged existing conflict does not block unrelated work or course reordering.

| Entry point | Handling |
| --- | --- |
| Search/catalog additions and the academic editor | Central guard before `put` saves |
| Drag/drop, editor moves, wishlist moves and exemption moves | Central guard before any move is saved |
| Transcript and CheeseFork imports | Consolidated review before their candidate state is committed; transcript source chronology and identical reimport matching are preserved. Independent exemption-award disagreements retain the established non-overwriting warning rather than creating a semester placement |
| Shared degree plans, individual semesters and public files | Existing selective/idempotent importer plus the common guard; standalone preview also checks before its direct storage commit |
| Semester duplication/date editing | Copied/affected placements are checked; existing alternatives remain separate arrangements |
| Personal backup import | Meaningfully differing grades/provenance are retained for review; identical archived results are not silently resurrected |
| Saved data restoration | Existing conflicts are preserved and surfaced for review; no destructive automatic cleanup |

Genuinely identical new placements are skipped with concise feedback. For an identical move, the source is retained and no second destination placement is created. An identical graded addition also makes no storage-version-only write. Different grades, statuses, awards or provenance are not treated as identical.

7. **Conflict dialog and transaction behavior.** The compact dialog compares full canonical course number/name, status, numerical grade or dash, credit award, grade weight, exemption recognition and relevant origin/allocation/quantity information. A single existing-versus-incoming conflict offers **שמירת הקורס הקיים**, **החלפה בקורס החדש** and **ביטול**. Keep or Cancel leaves the saved plan and the incoming course's original location unchanged. Replacement moves the incoming record with its identity and academic data intact. Bulk conflicts appear together, with one selected placement per group and one confirmation.

Displaced records are retained with `archived: true` in **היסטוריה לשחזור**, including their IDs, grades, statuses, locations, awards and provenance. The dialog explicitly says these recovery records are excluded from calculations until restored. A personal backup can be downloaded before confirmation. No academic write occurs while reviewing or dragging. A confirmed replacement is one coherent write and one Undo operation. A failed save keeps the previous plan/history and supports retry. A stale confirmation refreshes local state rather than overwriting an independent update. Import dialogs do not claim their counts were saved while a conflict is still awaiting a decision.

8. **Existing duplicates and recovery.** Existing ordinary duplicate placements are not removed on load, including exact-looking historical rows. A warning and **בדיקת כפילויות** open the same consolidated review. Selecting a visible placement retains displaced records in the persistent recovery drawer. Records can be edited there or explicitly restored; restoration goes through conflict checks again. Private backups retain recovery history. Undo restores the exact pre-resolution state within the existing bounded session history; persistent recovery history survives refresh. No reset or transcript reimport is required.

New attempt/recovery metadata uses private **academic storage version 3**. The updated decoder reads versions 1, 2 and 3. Older builds that understand only 1/2 reject the newer state and preserve its raw storage instead of stripping the history flag and reactivating archived grades. That rejection was checked against the exact pre-task decoder. Plans with no new metadata retain the existing schema until needed. Public compact-link v3 and public JSON formats are separate version namespaces and remain unchanged; private attempt/history fields, grades, personal credit awards and both averages are excluded from shares and analytics.

9. **Preserved functionality.** Different-semester retakes, alternative arrangements, repeatable quantities, recognition of named exemptions, tree prerequisites, academic progress, wishlist, Undo, local persistence, backup import, and the pending selective-sharing improvements remain supported. Shared-copy scopes and recipient personal-record protection remain in force. The drag backend is unchanged. Duplicate lookup and derived averages run on committed state/index changes, rather than on drag pointer events. No new dependencies, pages, backend or redesign were introduced. Light/dark and mobile layouts retain the existing styles; four new dialog contrast/width scenarios pass down to 320 px, and desktop/mobile screenshots were visually inspected. The eight unrelated pre-existing audit/data edits and both dependency manifests were verified unchanged from the start of this task.

10. **Before-and-after examples.** Values below use the controlled four-credit course at 90 plus the three-credit repeated course.

| Scenario | Old cumulative mean | Corrected local mean |
| --- | --- | --- |
| Failed 47 in winter, later ungraded completion in spring | 90.0: the failure was suppressed | 71.6 = 501 / 7 |
| Move that 47 into summer, changing no academic data | 71.6: visible chronology changed selection | 71.6 |
| Move it back to winter | 90.0 again | 71.6 |
| Genuine later numerical result 85 in spring | 87.9 = 615 / 7 | 87.9 |
| Move the earlier failed 47 past that graded result | 71.6: older attempt incorrectly became latest | 87.9: original attempt chronology retained |

For the separate missing-grade example, four credits at 90 plus three credits without a grade gives **90.0**, not a seven-credit denominator. Giving the ungraded course 100 gives **94.3**; giving it 77 gives **84.4**. That change is expected. Whether a newly entered grade increases or decreases any particular student's average depends on the other eligible grades and weights.

11. **Verification and performance.** All **574 unit tests pass**, including 35 new calculation/duplicate regressions and the deliberately updated older missing-retake expectation. The broad browser run passed **236 Chromium cases**; the final focused run passed **82 Chromium cases**, overlapping the broad suite and covering final guard/dialog details, all new scenarios, averages, imports and advanced sharing. **26 WebKit cases** pass. Large real-data plans additionally pass **2 Chromium desktop/touch drag cases** and **1 WebKit pointer case**. These include zero writes during dragging and one on drop, identity/grade/status preservation, refresh, cancellation, exact Undo, failed-save retry, stale state, source aliases, private exports, public legacy/v3 imports, and saved preferences. The TypeScript production build and public/private-preview SEO, canonical, indexability, JSON-LD/CSP and first-paint artifact checks pass. The existing PDF chunk-size warning remains.

Local Node v22.23.3 timings use 120 warmed samples and a normalized index of 2761 real course records. Values are **median / p95 milliseconds**. The 3,000-record fixture includes legitimate retakes across different arrangements and was checked to contain exactly 3,000 records.

| Academic records | Previous both averages | Corrected both averages | Placement lookup | Move reducer + conflict guard |
| --- | --- | --- | --- | --- |
| 124 | 0.31 / 0.92 | 0.30 / 0.90 | 0.09 / 0.12 | 0.51 / 1.18 |
| 3000 | 11.04 / 13.82 | 10.01 / 12.62 | 4.63 / 6.33 | 22.64 / 30.04 |

The browser drag fixture uses 120 real-data courses across 18 semesters. Frame intervals below are local headless measurements, not device guarantees.

| Browser/input | Median interval, ms | p95 interval, ms | Academic writes on drop |
| --- | --- | --- | --- |
| Chromium desktop | 16.7 | 33.4 | 1 |
| Chromium touch | 16.7 | 16.8 | 1 |
| WebKit desktop | 155.0 | 334.0 | 1 |

See [machine-readable verification and performance results](performance/academic-average-fix-metrics-2026-12-08.json). Headless WebKit remains slower under this stress fixture; correctness and persistence pass. None of these timings certifies physical-phone performance.

12. **Remaining calculation limits.** The app cannot reconstruct same-term exam order, unknown historical chronology, official special grade-inclusion decisions or the complete original transcript from a public arrangement link. Ambiguous graded attempts remain visibly disclosed and need a deliberate choice or chronology correction. The requested graded-exemption policy is local. Archived recovery rows count toward the existing storage/record limits; they are not automatically purged. Undo retains its existing session bound and is not promised after a full reload. Persistent recovery history and personal backups remain available. Concurrent storage can still change after a last-moment check because browser local storage offers no multi-tab transaction lock. These calculations do not certify an official Technion GPA.
