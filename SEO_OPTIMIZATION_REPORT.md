# BranchQuest — Conservative SEO release review

Review date: **2026-12-03 (Asia/Jerusalem)**. This review supersedes the earlier optimization proposal. Its objective is to preserve existing organic-search progress, with no new optimization campaign, pages, dependencies or deployment.

## Release assessment

Keep the small accessibility/consistency fixes and useful About guidance. Restore the production metadata, structured data/security policy and social previews. The application remains an interactive tool on the homepage, with an independently indexable About guide.

**Verdict: SAFE TO DEPLOY — the reduced, reviewed candidate, once committed and built in the normal Production environment.** This is a code/release-safety assessment, not a ranking guarantee. Verification was completed on the local patch on `feature/seo-optimization` before its separately authorized commit/push. Publication of the branch is separate from approval to merge or deploy Production.

## Actual production baseline and rollback target

**Verified production commit:** `1b144b4eb476789ea5015a03f32eed90399c63c8`

[Production source commit](https://github.com/Speedman149/course-tree/commit/1b144b4eb476789ea5015a03f32eed90399c63c8) is the merge of PR #9, the transcript/tree-tools feature.

Evidence collected during this review:

- The public production bundle [`FeedbackPage-JPzLKS2m.js`](https://branchquest.app/assets/FeedbackPage-JPzLKS2m.js) embeds that complete build commit ID. The live initial application imports the application bundle referencing this feedback chunk.
- A read-only GitHub API check and `git fetch --no-tags origin main` confirmed current remote `main` at the same SHA. No merge occurred.
- `git diff origin/main HEAD` is empty. Committed branch base `b6845bb` and production merge `1b144b4` share tree `9a06be1c71ce962469f90f6fa717bf8de695868e`.
- Live metadata, JSON-LD, CSP, social image and favicon match the retained candidate exactly. The Vercel request identifier is not treated as a deployment ID.

The local `main` branch was stale at `071d6dc`. **Do not use that stale local branch as the rollback baseline.** Use the verified full SHA above.

## Changes kept and reverted

| Area | Conservative decision | Reason |
| --- | --- | --- |
| Homepage title/description | Restored exactly to current production | Preserve working keyword/snippet signals; there is no query-level evidence justifying a rewrite now. |
| About title/description | Restored exactly to production | Preserve its existing course-tree and study-planning relevance and independently successful indexing. |
| WebSite JSON-LD and CSP | Restored exactly to production | Existing markup is accurate. The proposed WebApplication expansion was optional and introduced additional rich-result eligibility considerations without demonstrated need. No new application/rating/offer claims remain. |
| Social image, SVG and alt text | Restored exactly to production | The existing preview works; a visual/text refresh is unnecessary for this release. |
| Persistent homepage H1 | Kept | The previous sole H1 was inside the sidebar hidden on mobile. The existing map heading now supplies one visible H1, shared by initial HTML and the hydrated application. Original sidebar branding remains styled as before. |
| Loading view | Kept the removal of temporary promotional text and matched layer controls | Loading remains a functional status view. The real heading remains present before/after hydration. The disabled initial layer controls match controls already live in production. |
| About guide | Kept useful sections and native topic links | It explains actual workflows and limitations, complementing the homepage tool. The production opening paragraph and English explanation were restored to preserve existing context and keywords. |
| About section restoration | Kept | Direct guide/privacy anchors survive hydration without losing course context. |
| Guide styling | Kept scoped reading width/spacing | Readability changes are confined to the guide. No explorer redesign or color-palette change. |
| Documentation/tests | Kept | README links to the existing tool/guide; checks guard the retained semantics, navigation and release behavior. |

### Preserved search identity

Homepage title remains:

> BranchQuest – עץ קורסים ותכנון תואר בטכניון

Homepage description remains:

> חקרו את עץ הקורסים של הטכניון, בדקו דרישות קדם, גלו אילו קורסים תוכלו לקחת ותכננו את מסלול הלימודים שלכם.

About title remains:

> אודות BranchQuest – עץ קורסים ותכנון לימודים בטכניון

About description remains:

> הכירו את BranchQuest, פרויקט עצמאי לחקר קורסים בטכניון, דרישות קדם, קטלוגי תארים ותכנון אישי של הלימודים.

The homepage's visible main heading is `עץ קורסים בטכניון`; the original sidebar heading/copy is retained or supplies normal prerequisite context. About remains `אודות / About` with usage guidance, its original introductory/English context and links back to the tool. No About redirect, noindex instruction or canonical-to-homepage was introduced. Google remains free to show either appropriate page.

## Unrelated features and deployment scope

**No unrelated feature is newly bundled relative to actual production.** Transcript import, layer reduction, mandatory-course addition, PDF.js and their state behavior were already merged and deployed in `1b144b4`; they are not pending SEO additions.

There is no candidate diff against production in:

- `package.json` / lockfile, course/catalog datasets;
- graph, exploration, catalog-filtering or import algorithms;
- progress storage, marked quantities, credit calculations or repeatable-course logic;
- metadata registry, Vercel routing/security rules, social images or favicon.

The remaining working-tree patch is confined to `README.md`, `scripts/check-seo.mjs`, `src/App.tsx` (shared heading only), `src/components/PublicContent.tsx`, `src/components/SiteFooter.tsx` (guide fragments only), `src/styles.css`, the SEO/loading tests, and this report.

**Release bookkeeping:** the reviewed patch belongs to `feature/seo-optimization`. Identify its published commit SHA before deploying; the production baseline below is the rollback target, not the new candidate. Committing/pushing this branch does not authorize merging or deploying Production. During the review itself no commit, push, merge or deployment was performed.

## Technical contracts checked against live production

- `/`, `/about` and `/feedback` return 200, retain their exact existing titles/descriptions, self-canonicals and WebSite JSON-LD, and have no noindex response header on the primary host.
- Candidate production HTML is index/follow. All three independently built preview pages are noindex; preview canonicals and sitemap remain the same. Existing exact-host response-header protection is unchanged and browser-tested on preview/lookalike hosts.
- Canonicals remain `https://branchquest.app/`, `https://branchquest.app/about` and `https://branchquest.app/feedback`. Personalized query/fragment context is excluded as before.
- Live and candidate sitemap/robots contents are identical. Sitemap retains exactly the same three entries; important resources remain crawlable.
- HTTP apex, HTTPS www and the old Vercel alias still return 308 to the canonical HTTPS apex, retaining the tested path/query. Existing redirect configuration was not modified.
- A missing production URL still returns a genuine 404.
- Current JSON-LD and both exact CSP script hashes agree; no script permission was broadened. Live/candidate CSP strings are identical. The proposed application schema was removed, so no new rich-result type or requirements are introduced.
- Social PNG and original favicon are byte-for-byte equal to live production.
- Source checks confirm storage/schema, academic data, preferences and graph/credit logic are unchanged. Browser regressions exercise restoration, quantities, filters, themes, cross-tab sync and legacy states.

The code correctly separates production and previews. Operationally, a **fresh Production build** is still required: do not promote a prebuilt noindex preview artifact without rebuilding. This is an existing deployment constraint, not a newly introduced restriction.

## Verification rerun

| Check | Result |
| --- | --- |
| Full unit/data suite | **349 passed; 0 failed** |
| Production TypeScript/Vite/SEO artifact build | **Passed** |
| Separate preview build and live/candidate contract assertions | **Passed** |
| Chromium SEO, saved progress, quantities, credits and dark/light regression suite | **49 passed** |
| Chromium cold refresh/hydration/responsive suite | **24 passed**; all 24 cold-refresh rounds passed, including throttling |
| WebKit SEO/mobile/dark-mode/navigation suite | **11 passed** |
| Whitespace / source-scope verification | **Passed** |

**All rerun tests passed: 349 unit/data tests, 73 Chromium browser checks (49 + 24) and 11 WebKit checks. No unresolved test failure remains.** Initial/loading and mobile dark-mode screenshots were also visually checked.

The cold-refresh suite covers development and production, desktop/mobile widths, existing filters, three hard refreshes per case and throttled network/CPU conditions. It checks first-paint/loading/graph geometry, hydration errors and unexpected shifts; intentional restored filter banners remain distinguished from loading regressions. No checks or timing budgets were weakened.

This repository has no configured lint command; no lint pass is claimed. A pre-existing size warning for the lazy PDF.js chunk remains and is unrelated to this release.

## Remaining risks and rollback

- Preserving metadata reduces unnecessary change but cannot guarantee a Google ranking, snippet or canonical choice. Body/heading changes can still be recrawled and interpreted differently. No private Search Console query data was available to attribute existing rankings.
- Tests cover local Chromium/WebKit and mobile viewports, not every physical device or private Vercel setting. Keep the existing production environment/domain settings and perform normal post-release URL checks.
- Browser storage format and keys are unchanged; no migration or user-data reset is part of this release.

**Preferred rollback:** in Vercel's existing project, select the known-good Production deployment whose source commit is `1b144b4eb476789ea5015a03f32eed90399c63c8`, then use the platform's rollback/promote action to restore its built artifact and canonical-domain assignment. The exact Vercel deployment ID was not available through public metadata; identify it by that source SHA in the dashboard.

If that artifact is unavailable, redeploy that exact source SHA with the existing **Production** environment/settings and a fresh production build. Do not use a stale local `main` or a noindex preview build. Do not clear users' browser storage. Afterwards check `/`, `/about`, the robots/sitemap and the primary host's indexing headers/canonicals.

No rollback command or deployment action was executed by this review.

## Sources and limits

Production identity and parity were verified through public deployed assets, current GitHub main and local source comparison. Existing search visibility across several queries is user-provided context, not a ranking measurement performed here.

[Google's title guidance](https://developers.google.com/search/docs/appearance/title-link) explains that Google selects displayed titles from multiple signals. [Google's software-app requirements](https://developers.google.com/search/docs/appearance/structured-data/software-app) distinguish optional semantic application markup from eligibility for app rich results. Neither source guarantees a ranking outcome. The conservative candidate preserves the working production WebSite markup and metadata.
