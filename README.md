# BranchQuest · עץ קורסים ותכנון לימודים בטכניון

פתחו את [BranchQuest](https://branchquest.app) לחקירת עץ קדמים ותכנון קורסים בטכניון. [מדריך השימוש](https://branchquest.app/about#how-to) מסביר חיפוש, מסלולים, סימונים וייבוא קורסים.

BranchQuest is an independent Hebrew RTL course dependency explorer built with React, TypeScript, Vite, React Flow and Dagre. The checked-in database contains 2,761 course records collected from eight Technion SAP semester snapshots across several academic years and academic units.

A new visitor starts with **מבוא למדעי המחשב מ׳**, current source ID **`02340114`**, as one ordinary entry in **קורסים שהוספתי**. Every added course is equal, removable, and saved; removing all additions leaves an intentionally empty graph. Searching for its legacy number **`234114`** or unpadded current number **`2340114`** finds the same record. Other courses are searchable by their source IDs, explicit aliases, partial numbers, Hebrew names and academic units.

## Run locally

Use **Node.js 22+** and npm.

```sh
git clone https://github.com/Speedman149/course-tree.git
cd course-tree
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The course database is included, so running the app does not require collecting data or obtaining API credentials.

```sh
# Type-check and build the static app into dist/.
npm run build

# Serve the production build locally after building.
npm run preview

# Run graph, parser, filtering, catalog, provenance and recency-policy tests.
npm test

# Test prerequisite parsing and source-recency policy.
npm run data:test
```

The interface bundles its Heebo Hebrew and Latin fonts locally through `@fontsource/heebo`; it does not need a third-party font request.

For browser verification, install Chromium once and run the Playwright suite with an explicit local production QA build. Its configuration builds and starts the production fixture and a Vite development server. `PLAYWRIGHT_BASE_URL` and `PLAYWRIGHT_DEV_BASE_URL` can target separately running production and development servers.

```sh
npx playwright install chromium
BRANCHQUEST_DEPLOYMENT_ENV=production npm run test:e2e

# Optional: use an already-installed Chromium executable.
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/absolute/path/to/chromium BRANCHQUEST_DEPLOYMENT_ENV=production npm run test:e2e

# Optional: target an existing production test server.
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 BRANCHQUEST_DEPLOYMENT_ENV=production npm run test:e2e
```

Browser tests cover equal added-course selection, legacy and Hebrew searches, independent forward branches, recursive backward exploration, course links, relationship colors, viewport controls and a 390px mobile layout. Failure screenshots and traces are written to `.playwright/results/`.

The primary production origin is `https://branchquest.app`. The project supports local development and a pre-rendered static production build.

## Explore the graph

- Click a search result to add it to the existing graph, or focus its existing node if already added. There is no separate search plus button and no primary root. Arrow keys, Enter and Escape work in search. A `?course=02340114` link initializes a new visitor at that course; for an existing visitor it adds or focuses the course without replacing their selection.
- Use a course's **+** to show courses that list it as a prerequisite or concurrent requirement. **−** collapses that branch. Each canonical course has one node. Connection-level collapse removes only unreachable branches; shared courses reachable through another visible connection remain.
- Hover over a course, or use its prerequisites information button, to open the interactive prerequisites panel. The panel remains usable when the pointer moves into it. Each prerequisite's **+** adds a full course node for further backward exploration; **−** removes that prerequisite branch. A green minus control on a backward card also closes that branch directly.
- **White** nodes represent strong prerequisites; **gray** nodes represent concurrent requirements. Relationship badges distinguish source prerequisite types. All explicitly added courses share the same subtle indicator; faculty colors and personal red markings remain independent.
- Backward exploration uses **green dashed edges**. Forward course relationships use purple edges. Original nested **AND/OR** requirements remain visible in the prerequisites panel.
- Drag the canvas to pan, use the zoom controls or scrolling to zoom, and use the fit control to bring the whole visible graph into view. “עוד שכבה” expands one visible forward layer; “איפוס ענפים” resets expansion around all added courses while preserving markings and filters.
- Course information links open the course-specific official Technion catalog page in a new tab. Expansion controls are separate from navigation.
- Source cycles are identified without duplicating course nodes. Referenced courses missing from the database remain visible as incomplete records instead of receiving invented details.

A connection means the parent is **one part of the child's requirements**. It does not mean completing that parent alone makes a student eligible for the child. This is a general course explorer, not a semester planner or registration eligibility checker.

## Data updates

The separate Node.js pipeline regenerates `public/data/courses.json` without changing the UI. It preserves course IDs as strings, Hebrew names, relationship types, nested requirement logic and source provenance. For each course it selects the entire newest available source record; it does not combine conflicting rules from different years.

```sh
# Discover available public semester snapshots, download them and rebuild.
npm run data:update

# Rebuild offline from previously downloaded snapshots.
npm run data:rebuild

# Collect the original eight terms, reusing the local cache where available.
node scripts/update-data.mjs

# Inspect available pipeline options in the source or choose explicit terms.
node scripts/update-data.mjs --terms 2025_200,2025_201,2026_200 \
  --cache-dir /tmp/technion-snapshots --output /tmp/review-courses.json
```

`data:rebuild` requires an existing `.cache/course-data/` snapshot cache. The processed JSON included in the project works independently of that cache. Source downloads and generated output are validated before replacement; a failed update leaves the existing database intact. Rebuild the static application after a data update to include the new snapshot in `dist/`.

See **[docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)** for source links, exact coverage, numbering aliases, recency policy, JSON schema and reproducibility details.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/App.tsx` | Data loading, root selection, graph state, Dagre layout and viewport controls |
| `src/components/CourseNode.tsx` | Course cards, course links, prerequisite logic and interactive panels |
| `src/components/CourseSearch.tsx` | Accessible search combobox and result ranking |
| `src/lib/graph.ts` | Pure dependency indexing, branch instance identities and cycle-safe graph construction |
| `src/types.ts` | Shared course and requirement-expression types |
| `src/styles.css` | Responsive RTL interface and graph styling |
| `public/data/courses.json` | Reusable processed database with source metadata |
| `scripts/course-data.mjs` | Requirement parsing and dataset transformation |
| `scripts/update-data.mjs` | Source discovery, downloading, caching and atomic database updates |
| `tests/graph.test.ts` | Graph behavior tests |
| `scripts/course-data.test.mjs` | Parser and recency-policy tests |
| `tests/explorer.spec.ts` | Browser tests of graph interactions, search and mobile layout |
| `playwright.config.ts` | Chromium browser setup and automatic local test server |

## Coverage and limits

The initial database spans eight snapshots from `2023_201` through `2026_200`, with 30 published academic-unit names. Units include faculties, departments, programs and historical spelling variants; this is not a count of distinct faculties. It is broad historical coverage, not every course ever taught at the Technion.

There are 33 records with ambiguous or malformed prerequisite rules and 247 referenced IDs without full course records. Ambiguous rules remain raw and are excluded from graph relationships. The latest available record for an older course may itself come from an older year. Different historical rules are retained as provenance, not silently added to the current graph.

An absent structured prerequisite field means **no requirements were recorded in the source export**. It does not guarantee unrestricted enrollment. Grades, track-specific rules, permissions, minimum-credit requirements and conditions present only in free text may be missing. Official course links use the course-specific Technion SAP route confirmed in CheeseFork's modern link builder, including the selected record's year and session; the official catalog application could not be independently rendered during source research. Check the current official catalog and applicable regulations before registration.

## Faculty filters and degree catalogs

The **מסננים** button opens multi-select faculty filters and the separate **קטלוג תואר** selector. All faculties are enabled and no catalog is selected by default. Faculty ownership comes from source labels; two naming variants are normalized, giving **28 academic units**, plus a separate unknown-ownership option for incomplete catalog records. Multiple documented offering units are supported.

The catalog integrates the supplied **2025–2026** full catalog as its baseline, plus separately versioned **2026–2027** faculty imports. All **57 distinct paths in the undergraduate overview** are recorded, with additional variants, combined programs, double degrees and qualifications found in faculty chapters. All **18 undergraduate faculty/academic-unit chapters** were examined as text. **Complete curriculum verification remains unfinished**: partial imports and inventory-only paths are explicitly labeled. The generated [coverage report](docs/catalogs/COVERAGE.md) contains current counts and per-path source pages. The hierarchical selector and searchable program-course browser preserve actual list memberships and completion rules; any eligible course can become the graph root. Shared programs have one canonical definition and remain discoverable under all participating faculties.

Filters immediately affect forward expansion, already-expanded paths and the default search scope. The search dropdown also offers an explicit all-courses scope so any course can become a root while preserving the active filters. They preserve the underlying data and branch expansion state. Backward prerequisite exploration always remains unfiltered, and panels identify prerequisites outside the selected filters. A root outside the active filters stays visible as a marked navigation anchor.

Source documents can contain open free-choice rules, separate outside-faculty lists or individual approval conditions. These are displayed as explicit unresolved rules and do not silently make every course eligible. The selector and active banner distinguish imported explicit lists from a full eligibility decision. Catalog-only references have unknown prerequisites and links to their official source pages. Course prerequisite logic and existing SAP links remain intact.

See **[docs/CATALOGS.md](docs/CATALOGS.md)** for the exact program/year inventory, official sources, update pipeline, validation and limitations. The reusable generated dataset is `public/data/catalogs.json`; the original SAP dataset remains `public/data/courses.json`.

```sh
# Catalog collection uses separately pinned Python parsers; first read CATALOGS.md.
npm run catalogs:update

# Rebuild using the existing catalog extraction cache.
npm run catalogs:rebuild
```

The requested developer credit appears unobtrusively on desktop and mobile: **Developed by Chupchick**.

## Remembered exploration and personal markings

The graph automatically remembers the entire ordered added-course collection, expanded forward/backward branches, filters, red course markings and viewport in browser-local storage. The added-course list can remove any course or clear all additions after confirmation; markings and their credit quantities remain independent. Schema 7 merges older primary/pinned selections without promoting any course into a special role. Markings are global to a course number and do not imply academic completion. Branch reset preserves markings; clearing markings or all saved progress asks for confirmation. Tabs on the same origin synchronize with latest-write-wins behavior. See [local progress details](docs/LOCAL_PROGRESS.md).

The twelve largest faculties/teaching departments receive fixed, non-red accents based on unique course counts and actual prerequisite connectivity. White/gray relationship badges preserve strong/concurrent distinctions on normal and marked cards. See [the palette and analysis](docs/faculty-colors/README.md).

The footer includes the independent-project disclaimer, **Developed by Chupchick**, and a refresh-safe `/about` page (legacy `#/about` links remain supported). No academic database records are changed by these features.
## Mobile tools and footer

At widths up to 640px, **כלים** beside the map filters opens a right-hand tools drawer. Added courses and marked courses (including the credit total) open inline inside it, alongside prerequisite highlighting, layer/branch controls, local-save status and confirmed reset actions. Search, filters, zoom/fit and graph interactions stay directly accessible. Opening tools does not resize or reset the graph; Escape, the close button or the backdrop dismiss it. Desktop management controls remain in their original locations.

The compact mobile footer keeps About and the developer credit visible. Its independent-project notice expands to show the complete English independent-project disclaimer. No course data, prerequisite logic, credit calculations or saved-progress format changed in this presentation refactor.

## Hide one forward branch

The small minus near a forward arrow's child endpoint hides only that connection's branch. Use **הצגת ענפים** by its parent to restore a specific hidden branch with its prior expansions. The original course minus still collapses all children, and reopening the course restores its direct children. Shared courses on other paths, backward prerequisites and global markings are preserved. Hidden connections are saved separately in the migrated version 2 local session. See [individual branch controls](docs/BRANCH_CONTROLS.md).

## Feedback and bug reports

The header bug icon opens the Hebrew `/feedback` page. Course information panels can prefill a course report. A server-side Vercel Function sends feedback through Resend, with validated input, durable Redis rate limits, idempotent retries and concise technical context. Visitors need no account. Configure the four server-only variables in `.env.example`; the shared Redis protection can use Upstash’s Free plan and fails closed if unavailable. Graph progress is retained when returning. See [feedback setup, privacy and deployment checks](docs/FEEDBACK.md).


## SEO and public URLs

The project uses Vite/React, not Next.js. Builds pre-render real HTML for `/`, `/about` and `/feedback`, with page-specific BranchQuest titles/descriptions, primary-domain canonicals, social metadata, a shared WebSite JSON-LD block, `sitemap.xml`, `robots.txt` and a genuine static 404. The original favicon is retained and a 1200×630 sharing image uses its logo. The explorer remains interactive React; graph/state/data behavior is unchanged.

Preview/development builds are nonindexable, with additional noindex response headers on all non-primary hosts. Production must be built in the Production environment; rebuild rather than promoting a prebuilt preview. Every `npm run build` includes `seo:check`, and no new runtime dependencies are required.

See [SEO_REPORT.md](SEO_REPORT.md) for exact files, test coverage, environment policy, existing verified domain redirects and the Vercel / Google Search Console release steps.

The initial public HTML now uses the explorer's loading layout and is hydrated before the interactive application loads. Stylesheets are linked in the HTML, including in Vite development, to avoid an unstyled or unrelated descriptive-page flash. Browser tests start both production and development servers; existing external servers can be supplied with `PLAYWRIGHT_BASE_URL` and `PLAYWRIGHT_DEV_BASE_URL`.

Every course in **קורסים שהוספתי** is equal. Search adds or focuses rather than replacing the selection; the list can remove any member or clear all additions while keeping personal markings. The collection remains unlimited. See [equal added courses](docs/EQUAL_ADDED_COURSES.md) for migration, empty-board and link behavior.

## Transcript import and tree tools

**ייבוא גיליון ציונים**, beside Cheesefork in the added-course menu, processes official Hebrew/English Technion PDFs entirely in the browser and previews courses before adding them only to the marked list. Grades and personal transcript data are never saved. Zero-credit exemptions remain visible for review but cannot be imported into the existing catalog-credit model.

**פחות שכבה** reverses a global expansion while preserving explicit courses and manual branch edits. The selected catalog interface also offers **הוסף קורסי חובה לעץ**, with confirmation, conservative alternative/conditional-rule handling and a batched graph update.

See [implementation and verification](docs/TRANSCRIPT_AND_TREE_TOOLS.md) for extraction results, privacy, algorithms, test coverage and limitations.

לממצאי ביקורת החיפוש, השיפורים ובדיקות השחרור, ראו [SEO_OPTIMIZATION_REPORT.md](SEO_OPTIMIZATION_REPORT.md).
