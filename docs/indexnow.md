# IndexNow: automatic notification of new, changed and removed pages

Added 30 Nov 2026. Branch `indexnow-automation`. Nothing here changes the site's pages, design, URLs, sitemaps or metadata; the only public addition is the key file.

**What it does.** After a *production* deployment is live, a GitHub Actions job works out which pages meaningfully changed and tells IndexNow (`https://api.indexnow.org/indexnow`), which shares the notice with Bing, Yandex, Naver, Seznam, Yep and Amazon. No Claude Code session, no manual submission in Bing Webmaster Tools.

**What it does not do.** A notification (HTTP 200/202) means *the search engine received the URL*. It does not mean the page was crawled, indexed, ranked or cited. IndexNow is a hint, used next to the sitemaps (which stay the complete inventory). Nothing here promises faster indexing.

## Where things are

| What | Where |
|---|---|
| Key (public ownership token, 32 hex characters, generated with a CSPRNG) | `scripts/indexnow/config.mjs` (`KEY`) |
| Key file, served at the site root | `public/<KEY>.txt` → `https://www.convrt.studio/541cc9825500290a102dcdeafc6a8814.txt` (UTF-8, exactly the key, no newline) |
| Endpoint, host, limits | `scripts/indexnow/config.mjs` |
| Submission client (validation, batching, retries, dry run) | `scripts/indexnow/client.mjs` |
| Build reader / route classification | `scripts/indexnow/inventory.mjs`, `html.mjs` |
| Content fingerprints | `scripts/indexnow/manifest.mjs` |
| What changed → what to send | `scripts/indexnow/diff.mjs` |
| Live-site check | `scripts/indexnow/live.mjs` |
| One full pass (state in, state out) | `scripts/indexnow/run.mjs` |
| Command line | `scripts/indexnow/cli.mjs` (`npm run indexnow -- <command>`) |
| The automation (workflow source, tested) | `scripts/indexnow/indexnow.workflow.yml`, installed as `.github/workflows/indexnow.yml` (see "One-time setup", step 0) |
| Saved state | branch `indexnow-state`, file `state.json` (created by the first run) |
| Tests | `tests/indexnow-*.test.mjs` (mocks only: no test ever calls the live API) |

The key is **not a secret**: the protocol requires it to be readable at the key URL. There is no private credential anywhere in this integration and the workflow uses only GitHub's built-in `GITHUB_TOKEN` (to write the state branch). Nothing in `src/`, `dist/` or any page references IndexNow (a test enforces this): there is no client-side request.

## How a deployment becomes a notification

1. **Trigger.** The workflow runs when Vercel reports a **successful Production** deployment (`deployment_status` with environment `Production`, and Vercel's `repository_dispatch` `vercel.deployment.success` with environment `production`; both are listed, the second to arrive finds nothing new). Preview, pending, failed, cancelled and errored deployments never start a run. Two more triggers: every 6 hours (safety net that retries failed notifications and covers a missed event; it sends nothing when nothing is pending) and a manual button (Actions → IndexNow → Run workflow).
2. **Build.** It checks out the deployed commit and runs `npm ci && npm run build`: the same prerendered pages Vercel serves. Never during Vercel's own build.
3. **Fingerprint.** Every page in `dist` is read as a crawler would: title, description, canonical, robots, hreflang, social tags, headings, visible text, image `alt`, video/button labels, JSON-LD (offers and prices are in the text and JSON-LD). Each becomes a short hash. Ignored: build time, deployment ids, hashed asset file names, scripts, analytics, CSS, whitespace, attribute order, JSON key order. Header, nav and footer are excluded.
4. **Compare** with the fingerprints saved by the last successful run (`indexnow-state`). A page is sent when it is **new** (or became indexable), **updated** (any component differs), **removed** (404), **redirected** (now a permanent redirect rule), **deindexed** (now `noindex`) or **canonicalized** (its canonical now points elsewhere). The FAQ asks for deleted and redirected URLs to be sent too.
5. **Shared components.** A text block, media item or JSON-LD node that is identical on 6 or more pages of one language (the closing call to action, the Organization schema, a cookie notice) is *shared*: editing it is a change to the site, not to a page, so it does not make dozens of pages "updated". A rewritten dictionary string used on one page changes that page only. If a change genuinely rewrites many pages, they are all sent, up to the limit below.
6. **Limit (automatic policy, 4 Dec 2026).** The threshold is `LIMITS.maxAutoUrls` in `scripts/indexnow/config.mjs` (**60**; it was 30, then 40, until 4 Dec 2026). 1-60 verified eligible URLs are sent **automatically**, with no approval; so are up to `LIMITS.maxAutoRemovals` (10) deleted/redirected/de-indexed URLs. More than 60 in the *complete pending batch*, or more than 10 removals (a broken deploy looks like that), (this deployment's changes plus everything still pending from earlier runs, never split into smaller requests) are **held**: nothing is sent, the saved state does not advance, the run fails visibly. Open the run summary, check the list, then run the workflow manually with `approve_large` (only a manual dispatch can carry it). Zero changes finish successfully with **no API request**. This is what stops "submit everything after every deploy". A normal editorial batch (5 articles x 4 languages = 20 new URLs) is therefore sent by GitHub Actions on its own after the production deployment; Claude and the publishing routine never submit or approve anything.
7. **Live check.** It fetches each URL from `www.convrt.studio` and compares what the live page shows with the deployed commit's build (same normalisation), which also proves production serves the expected commit. For new and updated pages it additionally requires: HTTP 200, the production host, a canonical that is the page itself, no `noindex` (meta or `X-Robots-Tag`), not blocked by the live `robots.txt` (`*` group, longest match wins), and the URL present in the production sitemaps (`scripts/indexnow/live.mjs`: `loadGuards`, `robotsAllows`). Duplicates, preview/staging/`*.vercel.app` hosts, queries and assets are rejected earlier by URL validation. A URL that fails any check (still propagating, a newer deployment is live, robots/sitemap unreadable) is not sent and stays pending, with the reason in the report; it polls for up to 5 minutes. Removed/redirected/deindexed URLs are checked for 404 / 3xx / noindex (deleted URLs are reported under "Deleted URLs", separately from new and updated).
8. **Debounce.** The same URL is not sent twice within 5 minutes (IndexNow FAQ).
9. **Submit** (`POST /indexnow`, JSON `{host, key, keyLocation, urlList}`), batches of up to 1,000, 15 s timeout, up to 4 attempts with exponential backoff (2 s, 4 s, 8 s plus jitter; `Retry-After` wins) for 429, 5xx, timeouts and network errors.
10. **Save state.** URLs that were accepted advance the saved fingerprints; URLs that failed or were not live keep their old fingerprint, so the *same change is detected again* by the next run (next deployment, or within 6 hours). That is the retry mechanism: there is no separate queue to lose.
11. **Log.** The job summary lists: the deployment commit, whether manual approval was required, newly discovered / updated / deleted URLs with their result, successfully submitted, submitted awaiting key validation (HTTP 202), skipped unchanged, invalid, failed, remaining pending (with the reason), excluded, and every API response code. The last 40 runs are kept in `state.json`. Wording never says "indexed": a 200/202 is only "received".

### Response codes

| Code | Meaning | What the code does |
|---|---|---|
| 200 | received | success |
| 202 | received, key validation pending (normal on the first submission) | success |
| 400 | bad request / malformed | not retried; reported |
| 403 | key not found at `keyLocation`, or the file does not hold the key | not retried; remaining batches not attempted; fails the run |
| 422 | URLs not on the host, or key schema problem | not retried; same as 403 |
| 429 | too many requests | retried with backoff / `Retry-After`; if it persists the run stops and the URLs stay pending |
| 5xx, timeout, network error | temporary | retried (3 retries), then pending |

## Which URLs are eligible

Only pages that are **indexable and their own canonical** on `https://www.convrt.studio`, taken from the production build. A URL is rejected before sending if it is not https, not the `www` host, carries a query or fragment (tracking parameters included), is the key file, `/api/*`, an asset or a media file (`.js .css .mp4 .png …`, `/assets/`, `/videos/`, …), or is a duplicate within the batch. Preview, localhost and `*.vercel.app` hosts can never pass. Noindex pages (including the `X-Robots-Tag` rules in `vercel.json`) and pages whose canonical points elsewhere are never sent as pages; they are only sent when they *used to be* indexable (the deindexed / canonicalized cases above).

### Route inventory (build of `main` at 9257c34, all four languages)

91 pages are prerendered (90 route folders + `404.html`). They are all accounted for; **there are no accidental omissions from the sitemap**.

| Class | Count | Examples |
|---|---|---|
| Canonical, indexable, in a sitemap | **60** | 56 in `sitemap.xml` + 4 blog articles (en/es/fr/ar) in `sitemap-blog.xml` |
| Intentionally `noindex` | 26 | Roadmap, free hooks, risk-free trial, referrals, project application (en/es/fr/ar), `/scale`, blog indexes, creator onboarding/admin |
| Duplicate, canonical elsewhere | 4 | `/case-studies`, `/es|fr|ar/case-studies` → their Graspo study |
| Not found shell | 1 | `404.html` |

So the "91 vs 56" gap is: 91 − 56 = 35 = 4 blog articles (listed in the separate `sitemap-blog.xml`; Bing reports `sitemap.xml` only) + 26 noindex + 4 duplicates + the 404 shell. `node scripts/indexnow/cli.mjs reconcile` reproduces the table from any build and exits non-zero if an indexable page is missing from the sitemaps or a sitemap URL is not an indexable page; `tests/indexnow-site.test.mjs` enforces the same. Two vercel.json redirect rules (`/creative-testing-sprint`, `/our-work`) are permanent redirects; conditional ones (apex host, `?case=elyon`) are not page retirements and are ignored.

## Languages and blog articles

The real URL structure is `/`, `/es/`, `/fr/`, `/ar/` + the English slug for pages, and a **translated slug** for blog articles (`/blog/how-much-does-a-ugc-video-cost`, `/es/blog/cuanto-cuesta-video-ugc`, `/fr/blog/combien-coute-video-ugc`, `/ar/blog/ugc-video-pricing`). The code never builds a URL from a slug: it submits each page's own `<link rel="canonical">`.

- A **new article in four languages** = four new indexable pages → four URLs.
- **Updating only the Spanish article** changes only that page's fingerprint → one URL. The other languages are sent only if their own content, hreflang set or metadata changed.
- Adding a translation to an existing English page changes that page's hreflang set, which is a genuine metadata change: the English page and the new page are both sent.
- Publishing is unchanged: edit `src/content/blog/...md` (`docs/blog-publishing.md`), merge to `main`, Vercel deploys, IndexNow follows. **A draft article is not built, so it is never sent.** The blog index stays `noindex` (`BLOG_INDEXABLE`) and is therefore never sent either; an article's `updated` front-matter date also moves its entry in `sitemap-blog.xml`.

## One-time setup (owner)

0. **Install the workflow.** Claude's GitHub token has no `workflow` scope, so GitHub refused to accept a file under `.github/workflows/` from it. The tested workflow is committed as `scripts/indexnow/indexnow.workflow.yml`. Install it once, either way:
   - *Web:* GitHub → repository → **Add file → Create new file**, name `.github/workflows/indexnow.yml`, paste the whole content of `scripts/indexnow/indexnow.workflow.yml`, commit it **on the `indexnow-automation` branch** (so it merges with everything else); or
   - *Token:* give the token Claude uses the `workflow` scope (GitHub → Settings → Developer settings → Personal access tokens → edit → tick **workflow**) and ask Claude to add the file; or
   - *Terminal:* `mkdir -p .github/workflows && cp scripts/indexnow/indexnow.workflow.yml .github/workflows/indexnow.yml`, then commit and push with a credential that has the `workflow` scope.
   A test fails if the installed copy ever differs from the source copy.
1. Approve and merge the branch to `main` (never done by Claude). Wait for the Production deployment.
2. Check the key: open `https://www.convrt.studio/541cc9825500290a102dcdeafc6a8814.txt` (it must show only the key as plain text), or run `npm run indexnow -- verify-key`.
3. GitHub → repository → **Settings → Actions → General**: make sure Actions are allowed. The workflow declares its own `contents: write` permission (used only to push the `indexnow-state` branch). If your organization forces "read-only" workflow tokens, set **Workflow permissions → Read and write**. **No secrets or variables are needed.**
4. First run, nothing sent: **Actions → IndexNow → Run workflow** with `dry_run` ticked. With no saved state it reports "would record the baseline only".
5. Decide the **initial submission** (below), then run the workflow with `dry_run` unticked. From then on everything is automatic.
   **Match the production build environment.** Vercel sets `VITE_GTM_ID` (it changes the Privacy Policy and cookie wording), so the GitHub build needs the same value or those pages differ from the live site and are refused as "not live". Add a repository **variable** (not a secret; the ID is public in the page's JavaScript) named `VITE_GTM_ID`, the same value as in Vercel, under Settings → Secrets and variables → Actions → Variables. The workflow passes it to the build through the job-level `env:`. If it is ever unset, only the pages whose wording depends on it (the four Privacy Policy pages) are held back and retried; nothing wrong is sent.
6. Bing Webmaster Tools: submit `https://www.convrt.studio/sitemap-blog.xml` under Sitemaps if it is not there (Bing reports 56 URLs = `sitemap.xml` only).

### Initial submission

The sitemap and the pages were already submitted to Bing by hand, and IndexNow is for *recent* changes (not the whole site, not old history). So the first run records a baseline and **sends nothing** (on a real deployment this happens automatically on the first production deploy after the merge). To send only what changed since search engines last saw the site, run the workflow once manually with `since_ref` (it overrides the saved baseline, so it works after that first automatic run too) = the commit that was live when the manual submission was made (a commit hash or tag), `dry_run` ticked to preview, then unticked (with `approve_large` if it lists more than 60). It builds that commit, fingerprints it with the current tooling and sends the difference.

Preview, measured on 30 Nov 2026: against commit `1b6f31f` (the 29 Nov release) 55 of the 60 indexable URLs differ, because the alt-text, accessibility, galleries, metadata and heading work touched nearly every page. Against a later commit the list is shorter. Choosing the reference commit is the owner's decision.

## Excluded URLs (owner decision, 2 Dec 2026)

`scripts/indexnow/exclusions.json` lists URLs that are **never sent**. The CLI reads it on every run, so adding or removing an entry needs no workflow change. An excluded URL is not sent, is **not counted** toward the large-batch limit, and its fingerprint **advances with the baseline**: the page is not detected again, so it can never hold a run, stay "pending" or make the workflow fail every six hours. The report lists it under "Excluded by the owner". Every entry needs a reason. Today the four privacy-policy pages are excluded. To notify one again, delete its entry (or send it once with the manual `urls` input). The large-batch safeguard itself is unchanged (now 60): a genuinely large set of sendable URLs is still held until a person runs the workflow with `approve_large`. Tests: `tests/indexnow-exclusions.test.mjs`.

## Manual use

```bash
npm run build
npm run indexnow -- run --dist dist --state /tmp/state.json --dry-run     # what would be sent (never sends)
npm run indexnow -- submit-url https://www.convrt.studio/pricing --dry-run  # one URL, dry run
npm run indexnow -- submit-url https://www.convrt.studio/pricing           # one URL, really sent
npm run indexnow -- verify-key                                            # key file check against production
npm run indexnow -- reconcile                                             # routes vs sitemaps
```

In GitHub: **Actions → IndexNow → Run workflow**, `urls` = one or more canonical URLs (space-separated). They must be indexable canonical pages of the build (or previously indexable); an ineligible URL is reported, not sent.

## Operations

- **A run failed / URLs pending.** Open the run's summary. Pending URLs retry on the next deployment or within 6 hours. To retry now: run the workflow manually (`dry_run` unticked).
- **"held".** More than 60 URLs are pending (`LIMITS.maxAutoUrls`), or more than 10 are removals (`LIMITS.maxAutoRemovals`). Read the list in the summary; if it is a real large release, run manually with `approve_large`.
- **403 / invalid key.** The key file is not served or does not match `KEY`. Open the key URL (must be 200, `text/plain`, exactly the key, no redirect). Check `vercel.json` did not gain a rewrite/redirect that catches `/*.txt`. Never "fix" it by changing the key in only one place.
- **422.** A URL not on `www.convrt.studio` slipped into a submission, or the key does not match the schema (8-128 characters of `a-z A-Z 0-9 -`).
- **429.** Too frequent. The run backs off and the URLs stay pending. Do not trigger manual runs repeatedly.
- **Rollback.** A reverted commit deploys like any other: the pages differ from the saved state again and are sent. An *instant rollback* in the Vercel dashboard creates no new commit and no event; the next 6-hourly run (which builds `main`, then sees the live site differ) does not send until the live site matches the build, so decide whether to push the revert to `main`.
- **Concurrent deployments.** Runs are serialised (`concurrency: indexnow`). An older deployment's run sees the newer site live, sends nothing for the URLs that no longer match and leaves them pending; the newer run covers them.
- **Duplicate events.** The same deployment id is processed once; a second event for unchanged content finds no change.
- **Rotating the key.** Generate a new one (`node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"`), put it in `KEY` (`scripts/indexnow/config.mjs`), add `public/<new>.txt` containing exactly the key, delete the old file, deploy, then run `verify-key`. Search engines re-verify on the next submission. Update the key URL in this document and in `CLAUDE.md`.
- **Checking in Bing Webmaster Tools.** Bing Webmaster Tools → IndexNow (or Sitemaps / URL inspection) shows received submissions. Check a changed URL there; remember that "received" is not "indexed".
- **Other search engines.** The global endpoint shares each notification with every participating engine. Google does not take part in IndexNow; it is reached through the sitemaps.
- **Cost.** GitHub Actions minutes for a public repository are free; each run is a one-minute build plus a few requests. No paid service.

## Known limits

- Replacing an image file under the same file name (same `src`, same `alt`) is not detected; change the `alt`, the name or the page text, or submit the page manually.
- The fingerprint is computed from the CI build. If Vercel's production environment variables changed what a page *renders* (not scripts), the live check keeps those URLs pending instead of sending them.
- The instant-rollback case above and `autoJobCancelation` (Vercel may cancel a queued build; the surviving deployment's run covers the cancelled one's changes).

## Fully automatic operation (owner decision, 4 Dec 2026)

- **Policy.** Routine submissions need no human: a successful Production deployment starts the workflow, which sends 1-60 verified URLs by itself. Approval (`approve_large`) is only for an abnormal pending batch of more than 60 URLs or more than 10 removals. The pending-batch rule counts everything not yet accepted by IndexNow, so a large change cannot be dribbled out in pieces under the threshold; a failed or not-yet-live URL keeps its old fingerprint and is retried by the next deployment or the 6-hourly recovery run, which never carries `approve_large`.
- **First use of this policy.** The 48 URLs held after the Day2 publishing batch (20 new Day2 pages + 28 pages whose `related` links changed) were verified (HTTP 200, self canonical, indexable, in `sitemap-blog.xml`, not blocked by robots.txt) and sent once with `approve_large` by workflow run 47355618287: one request, HTTP 200, no retries, none failed.
- **Where each rule lives.** Threshold: `scripts/indexnow/config.mjs`. Verification: `scripts/indexnow/live.mjs`. Orchestration, state and report: `scripts/indexnow/run.mjs`. Triggers and concurrency: `.github/workflows/indexnow.yml` (unchanged by the self-healing revision: everything new lives in `scripts/indexnow/`, because installing a modified workflow needs a token with the `workflow` scope). Self-healing baseline: `scripts/indexnow/reference.mjs` (tests: `tests/indexnow-self-healing.test.mjs`). Tests: `tests/indexnow-automation.test.mjs` (20, 60 and 61 URLs, the standard 20 new + 40 reciprocal edits day, removal limit, no change, duplicate event, temporary API failure, 202, 429, 400/403/422, noindex, wrong canonical, robots.txt block, missing sitemap entry, pending backlog, deleted URLs, report content, workflow guards).
- **Editorial routine.** The publishing routine does not request IndexNow approval for normal batches and never dispatches IndexNow. It states in its report that GitHub Actions owns submission and, if it can read the run, the outcome. See `PUBLISHING_CONTRACT_v1.3.txt` in the Drive publishing root.
- **Not covered.** A 200/202 answer is IndexNow's receipt, not crawling or indexing. Google does not use IndexNow.

## Content gate (4 Dec 2026, `docs/rendering-integrity.md`)

IndexNow announces only pages that carry real content. The workflow runs `node scripts/validate-dist.mjs --dist dist` right after the build and stops before any submission if a page
would ship an empty application root, no headline or main text, the wrong language, or the wrong canonical or indexing directive. In addition, `run.mjs` keeps a built page without
real content out of the submission (reported as "no real content", left pending) and `live.mjs` refuses a URL whose live HTML has none. A held or refused URL is retried by the next
run once it is fixed. Search engines are therefore never told about a page Search Console would render empty.

## Shared-block reclassification is not a page change (4 Dec 2026)

Day3 reported 49 changes (8 new + 41 updated) for a commit that published 8 pages and edited 16. The other 25 pages had byte-identical HTML. A block counts as shared chrome when `sharedMinPages` pages of a language carry it, so when new articles added or removed a card on several pages, untouched pages saw their *own-part* hashes move. Each page now also stores `full` (own + shared parts). A page whose own parts changed but whose `full` fingerprint is identical is counted as `reclassified`, listed in the report and not submitted. 

### Self-healing baseline (4 Dec 2026): no `since_ref`, no manual run

A baseline written by an older fingerprint format cannot be compared fairly with a new build (this is what over-reported Day3). Every manifest now records `detector: DETECTOR_VERSION` (`scripts/indexnow/manifest.mjs`). When a run finds a saved baseline with a different or missing `detector`, `cli.mjs run` rebuilds the **baseline's own commit** (`git fetch --depth 1 origin <sha>`, a temporary worktree, `npm ci`, `npm run build`, with the job's own `VITE_GTM_ID`), fingerprints it with the *current* code and compares against that, exactly what `since_ref` did by hand. After the run the saved baseline carries the current format, so later runs skip this step. If the baseline commit cannot be fetched or built, the run exits **4** with status `reference-failed`: nothing is sent, the saved state is untouched, and the next deployment or the 6-hourly check tries again. A failure never advances the baseline and never loses a pending URL.

Rule for future changes: **whenever the fingerprint format or the diff rules change what a fingerprint means, bump `DETECTOR_VERSION`.** The next run then heals itself. A manual `since_ref` still works and still wins over the saved baseline.

### Linking existing words is not a text change (24 Dec 2026, detector 3)

The reader used to put a space between every two text nodes, so wrapping existing words in a link next to punctuation (`pricing.` → `<a>pricing</a>.`) or an attached Arabic letter changed the text fingerprint although no word changed. An internal-linking batch reported 111 "updated" pages, all of them this artefact. Text nodes are now joined as a browser joins them. Link targets are not part of a fingerprint, so a link-only edit sends nothing; search engines find those links when they next crawl the page. Any real wording change is still detected. `DETECTOR_VERSION` is 3, so the first run after the release rebuilds the saved baseline once by itself.

### Why 60 (validated 4 Dec 2026)

The detector was compared with the real HTML of five production commit pairs (asset hashes normalised): Day1 (24 candidates), Day2 (46), an 8-page edit (8), Day3 (36) and a data-only commit (0). In every pair every candidate was a page whose HTML really changed and every changed indexable page was a candidate: **no false positives, no misses** (the only other changed files were the four `noindex` blog index pages, never candidates). Changes to the shared JavaScript/CSS bundle filename are not part of any fingerprint (`tests/indexnow-self-healing.test.mjs`). Day2 alone was 46 URLs, over the old limit of 40, which is why 60 is the normal ceiling: 5 articles x 4 languages = 20 new URLs plus up to 2 reciprocal related-link edits per article per language = 40 updated pages.

### Automatic recommendation cards are not article edits (detector 4)

The daily publishing run can replace the unpinned cards in the article template's “Keep reading” section. Day22 had 20 new locale URLs and 44 old article URLs with only these automatic recommendation changes; the 64 candidates exceeded the 60-URL limit. The recommendation cards remain visible, crawlable and fully included in the live content verification. Only the change fingerprint omits automatically filled cards, as identified by the exact rendered article section and the published article's `related` frontmatter in that build's own source tree. The explicitly curated cards remain in the fingerprint, including their ordered hrefs. Missing or unexpected source or markup is handled conservatively: no cards are omitted. No service page, other section, article body, metadata or eligibility rule is excluded. The existing detector 3 treatment of ordinary body link-only edits is unchanged.

Detector version 4 uses the existing reference rebuild of the saved baseline commit; it does not mark the current build seen before comparing it. The 60 total / 10 removal safety limits, the state retry behavior, and the full rendered-page check are unchanged. The regression tests cover all four locale routes, a fallback-only swap, a manually pinned link change, real article and service copy updates, a strict live mismatch, migration of a held backlog, and 60/80 genuine URL boundaries. Test execution uses mocks and does not send actual notifications.
